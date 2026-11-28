import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Building2,
  Plus,
  RefreshCw,
  MapPin,
  BedDouble,
  Users,
  Pencil,
  Trash2,
  IndianRupee,
} from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";

import {
  deleteProperty,
  getMyProperties,
} from "../../../services/api/propertyApi";

import type {
  PropertyRecord,
  PropertyStatus,
} from "../types/property.types";

type PageState = "loading" | "loaded" | "error";

const statusConfig: Record<
  PropertyStatus,
  {
    label: string;
    variant: "success" | "warning" | "error" | "info" | "neutral";
  }
> = {
  DRAFT: {
    label: "Draft",
    variant: "neutral",
  },
  PENDING_REVIEW: {
    label: "Pending review",
    variant: "warning",
  },
  CHANGES_REQUESTED: {
    label: "Changes requested",
    variant: "warning",
  },
  REJECTED: {
    label: "Rejected",
    variant: "error",
  },
  PUBLISHED: {
    label: "Published",
    variant: "success",
  },
};

export default function HostPropertiesPage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [pageState, setPageState] = useState<PageState>("loading");
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProperties = useCallback(async () => {
    try {
      setPageState("loading");
      setError("");

      const response = await getMyProperties();

      setProperties(response.properties);
      setPageState("loaded");
    } catch {
      setError("Unable to load your properties. Please try again.");
      setPageState("error");
    }
  }, []);

  useEffect(() => {
    void fetchProperties();
  }, [fetchProperties]);

  const handleDelete = async (propertyId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this draft property? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingId(propertyId);
    setError("");

    try {
      await deleteProperty(propertyId);

      setProperties((current) =>
        current.filter((property) => property.props.id !== propertyId),
      );
    } catch {
      setError(
        "Unable to delete this property. Only draft properties can be deleted.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const drafts = properties.filter(
    (property) => property.props.status === "DRAFT",
  ).length;

  const published = properties.filter(
    (property) => property.props.status === "PUBLISHED",
  ).length;

  return (
    <div>
      <PageHeader
        title="My properties"
        description="Create and manage the accommodation listings associated with your host account."
        action={
          <Link to="/host/properties/new">
            <Button>
              <Plus size={17} />
              Add property
            </Button>
          </Link>
        }
      />

      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-error/20 bg-error/5 p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-error">{error}</p>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchProperties()}
          >
            Try again
          </Button>
        </div>
      )}

      {pageState === "loading" ? (
        <Card>
          <div className="flex items-center gap-3 text-text-secondary">
            <RefreshCw size={19} className="animate-spin" />
            <p className="text-sm">Loading your properties...</p>
          </div>
        </Card>
      ) : pageState === "error" ? (
        <Card>
          <p className="text-sm text-text-secondary">
            We couldn't retrieve your property list.
          </p>

          <Button
            className="mt-4"
            onClick={() => void fetchProperties()}
          >
            Try again
          </Button>
        </Card>
      ) : (
        <>
          <div className="mb-7 grid gap-4 sm:grid-cols-3">
            <Card className="!p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">
                  Total properties
                </span>
                <Building2 size={19} className="text-primary" />
              </div>

              <p className="mt-3 text-3xl font-bold text-text">
                {properties.length}
              </p>
            </Card>

            <Card className="!p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">
                  Drafts
                </span>
                <Pencil size={19} className="text-warning" />
              </div>

              <p className="mt-3 text-3xl font-bold text-text">
                {drafts}
              </p>
            </Card>

            <Card className="!p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">
                  Published
                </span>
                <Building2 size={19} className="text-success" />
              </div>

              <p className="mt-3 text-3xl font-bold text-text">
                {published}
              </p>
            </Card>
          </div>

          {properties.length === 0 ? (
            <Card>
              <div className="flex flex-col items-center py-10 text-center">
                <div className="rounded-2xl bg-primary/10 p-4 text-primary">
                  <Building2 size={30} />
                </div>

                <h2 className="mt-5 text-xl font-bold text-text">
                  Add your first property
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
                  Start by adding your accommodation details, location
                  and pricing. You can save it as a draft and upload
                  photos afterward.
                </p>

                <Link to="/host/properties/new" className="mt-6">
                  <Button>
                    <Plus size={17} />
                    Create property
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {properties.map((property) => {
                const item = property.props;
                const propertyId = item.id;

                if (!propertyId) return null;

                const status = statusConfig[item.status];
                const canEdit =
                item.status === "DRAFT" ||
                item.status === "CHANGES_REQUESTED";

                const canDelete = item.status === "DRAFT";

                return (
                  <Card
                    key={propertyId}
                    className="!p-4 sm:!p-5"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-secondary sm:w-52 sm:shrink-0">
                        {item.images.length > 0 ? (
                          <img
                            src={item.images[0].imageUrl}
                            alt={item.basicDetails.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full min-h-36 items-center justify-center text-text-secondary">
                            <Building2 size={34} />
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex flex-wrap items-center gap-3">
                          <Badge variant={status.variant}>
                            {status.label}
                          </Badge>

                          <span className="text-xs text-text-secondary">
                            {item.basicDetails.propertyType}
                          </span>
                        </div>

                        <h2 className="mt-3 text-lg font-bold text-text">
                          {item.basicDetails.title}
                        </h2>

                        <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                          <MapPin size={15} />
                          {item.location.city}, {item.location.state}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-text-secondary">
                          <span className="flex items-center gap-1.5">
                            <Users size={15} />
                            {item.basicDetails.guestCapacity} guests
                          </span>

                          <span className="flex items-center gap-1.5">
                            <BedDouble size={15} />
                            {item.basicDetails.bedrooms} bedrooms
                          </span>

                          <span className="flex items-center gap-1.5">
                            <IndianRupee size={15} />
                            {item.pricing.pricePerNight.toLocaleString("en-IN")} / night
                          </span>
                        </div>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 sm:mt-5">
                          <span className="text-xs text-text-secondary">
                            {item.images.length} photos
                          </span>

                          <div className="flex items-center gap-2">
                            {canDelete && (
                                <Button
                                variant="outline"
                                size="sm"
                                disabled={deletingId === propertyId}
                                onClick={() => void handleDelete(propertyId)}
                                >
                                <Trash2 size={15} />
                                Delete
                                </Button>
                            )}

                            {canEdit ? (
                                <Link to={`/host/properties/${propertyId}/edit`}>
                                <Button size="sm">
                                    <Pencil size={15} />
                                    {item.status === "CHANGES_REQUESTED"
                                    ? "Edit and resubmit"
                                    : "Edit draft"}
                                </Button>
                                </Link>
                            ) : (
                                <span className="text-xs text-text-secondary">
                                Editing is unavailable for this status.
                                </span>
                            )}
                            </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}