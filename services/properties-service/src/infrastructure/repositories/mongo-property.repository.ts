
import { Types } from "mongoose";

import type { PropertyRepository } from "../../application/interfaces/property.repository.js";

import { Property } from "../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

import { PropertyModel } from "../database/mongodb/models/property.model.js";

import {
  PropertyMapper,
  type PersistedProperty,
} from "../mappers/property.mapper.js";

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

async update(property: Property): Promise<Property> {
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
    status: {
        $in: [
        PropertyStatus.DRAFT,
        PropertyStatus.CHANGES_REQUESTED,
        ],
    },
    },
    {
      $set: normalizedData,
    },
    {
      new: true,
      runValidators: true,
    },
  ).exec();

  if (!updated) {
    throw new Error("Property not found or cannot be modified");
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

async updateReview(property: Property): Promise<Property> {
  const id = property.props.id;

  if (!id || !Types.ObjectId.isValid(id)) {
    throw new Error("Invalid property ID");
  }

  const updated = await PropertyModel.findOneAndUpdate(
    {
      _id: new Types.ObjectId(id),
      status: PropertyStatus.PENDING_REVIEW,
    },
    {
    $set: {
        status: property.props.status,
        review: property.props.review ?? null,
        updatedAt: property.props.updatedAt,
    },
    },
    {
      new: true,
      runValidators: true,
    },
  ).exec();

  if (!updated) {
    throw new Error(
      "Property not found or is no longer pending review",
    );
  }

  return PropertyMapper.toDomain(
    updated.toObject() as unknown as PersistedProperty,
  );
}

async findPublished(): Promise<Property[]> {
  const documents = await PropertyModel.find({
    status: PropertyStatus.PUBLISHED,
  })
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
  }).exec();

  if (!document) {
    return null;
  }

  return PropertyMapper.toDomain(
    document.toObject() as unknown as PersistedProperty,
  );
}

async searchPublished(filters: {
  city?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
}): Promise<Property[]> {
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

  const documents = await PropertyModel.find(query)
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

  const filter = { status };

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
    ? { status }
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
        _id: "$status",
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
