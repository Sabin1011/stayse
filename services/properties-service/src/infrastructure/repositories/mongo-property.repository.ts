
import { Types } from "mongoose";

import type { HostPropertyPage, PropertyRepository, PublishedPropertyFilters } from "../../application/interfaces/property.repository.js";

import { PropertyError } from "../../domain/errors/property.error.js";
import { Property } from "../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

import { PropertyModel } from "../database/mongodb/models/property.model.js";

import {
  PropertyMapper,
  type PersistedProperty,
} from "../mappers/property.mapper.js";

const publicPropertyProjection = {
  complaintPolicies: 0,
  revision: 0,
  revisionReview: 0,
  pendingLocationChange: 0,
  locationReview: 0,
} as const;

function adminStatusFilter(status: PropertyStatus) {
  if (status === PropertyStatus.PENDING_REVIEW || status === PropertyStatus.CHANGES_REQUESTED) {
    return {
      $or: [
        { status },
        { status: PropertyStatus.PUBLISHED, "revision.status": status },
        ...(status === PropertyStatus.PENDING_REVIEW
          ? [{ status: PropertyStatus.PUBLISHED, "pendingLocationChange.id": { $exists: true } }]
          : []),
      ],
    };
  }

  return status === PropertyStatus.PUBLISHED
    ? { status, "revision.id": { $exists: false }, "pendingLocationChange.id": { $exists: false } }
    : { status };
}

function normalizePropertyPersistenceData(
  data: ReturnType<typeof PropertyMapper.toPersistence>,
) {
  return {
    ...data,
    location: {
      ...data.location,
      ...(data.location.geo
        ? {
            geo: {
              type: "Point" as const,
              coordinates: [
                data.location.geo.coordinates[0],
                data.location.geo.coordinates[1],
              ] as [number, number],
            },
          }
        : {}),
    },
  };
}

export class MongoPropertyRepository
  implements PropertyRepository
{
    async create(property: Property): Promise<Property> {
      const data = PropertyMapper.toPersistence(property);

      const normalizedData = normalizePropertyPersistenceData(data);

      const document = await PropertyModel.create(normalizedData);

      return PropertyMapper.toDomain(
          document.toObject() as unknown as PersistedProperty,
      );
    }

async update(property: Property, expectedUpdatedAt?: Date): Promise<Property> {
  const id = property.props.id;

  if (!id || !Types.ObjectId.isValid(id)) {
    throw new Error("Invalid property ID");
  }

  const data = PropertyMapper.toPersistence(property);

  const normalizedData = normalizePropertyPersistenceData(data);

  const updated = await PropertyModel.findOneAndUpdate(
    {
      _id: new Types.ObjectId(id),
      hostId: property.props.hostId,
      ...(expectedUpdatedAt && { updatedAt: expectedUpdatedAt }),
      status: property.props.status === PropertyStatus.PUBLISHED
        ? PropertyStatus.PUBLISHED
        : { $in: [PropertyStatus.DRAFT, PropertyStatus.CHANGES_REQUESTED] },
    },
    {
      $set: {
        ...normalizedData,
        updatedAt: new Date(Math.max(Date.now(), (expectedUpdatedAt?.getTime() ?? 0) + 1)),
      },
    },
    {
      new: true,
      runValidators: true,
      timestamps: false,
    },
  ).exec();

  if (!updated) {
    throw new PropertyError("Property not found or cannot be modified. Reload the listing and try again.");
  }

  return PropertyMapper.toDomain(
    updated.toObject() as unknown as PersistedProperty,
  );
}


  async findById(id: string): Promise<Property | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const document = await PropertyModel.findById(id).exec();

    if (!document) {
      return null;
    }

    return PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    );
  }

  async findByIdAndHostId(
    id: string,
    hostId: string,
  ): Promise<Property | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const document = await PropertyModel.findOne({
      _id: id,
      hostId,
    }).exec();

    if (!document) {
      return null;
    }

    return PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    );
  }

  async findByHostId(
    hostId: string,
    status?: PropertyStatus,
  ): Promise<Property[]> {
    const filter: {
      hostId: string;
      status?: PropertyStatus;
    } = { hostId };

    if (status) {
      filter.status = status;
    }

    const documents = await PropertyModel.find(filter)
      .sort({ createdAt: -1 })
      .exec();

    return documents.map((document) =>
      PropertyMapper.toDomain(
        document.toObject() as unknown as PersistedProperty,
      ),
    );
  }


  async findHostPropertyPage({
    hostId, status, page, limit,
  }: {
    hostId: string;
    status?: PropertyStatus;
    page: number;
    limit: number;
  }): Promise<HostPropertyPage> {
    const groups = await PropertyModel.aggregate<{ _id: PropertyStatus; count: number }>([
      { $match: { hostId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const all = groups.reduce((sum, group) => sum + group.count, 0);
    const count = (value: PropertyStatus) => groups.find(({ _id }) => _id === value)?.count ?? 0;
    const total = status ? count(status) : all;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);
    const documents = await PropertyModel.find({ hostId, ...(status && { status }) })
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit)
      .exec();

    return {
      properties: documents.map((document) =>
        PropertyMapper.toDomain(document.toObject() as unknown as PersistedProperty),
      ),
      page: currentPage,
      limit,
      total,
      totalPages,
      counts: { all, drafts: count(PropertyStatus.DRAFT), published: count(PropertyStatus.PUBLISHED) },
    };
  }

    async delete(id: string, hostId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) {
        return false;
    }

    const result = await PropertyModel.deleteOne({
        _id: new Types.ObjectId(id),
        hostId,
        status: PropertyStatus.DRAFT,
    }).exec();

    return result.deletedCount === 1;
    }

    async findByStatus(
  status: PropertyStatus,
): Promise<Property[]> {
  const documents = await PropertyModel.find({ status })
    .sort({ updatedAt: 1 })
    .exec();

  return documents.map((document) =>
    PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    ),
  );
}

