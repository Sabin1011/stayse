import { describeComplaintPolicies, describeHouseRules } from "../../host/propertyPolicies";

import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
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

import { getPropertyCoordinates } from "../../../components/maps/propertyCoordinates";
import type { PropertyDetails, PropertyLocation, PropertyRecord } from "../../host/types/property.types";

const PublishedPropertiesMap = lazy(() => import("../../../components/maps/PublishedPropertiesMap"));

function ReviewLocation({ label, location }: { label: string; location: PropertyLocation }) {
  const coordinates = getPropertyCoordinates(location);

  return (
    <div>
      <h3 className="font-bold text-text">{label}</h3>
      <p className="mt-2 text-sm text-text-secondary">
        {location.addressLine}, {location.city}, {location.state}, {location.postalCode}, {location.countryCode}
      </p>
      {coordinates && (
        <>
          <p className="my-2 text-xs text-text-secondary">
            Latitude {coordinates[1]}, longitude {coordinates[0]}
          </p>
          <Suspense fallback={<p role="status">Loading map…</p>}>
            <PublishedPropertiesMap pins={[{ coordinates }]} />
          </Suspense>
        </>
      )}
    </div>
  );
}

function reviewFields(details: PropertyDetails): Record<string, string> {
  const { basicDetails, amenities, features, connectivity, accessibility, pricing } = details;
  const yesNo = (value?: boolean) => value ? "Yes" : "No";
  return {
    Title: basicDetails.title,
    Description: basicDetails.description,
    "Property type": basicDetails.propertyType,
    "Rental model": basicDetails.rentalModel ?? "ENTIRE_PLACE",
    "Guest capacity": String(basicDetails.guestCapacity),
    Bedrooms: String(basicDetails.bedrooms),
    Beds: String(basicDetails.beds),
    Bathrooms: String(basicDetails.bathrooms),
    Highlights: basicDetails.highlights?.join(", ") || "None",
    Amenities: amenities.join(", ") || "None",
    "Property styles": features?.propertyStyles.join(", ") || "None",
    "Suitable for": features?.suitableFor.join(", ") || "None",
    Surroundings: features?.surroundings.join(", ") || "None",
    WiFi: yesNo(connectivity?.wifiAvailable),
    Workspace: yesNo(connectivity?.workspaceAvailable),
    "Wheelchair accessible": yesNo(accessibility?.wheelchairAccessible),
    Lift: yesNo(accessibility?.liftAvailable),
    "Step-free access": yesNo(accessibility?.stepFreeAccess),
    "Price per night": `${pricing.currency} ${pricing.pricePerNight}`,
    "Cleaning fee": `${pricing.currency} ${pricing.cleaningFee}`,
    "Base guest count": String(pricing.baseGuestCount ?? 2),
    "Extra guest fee": `${pricing.currency} ${pricing.extraGuestFee ?? 0}`,
    "House rules": describeHouseRules(details.houseRules).join("\n") || "None",
    "Complaint policies": describeComplaintPolicies(details.complaintPolicies, pricing.currency).join("\n") || "None",
  };
}

