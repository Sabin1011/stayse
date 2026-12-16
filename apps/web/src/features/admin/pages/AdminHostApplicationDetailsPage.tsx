import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  FileText,
  RefreshCw,
} from "lucide-react";

import ReviewNoteField from "../components/ReviewNoteField";
import { applicationStatuses } from "../reviewStatuses";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import PageHeader from "../../../components/ui/PageHeader";
import {
  getAdminHostApplicationById,
  reviewAdminHostApplication,
  downloadHostApplicationDocument,
  type AdminHostApplicationDetails,
} from "../../../services/api/adminHostApplicationApi";

type ReviewAction =
  | "start-review"
  | "approve"
  | "reject"
  | "request-changes";

const confirmationConfig = {
  "start-review": {
    title: "Start application review?",
    description:
      "This application will be marked as under review. You can continue evaluating the applicant's information and documents.",
    buttonLabel: "Start review",
    buttonClass: "bg-primary hover:bg-primary/90",
    icon: Clock,
  },
  approve: {
    title: "Approve this application?",
    description:
      "The applicant will receive host privileges and will be able to proceed with creating properties.",
    buttonLabel: "Approve application",
    buttonClass: "bg-green-600 hover:bg-green-700",
    icon: CheckCircle2,
  },
  reject: {
    title: "Reject this application?",
    description:
      "This application will be rejected. The applicant will not receive host privileges. Please ensure your review reason is appropriate.",
    buttonLabel: "Reject application",
    buttonClass: "bg-red-600 hover:bg-red-700",
    icon: XCircle,
  },
  "request-changes": {
    title: "Request changes?",
    description:
      "The applicant will be notified that changes are required before their application can be reviewed again.",
    buttonLabel: "Request changes",
    buttonClass: "bg-orange-600 hover:bg-orange-700",
    icon: Clock,
  },
} satisfies Record<
  ReviewAction,
  {
    title: string;
    description: string;
    buttonLabel: string;
    buttonClass: string;
    icon: typeof Clock;
  }
