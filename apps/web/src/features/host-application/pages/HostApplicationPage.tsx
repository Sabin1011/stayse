
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import PageHeader from "../../../components/ui/PageHeader";

import HostApplicationForm from "../components/HostApplicationForm";

import { useHostApplication } from "../useHostApplication";
import { statusConfig } from "../applicationStatus";
import ApplicationDetails from "../components/ApplicationDetails";

export default function HostApplicationPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <HostApplicationContent />
    </div>
  );
}

function HostApplicationContent() {
  const { application, loading, error, refreshApplication } = useHostApplication();
  const [editing, setEditing] = useState(false);
  const inDashboard = useLocation().pathname === "/host/application";

  if (loading) {
    return (
      <Card>
        <div className="flex items-center gap-3 text-text-secondary">
          <RefreshCw size={18} className="animate-spin" />
          Loading your application...
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <p role="alert" className="text-sm text-error">
          {error}
        </p>

        <div className="mt-4">
          <Button onClick={refreshApplication}>
            Try again
          </Button>
        </div>
      </Card>
    );
  }

  if (!application) {
    return (
      <div>
        <PageHeader
          title="Become a Stayse Host"
          description="Complete your host verification application to start your hosting journey."
        />

        <Card>
          <HostApplicationForm onSuccess={refreshApplication} />
        </Card>
      </div>
    );
  }

  const status = statusConfig[application.status];

  const canEdit = application.status === "DRAFT" || application.status === "CHANGES_REQUESTED";

  return (
    <div>
      <Link
        to={inDashboard ? "/host/dashboard" : "/account/profile"}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={17} />
        {inDashboard ? "Back to dashboard" : "My Profile"}
      </Link>
      <PageHeader title="My host application" description="Track your verification and review your application details." />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-text">Application status</h2>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <p role="status" className="mt-2 text-sm leading-6 text-text-secondary">
          {status.description}
        </p>
        {application.review?.reviewNote && (
          <div className="mt-4 rounded-xl bg-surface-secondary p-4">
            <h3 className="text-sm font-semibold text-text">Reviewer feedback</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-secondary">
              {application.review.reviewNote}
            </p>
          </div>
        )}
        {!editing && (
          <div className="mt-5 flex flex-wrap gap-3">
            {canEdit && (
              <Button size="sm" onClick={() => setEditing(true)}>
                {application.status === "DRAFT" ? "Continue application" : "Update application"}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={refreshApplication}>
              <RefreshCw size={15} />
              Refresh status
            </Button>
          </div>
        )}
      </Card>

      <Card className="mt-6">
        {editing && canEdit ? (
          <>
            <Button className="mb-5" variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel editing
            </Button>
            <HostApplicationForm
              initialApplication={application}
              onSuccess={() => {
                setEditing(false);
                refreshApplication();
              }}
            />
          </>
        ) : (
          <ApplicationDetails application={application} />
        )}
      </Card>
    </div>
  );
}