function RevisionChanges({ live, proposed }: { live: PropertyDetails; proposed: PropertyDetails }) {
  const current = reviewFields(live);
  const changes = Object.entries(reviewFields(proposed)).filter(([name, value]) => current[name] !== value);
  if (!changes.length) return null;

  return (
    <Card>
      <h3 className="font-bold text-text">Proposed listing changes</h3>
      <dl className="mt-4 space-y-4">
        {changes.map(([name, value]) => (
          <div key={name} className="border-t border-border pt-3">
            <dt className="text-sm font-semibold">{name}</dt>
            <dd className="mt-2 grid gap-3 whitespace-pre-wrap text-sm sm:grid-cols-2">
              <p><span className="font-semibold">Current</span><br />{current[name]}</p>
              <p><span className="font-semibold">Proposed</span><br />{value}</p>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export default function AdminPropertyDetailsPage() {
  const { propertyId } = useParams();
  const { search } = useLocation();
  const queuePath = `/admin/properties${search}`;
  const navigate = useNavigate();

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [confirmationAction, setConfirmationAction] =
    useState<AdminPropertyReviewAction | null>(null);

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

  // Open the custom confirmation modal.
  const openConfirmation = (
    action: AdminPropertyReviewAction,
  ) => {
    setError("");

    if (action !== "approve" && !note.trim()) {
      setError(
        "Enter a reason before requesting changes or rejecting this property.",
      );
      return;
    }

    setConfirmationAction(action);
  };

  // Perform the selected review action after confirmation.
  const handleReview = async (
    action: AdminPropertyReviewAction,
  ) => {
    if (!propertyId || submitting) return;

    if (action !== "approve" && !note.trim()) {
      setConfirmationAction(null);
      setError(
        "Enter a reason before requesting changes or rejecting this property.",
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await reviewAdminProperty(
        propertyId,
        action,
        note.trim(),
        property?.props.revision?.id,
      );

      setConfirmationAction(null);

      navigate(queuePath, {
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
          to={queuePath}
          className="mt-4 inline-block text-sm font-semibold text-primary"
        >
          Back to property reviews
        </Link>
      </Card>
    );
  }

  const live = property.props;
  const revision = live.revision;
  const data = revision ? { ...live, ...revision.details } : live;
  const houseRules = describeHouseRules(data.houseRules);
  const complaintPolicies = describeComplaintPolicies(data.complaintPolicies, data.pricing.currency);

  const confirmationConfig = {
    approve: {
      title: revision ? "Approve listing changes?" : "Approve this property?",
      description: revision
        ? "Guests will see the revised listing after approval."
        : "The listing will become visible to guests after approval.",
      confirmLabel: revision ? "Approve changes" : "Yes, approve property",
      icon: <CheckCircle2 size={22} />,
      confirmVariant: "primary" as const,
    },
    "request-changes": {
      title: "Request changes?",
      description: revision
        ? "The current listing will stay live while the host updates the revision using your feedback."
        : "The host will need to review your feedback and update the property before resubmitting it.",
      confirmLabel: "Yes, request changes",
      icon: <MessageSquare size={22} />,
      confirmVariant: "primary" as const,
    },
    reject: {
      title: revision ? "Reject listing changes?" : "Reject this property?",
      description: revision
        ? "The current listing will stay live and the host will see your reason for rejecting the revision."
        : "This action will record your rejection decision and the reason provided below.",
      confirmLabel: revision ? "Reject changes" : "Yes, reject property",
      icon: <XCircle size={22} />,
      confirmVariant: "outline" as const,
    },
  };

  const activeConfirmation = confirmationAction
    ? confirmationConfig[confirmationAction]
    : null;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Review property"
        description="Inspect the submitted property details, location, pricing and images."
        action={
          <Link
            to={queuePath}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text shadow-sm transition hover:border-primary/40 hover:bg-surface-secondary"
          >
            <ArrowLeft size={17} />
            Back to queue
          </Link>
        }
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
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
            {(revision?.status ?? data.status).replaceAll("_", " ")}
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
              {data.basicDetails.bedrooms} / {data.basicDetails.beds} /{" "}
              {data.basicDetails.bathrooms}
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

      {revision && <RevisionChanges live={live} proposed={revision.details} />}

      <Card>
        <h3 className="font-bold text-text">Description</h3>

        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">
          {data.basicDetails.description}
        </p>

        <div className="mt-6 border-t border-border pt-5">
          {revision ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <ReviewLocation label="Current published location" location={live.location} />
              <ReviewLocation label="Proposed location" location={revision.details.location} />
            </div>
          ) : (
            <>
              <h3 className="font-bold text-text">Full address</h3>
              <p className="mt-2 text-sm text-text-secondary">
                {data.location.addressLine}, {data.location.city}, {data.location.state},{" "}
                {data.location.postalCode}, {data.location.countryCode}
              </p>
            </>
          )}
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
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            { title: "House rules", values: houseRules, empty: "No house rules provided." },
            { title: "Complaint policies", values: complaintPolicies, empty: "No compensation allowances configured." },
          ].map(({ title, values, empty }) => (
            <section key={title}>
              <h3 className="font-bold text-text">{title}</h3>
              {values.length > 0 ? (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-text-secondary">
                  {values.map((value, index) => <li key={`${index}-${value}`}>{value}</li>)}
                </ul>
              ) : <p className="mt-3 text-sm text-text-secondary">{empty}</p>}
            </section>
          ))}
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

      {(revision?.status ?? data.status) === "PENDING_REVIEW" ? (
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
            className="mt-2 w-full rounded-xl border border-border bg-surface p-3 text-sm text-text outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              disabled={submitting}
              isLoading={
                submitting && confirmationAction === "approve"
              }
              onClick={() => openConfirmation("approve")}
            >
              <CheckCircle2 size={17} />
              {revision ? "Approve changes" : "Approve property"}
            </Button>

            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => openConfirmation("request-changes")}
            >
              <MessageSquare size={17} />
              Request changes
            </Button>

            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => openConfirmation("reject")}
            >
              <XCircle size={17} />
              {revision ? "Reject changes" : "Reject property"}
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <h3 className="font-bold text-text">Review information</h3>

          <p className="mt-2 text-sm text-text-secondary">
            {revision ? "The revision is awaiting changes from the host." : "This property has already been reviewed."}
          </p>

          {(data.revisionReview?.reviewNote ?? data.review?.reviewNote) && (
            <p className="mt-3 rounded-lg bg-background p-3 text-sm text-text">
              {data.revisionReview?.reviewNote ?? data.review?.reviewNote}
            </p>
          )}
        </Card>
      )}

      {/* Custom review confirmation modal */}
      {confirmationAction && activeConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !submitting
            ) {
              setConfirmationAction(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="property-confirmation-title"
            aria-describedby="property-confirmation-description"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              {activeConfirmation.icon}
            </div>

            <h2
              id="property-confirmation-title"
              className="text-lg font-bold text-text"
            >
              {activeConfirmation.title}
            </h2>

            <p
              id="property-confirmation-description"
              className="mt-2 text-sm leading-6 text-text-secondary"
            >
              {activeConfirmation.description}
            </p>

            {confirmationAction !== "approve" && (
              <div className="mt-4 rounded-xl bg-background p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-text-secondary">
                  Review note
                </p>

                <p className="whitespace-pre-wrap text-sm text-text">
                  {note.trim()}
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setConfirmationAction(null)}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant={activeConfirmation.confirmVariant}
                isLoading={submitting}
                disabled={submitting}
                onClick={() => void handleReview(confirmationAction)}
              >
                {activeConfirmation.icon}
                {activeConfirmation.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
