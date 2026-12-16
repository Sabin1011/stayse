import { Link } from "react-router-dom";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";
import { statusConfig } from "../applicationStatus";
import { useHostApplication } from "../useHostApplication";

export default function ApplicationStatusCard({ isHost }: { isHost: boolean }) {
  const { application, loading, error } = useHostApplication();
  const status = application && statusConfig[application.status];
  const canApply = !loading && !error && !application && !isHost;

  return (
    <Card className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-bold text-text">Host application</h2>
          {status && <Badge variant={status.variant}>{status.label}</Badge>}
        </div>
        <p role="status" className="mt-2 text-sm text-text-secondary">
          {loading ? "Checking application status…" : error || status?.description || "No application on file."}
        </p>
      </div>
      <Link
        to={isHost ? "/host/application" : "/host-application"}
        className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-primary hover:bg-surface-secondary"
      >
        {canApply ? "Become a Host" : "View application"}
      </Link>
    </Card>
  );
}