async updateReview(
  property: Property,
  revisionId?: string,
  expectedUpdatedAt?: Date,
): Promise<Property> {
  const id = property.props.id;

  if (!id || !Types.ObjectId.isValid(id)) {
    throw new Error("Invalid property ID");
  }

  const updated = await PropertyModel.findOneAndUpdate(
    {
      _id: new Types.ObjectId(id),
      ...(expectedUpdatedAt && { updatedAt: expectedUpdatedAt }),
      ...(revisionId
        ? {
            status: PropertyStatus.PUBLISHED,
            $or: [
              { "revision.id": revisionId, "revision.status": PropertyStatus.PENDING_REVIEW },
              { "pendingLocationChange.id": revisionId },
            ],
          }
        : { status: PropertyStatus.PENDING_REVIEW }),
    },
    {
      $set: {
        updatedAt: new Date(Math.max(Date.now(), (expectedUpdatedAt?.getTime() ?? 0) + 1)),
        ...(!revisionId && property.props.status === PropertyStatus.PUBLISHED && { approvalPendingAt: new Date() }),
        ...(revisionId
          ? normalizePropertyPersistenceData(PropertyMapper.toPersistence(property))
          : { status: property.props.status, review: property.props.review ?? null }),
      },
      ...(revisionId && { $unset: { pendingLocationChange: "", locationReview: "" } }),
    },
    { new: true, runValidators: true, timestamps: false },
  ).exec();

  if (!updated) {
    throw new PropertyError(
      "Property is no longer pending review. Reload the listing and try again.",
    );
  }

  return PropertyMapper.toDomain(
    updated.toObject() as unknown as PersistedProperty,
  );
}

async findPublished(ids?: string[]): Promise<Property[]> {
  const documents = await PropertyModel.find({
    status: PropertyStatus.PUBLISHED,
    ...(ids ? { _id: { $in: ids } } : {}),
  })
    .select(publicPropertyProjection)
    .sort({ createdAt: -1 })
    .exec();

  return documents.map((document) =>
    PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    ),
  );
}

async findPublishedById(id: string): Promise<Property | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }

  const document = await PropertyModel.findOne({
    _id: new Types.ObjectId(id),
    status: PropertyStatus.PUBLISHED,
  }).select(publicPropertyProjection).exec();

  if (!document) {
    return null;
  }

  return PropertyMapper.toDomain(
    document.toObject() as unknown as PersistedProperty,
  );
}