>;

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export default function AdminHostApplicationDetailsPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const { search } = useLocation();
  const queuePath = `/admin/host-applications${search}`;

  const [application, setApplication] =
    useState<AdminHostApplicationDetails | null>(null);

  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [downloadingReference, setDownloadingReference] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [confirmationAction, setConfirmationAction] =
    useState<ReviewAction | null>(null);

  const loadApplication = useCallback(async () => {
    if (!applicationId) {
      setError("Application ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response =
        await getAdminHostApplicationById(applicationId);

      setApplication(response.data);
    } catch (err: unknown) {
      const message = (
        err as { response?: { data?: { message?: string } } }
      ).response?.data?.message;

      setError(message ?? "Unable to load application details.");
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const handleReview = async (action: ReviewAction) => {
    if (!application || !applicationId || actionLoading) return;

    if (
      (action === "reject" || action === "request-changes") &&
      !reviewNote.trim()
    ) {
      setError("A review note is required for this action.");
      setConfirmationAction(null);
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await reviewAdminHostApplication(
        application.id,
        action,
        reviewNote.trim() || undefined,
      );

      setReviewNote("");
      setConfirmationAction(null);

      await loadApplication();

      setSuccess("Application review updated successfully.");
    } catch (err: unknown) {
      const message = (
        err as { response?: { data?: { message?: string } } }
      ).response?.data?.message;

      setError(message ?? "Unable to update application review.");
      setConfirmationAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentDownload = async (reference: string) => {
    if (!applicationId) return;

    try {
      setDownloadingReference(reference);
      setError("");

      const blob = await downloadHostApplicationDocument(
        applicationId,
        reference,
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `host-document-${reference}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const message = (
        err as { response?: { data?: { message?: string } } }
      ).response?.data?.message;

      setError(message ?? "Unable to download document.");
    } finally {
      setDownloadingReference(null);
    }
  };

  const isFinal =
    application?.status === "APPROVED" ||
    application?.status === "REJECTED";

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-12 text-sm text-text-secondary">
        <RefreshCw size={18} className="animate-spin" />
        Loading application details...
      </div>
    );
  }

  if (error && !application) {
    return (
      <div className="space-y-5">
        <Link
          to={queuePath}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={17} />
          Back to applications
        </Link>

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>

        <Button variant="outline"
          type="button"
          onClick={() => void loadApplication()}
        >
          Try again
        </Button>
      </div>
    );
  }

  if (!application) return null;

  const status = applicationStatuses[application.status];
  const applicant = application.applicantDetails;
  const address = applicant.residentialAddress;

  return (
    <div className="space-y-7">
      <PageHeader
        title={applicant.legalName}
        description="Host application review"
        action={
          <Link
            to={queuePath}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text shadow-sm transition hover:border-primary/40 hover:bg-surface-secondary"
          >
            <ArrowLeft size={16} />
            Back to applications
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4 sm:px-7">
        <p className="min-w-0 break-all text-sm text-text-secondary">
          Application ID: {application.id}
        </p>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      {/* Error and success messages */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* Applicant information */}
      <Card>
        <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
          Applicant information
        </h2>

        <div className="grid gap-4 rounded-xl bg-surface-secondary p-4 sm:grid-cols-2">
          <Detail label="Legal name" value={applicant.legalName} />

          <Detail
            label="Phone"
            value={applicant.contactPhone || "Not provided"}
          />

          <Detail label="Email" value={applicant.contactEmail} />

          <Detail
            label="Verification type"
            value={application.verificationType}
          />
        </div>
      </Card>

      {/* Residential address */}
      <Card>
        <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
          Residential address
        </h2>

        <div className="rounded-xl bg-surface-secondary p-4 text-sm leading-6 text-text-secondary">
          {address.addressLine}
          <br />
          {address.city}, {address.state}
          <br />
          {address.postalCode}, {address.countryCode}
        </div>
      </Card>

      {/* Business information */}
      {application.businessDetails && (
        <Card>
          <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
            Business information
          </h2>

          <div className="grid gap-4 rounded-xl bg-surface-secondary p-4 sm:grid-cols-2">
            <Detail
              label="Business name"
              value={application.businessDetails.businessName}
            />

            <Detail
              label="Registration number"
              value={
                application.businessDetails.registrationNumber ?? "—"
              }
            />
          </div>
        </Card>
      )}

      {/* Verification documents */}
      <Card>
        <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
          Verification documents
        </h2>

        <div className="space-y-3">
          {application.documents.length === 0 ? (
            <p className="text-sm text-text-secondary">
              No documents submitted.
            </p>
          ) : (
            application.documents.map((document) => (
              <div
                key={document.reference}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
              >
                <div className="flex items-center gap-3">
                  <FileText className="text-primary" size={20} />

                  <div>
                    <p className="text-sm font-semibold text-text">
                      {document.documentType.replaceAll("_", " ")}
                    </p>

                    <p className="text-xs text-text-secondary">
                      Uploaded {formatDate(document.uploadedAt)}
                    </p>
                  </div>
                </div>

                <Button variant="outline" size="sm"
                  type="button"
                  disabled={downloadingReference !== null}
                  onClick={() =>
                    void handleDocumentDownload(document.reference)
                  }
                >
                  <Download size={15} />

                  {downloadingReference === document.reference
                    ? "Downloading..."
                    : "Download"}
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Review information */}
      <Card>
        <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
          Review information
        </h2>

        <div className="grid gap-4 rounded-xl bg-surface-secondary p-4 sm:grid-cols-2">
          <Detail
            label="Submitted"
            value={formatDate(application.submittedAt)}
          />

          <Detail
            label="Reviewed"
            value={formatDate(application.review?.reviewedAt)}
          />

          <Detail
            label="Review note"
            value={application.review?.reviewNote || "No review note"}
          />
        </div>
      </Card>

      {/* Review actions */}
      {!isFinal && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold tracking-tight text-text">
            Review application
          </h2>

          <ReviewNoteField value={reviewNote} onChange={setReviewNote} />

          <div className="flex flex-wrap gap-3">
            {application.status === "SUBMITTED" && (
              <Button variant="outline"
                type="button"
                disabled={actionLoading}
                onClick={() =>
                  setConfirmationAction("start-review")
                }
              >
                <Clock size={17} />
                Start review
              </Button>
            )}

            <Button
              type="button"
              disabled={actionLoading}
              onClick={() => setConfirmationAction("approve")}
            >
              <CheckCircle2 size={17} />
              Approve
            </Button>

            <Button variant="outline"
              type="button"
              disabled={actionLoading || !reviewNote.trim()}
              onClick={() =>
                setConfirmationAction("request-changes")
              }
            >
              Request changes
            </Button>

            <Button variant="outline"
              type="button"
              disabled={actionLoading || !reviewNote.trim()}
              onClick={() => setConfirmationAction("reject")}
            >
              <XCircle size={17} />
              Reject
            </Button>
          </div>

          {actionLoading && (
            <p className="text-sm text-text-secondary">
              Updating application...
            </p>
          )}
        </Card>
      )}

      {/* Final application status */}
      {isFinal && (
        <div className="rounded-xl bg-surface-secondary p-4 text-sm text-text-secondary">
          This application has been {application.status.toLowerCase()}.
        </div>
      )}

      {/* Application history */}
      {application.applicationHistory &&
        application.applicationHistory.length > 0 && (
          <Card>
            <h2 className="mb-5 text-lg font-bold tracking-tight text-text">
              Application history
            </h2>

            <div className="space-y-4">
              {application.applicationHistory.map((history, index) => (
                <div
                  key={`${history.action}-${history.at}-${index}`}
                  className="border-l-2 border-primary/30 pl-4"
                >
                  <p className="text-sm font-semibold text-text">
                    {history.action.replaceAll("_", " ")}
                  </p>

                  <p className="mt-1 text-xs text-text-secondary">
                    {formatDate(history.at)}
                  </p>

                  {history.note && (
                    <p className="mt-2 text-sm text-text-secondary">
                      {history.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

      {/* Stayse confirmation modal */}
      {confirmationAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !actionLoading
            ) {
              setConfirmationAction(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-description"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
          >
            {(() => {
              const config = confirmationConfig[confirmationAction];
              const Icon = config.icon;

              return (
                <>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-background">
                      <Icon size={24} className="text-primary" />
                    </div>

                    <div>
                      <h2
                        id="confirmation-title"
                        className="text-lg font-bold text-text"
                      >
                        {config.title}
                      </h2>

                      <p className="mt-1 text-xs text-text-secondary">
                        Host application review
                      </p>
                    </div>
                  </div>

                  <p
                    id="confirmation-description"
                    className="text-sm leading-6 text-text-secondary"
                  >
                    {config.description}
                  </p>

                  {(confirmationAction === "reject" ||
                    confirmationAction === "request-changes") && (
                    <div className="mt-4 rounded-xl bg-background p-3">
                      <p className="mb-1 text-xs font-semibold text-text">
                        Review note
                      </p>

                      <p className="whitespace-pre-wrap text-sm text-text-secondary">
                        {reviewNote}
                      </p>
                    </div>
                  )}

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setConfirmationAction(null)}
                      className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text transition hover:bg-background disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        void handleReview(confirmationAction)
                      }
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${config.buttonClass}`}
                    >
                      {actionLoading ? (
                        <>
                          <RefreshCw
                            size={16}
                            className="animate-spin"
                          />
                          Processing...
                        </>
                      ) : (
                        config.buttonLabel
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-text-secondary">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-text">
        {value}
      </p>
    </div>
  );
}
