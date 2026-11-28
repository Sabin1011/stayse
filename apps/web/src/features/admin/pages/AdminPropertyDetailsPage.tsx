import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MessageSquare,
  RefreshCw,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import PageHeader from "../../../components/ui/PageHeader";

import {
  getAdminPropertyById,
  reviewAdminProperty,
  type AdminPropertyReviewAction,
} from "../../../services/api/adminPropertyApi";

import type {
  PropertyRecord,
} from "../../host/types/property.types";

export default function AdminPropertyDetailsPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadProperty = useCallback(async () => {
    if (!propertyId) return;

    try {
      setLoading(true);
      setError("");

      const response = await getAdminPropertyById(propertyId);
      setProperty(response.property);
    } catch (err: unknown) {
      const message = (
        err as {
          response?: {
            data?: {
              message?: string;
            };
          };
        }
      ).response?.data?.message;

      setError(message ?? "Unable to load property details.");
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    void loadProperty();
  }, [loadProperty]);

  const handleReview = async (
    action: AdminPropertyReviewAction,
  ) => {
    if (!propertyId) return;

    if (
      action !== "approve" &&
      !note.trim()
    ) {
      setError(
        "Enter a reason before requesting changes or rejecting this property.",
      );
      return;
    }

    const confirmation = window.confirm(
      `Are you sure you want to ${action.replace("-", " ")} this property?`,
    );

    if (!confirmation) return;

    try {
      setSubmitting(true);
      setError("");

      await reviewAdminProperty(
        propertyId,
        action,
        note.trim(),
      );

      navigate("/admin/properties", {
        replace: true,
      });
    } catch (err: unknown) {
      const message = (
        err as {
          response?: {
            data?: {
              message?: string;
            };
          };
        }
      ).response?.data?.message;

      setError(message ?? "Unable to complete property review.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-16">
        <RefreshCw className="animate-spin text-primary" />
      </div>
    );
  }

  if (!property) {
    return (
      <Card>
        <p className="text-sm text-red-600">
          {error || "Property not found."}
        </p>
        <Link
          to="/admin/properties"
          className="mt-4 inline-block text-sm font-semibold text-primary"
        >
          Back to property reviews
        </Link>
      </Card>
    );
  }

  const data = property.props;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review property"
        description="Inspect the submitted property details, location, pricing and images."
        action={
          <Link
            to="/admin/properties"
            className="flex items-center gap-2 text-sm font-semibold text-primary"
          >
            <ArrowLeft size={17} />
            Back to queue
          </Link>
        }
      />

      {error && (
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-text">
              {data.basicDetails.title}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {data.location.city}, {data.location.state}
            </p>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
            {data.status.replaceAll("_", " ")}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Property type
            </p>
            <p className="mt-1 text-sm text-text">
              {data.basicDetails.propertyType}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Host ID
            </p>
            <p className="mt-1 break-all text-sm text-text">
              {data.hostId}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Guest capacity
            </p>
            <p className="mt-1 text-sm text-text">
              {data.basicDetails.guestCapacity}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Bedrooms / Beds / Bathrooms
            </p>
            <p className="mt-1 text-sm text-text">
              {data.basicDetails.bedrooms} / {data.basicDetails.beds} / {data.basicDetails.bathrooms}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Price per night
            </p>
            <p className="mt-1 text-sm text-text">
              {data.pricing.currency}{" "}
              {data.pricing.pricePerNight.toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Cleaning fee
            </p>
            <p className="mt-1 text-sm text-text">
              {data.pricing.currency}{" "}
              {data.pricing.cleaningFee.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-bold text-text">Description</h3>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">
          {data.basicDetails.description}
        </p>

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="font-bold text-text">Full address</h3>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            {data.location.addressLine}, {data.location.city},{" "}
            {data.location.state}, {data.location.postalCode},{" "}
            {data.location.countryCode}
          </p>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="font-bold text-text">Amenities</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.amenities.length ? (
              data.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-lg bg-background px-3 py-2 text-sm text-text"
                >
                  {amenity}
                </span>
              ))
            ) : (
              <p className="text-sm text-text-secondary">
                No amenities listed.
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-bold text-text">Property images</h3>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.images.map((image) => (
            <img
              key={image.id}
              src={image.imageUrl}
              alt={data.basicDetails.title}
              className="h-56 w-full rounded-xl object-cover"
            />
          ))}
        </div>
      </Card>

      {data.status === "PENDING_REVIEW" ? (
        <Card>
          <h3 className="font-bold text-text">
            Admin decision
          </h3>

          <label
            htmlFor="review-note"
            className="mt-5 block text-sm font-semibold text-text"
          >
            Review note
          </label>

          <textarea
            id="review-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            placeholder="Explain what needs to be corrected. Required for requesting changes or rejection."
            className="mt-2 w-full rounded-xl border border-border bg-surface p-3 text-sm text-text outline-none focus:border-primary"
          />

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              disabled={submitting}
              isLoading={submitting}
              onClick={() => void handleReview("approve")}
            >
              <CheckCircle2 size={17} />
              Approve property
            </Button>

            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => void handleReview("request-changes")}
            >
              <MessageSquare size={17} />
              Request changes
            </Button>

            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => void handleReview("reject")}
            >
              <XCircle size={17} />
              Reject property
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <h3 className="font-bold text-text">Review information</h3>
          <p className="mt-2 text-sm text-text-secondary">
            This property has already been reviewed.
          </p>
          {data.review?.reviewNote && (
            <p className="mt-3 rounded-lg bg-background p-3 text-sm text-text">
              {data.review.reviewNote}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}