async searchPublished(filters: PublishedPropertyFilters): Promise<Property[]> {
  const query: Record<string, unknown> = {
    status: PropertyStatus.PUBLISHED,
  };

  if (filters.city?.trim()) {
    query["location.city"] = {
      $regex: filters.city.trim(),
      $options: "i",
    };
  }

  if (filters.propertyType?.trim()) {
    query["basicDetails.propertyType"] = filters.propertyType.trim();
  }

  if (filters.guests !== undefined) {
    query["basicDetails.guestCapacity"] = {
      $gte: filters.guests,
    };
  }

  if (
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined
  ) {
    const price: Record<string, number> = {};

    if (filters.minPrice !== undefined) {
      price.$gte = filters.minPrice;
    }

    if (filters.maxPrice !== undefined) {
      price.$lte = filters.maxPrice;
    }

    query["pricing.pricePerNight"] = price;
  }

  if (filters.amenities?.length) {
    query.amenities = {
      $all: filters.amenities,
    };
  }

  const bounds = filters.bounds ?? filters.placeBounds;
  const matches: Record<string, unknown>[] = [];
  if (bounds) {
    const { west, south, east, north } = bounds;
    const latitudeRange = { $gte: south, $lte: north };
    const longitudeFilter = (field: string) =>
      west <= east
        ? { [field]: { $gte: west, $lte: east } }
        // The visible area crosses the antimeridian.
        : { $or: [{ [field]: { $gte: west } }, { [field]: { $lte: east } }] };

    matches.push(
      {
        "location.geo.coordinates.1": latitudeRange,
        ...longitudeFilter("location.geo.coordinates.0"),
      },
      {
        "location.geo": { $exists: false },
        "location.coordinates.latitude": latitudeRange,
        ...longitudeFilter("location.coordinates.longitude"),
      },
    );
  }

  if (!filters.bounds && filters.destination) {
    const literal = filters.destination.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&");
    const pattern = { $regex: literal, $options: "i" };
    matches.push({
      ...(filters.placeBounds && {
        "location.geo.coordinates.0": { $exists: false },
        "location.coordinates.longitude": { $exists: false },
      }),
      $or: ["location.city", "location.state", "location.addressLine", "location.postalCode"]
        .map((field) => ({ [field]: pattern })),
    });
  }

  if (!filters.bounds && filters.countryCode) {
    query["location.countryCode"] = filters.countryCode;
  }
  if (matches.length) query.$or = matches;

  const documents = await PropertyModel.find(query)
    .select(publicPropertyProjection)
    .sort({ createdAt: -1 })
    .exec();

  return documents.map((document) =>
    PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    ),
  );
}

async findByStatusPaginated(
  status: PropertyStatus,
  page: number,
  limit: number,
): Promise<{
  properties: Property[];
  total: number;
}> {
  const skip = (page - 1) * limit;

  const filter = adminStatusFilter(status);

  const [documents, total] = await Promise.all([
    PropertyModel.find(filter)
      .sort({ updatedAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .exec(),

    PropertyModel.countDocuments(filter).exec(),
  ]);

  const properties = documents.map((document) =>
    PropertyMapper.toDomain(
      document.toObject() as unknown as PersistedProperty,
    ),
  );

  return { properties, total };
}

async findAdminPropertiesPaginated(
  status: PropertyStatus | undefined,
  page: number,
  limit: number,
): Promise<{
  properties: Property[];
  total: number;
}> {
  const skip = (page - 1) * limit;

  const submittedStatuses = [
    PropertyStatus.PENDING_REVIEW,
    PropertyStatus.PUBLISHED,
    PropertyStatus.REJECTED,
    PropertyStatus.CHANGES_REQUESTED,
  ];

  const filter = status
    ? adminStatusFilter(status)
    : { status: { $in: submittedStatuses } };

  const [documents, total] = await Promise.all([
    PropertyModel.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),

    PropertyModel.countDocuments(filter).exec(),
  ]);

  return {
    properties: documents.map((document) =>
      PropertyMapper.toDomain(
        document.toObject() as unknown as PersistedProperty,
      ),
    ),
    total,
  };
}

async getAdminPropertyStatusCounts(): Promise<
  Record<
    | PropertyStatus.PENDING_REVIEW
    | PropertyStatus.PUBLISHED
    | PropertyStatus.REJECTED
    | PropertyStatus.CHANGES_REQUESTED,
    number
  >
> {
  const submittedStatuses = [
    PropertyStatus.PENDING_REVIEW,
    PropertyStatus.PUBLISHED,
    PropertyStatus.REJECTED,
    PropertyStatus.CHANGES_REQUESTED,
  ];

  const results = await PropertyModel.aggregate<{
    _id: PropertyStatus;
    count: number;
  }>([
    {
      $match: {
        status: { $in: submittedStatuses },
      },
    },
    {
      $group: {
        _id: {
          $cond: [
            { $and: [
              { $eq: ["$status", PropertyStatus.PUBLISHED] },
              { $ne: [{ $ifNull: ["$revision.status", "$pendingLocationChange.id", null] }, null] },
            ] },
            { $ifNull: ["$revision.status", PropertyStatus.PENDING_REVIEW] },
            "$status",
          ],
        },
        count: { $sum: 1 },
      },
    },
  ]);

  return {
    [PropertyStatus.PENDING_REVIEW]: 0,
    [PropertyStatus.PUBLISHED]: 0,
    [PropertyStatus.REJECTED]: 0,
    [PropertyStatus.CHANGES_REQUESTED]: 0,
    ...Object.fromEntries(
      results.map((item) => [item._id, item.count]),
    ),
  };
}
}
