import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, FileCheck2, RefreshCw } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/ui/PageHeader";
import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";
import {
  getAdminHostApplications,
  type AdminHostApplicationsResponse,
} from "../../../services/api/adminHostApplicationApi";
import type { HostApplicationStatus } from "../../host-application/types/hostApplication.types";

const statuses = {
  SUBMITTED: { label: "Submitted", variant: "info" },
  UNDER_REVIEW: { label: "Under review", variant: "warning" },
  CHANGES_REQUESTED: { label: "Changes requested", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Rejected", variant: "error" },
  DRAFT: { label: "Draft", variant: "neutral" },
} as const satisfies Record<HostApplicationStatus, { label: string; variant: string }>;

const filters = [
  { value: "", label: "All statuses" },
  ...Object.entries(statuses).map(([value, { label }]) => ({ value, label })),
];

export default function AdminHostApplicationsPage() {
  const paging = useListPagination();
  const { page, limit, update } = paging;
  const { search } = useLocation();
  const statusParam = paging.params.get("status");
  const status = statusParam && Object.hasOwn(statuses, statusParam)
    ? statusParam as HostApplicationStatus
    : undefined;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: AdminHostApplicationsResponse; error?: boolean }>();
  const key = JSON.stringify([page, limit, status, attempt]);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const refresh = () => setAttempt((count) => count + 1);

  useEffect(() => {
    const controller = new AbortController();
    void getAdminHostApplications(page, limit, status, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, error: true });
      });
    return () => controller.abort();
  }, [key, page, limit, status]);

  useEffect(() => {
    if (!data) return;
    const validPage = Math.min(page, Math.max(1, data.pagination.totalPages));
    if (validPage !== page) {
      update({ page: validPage > 1 ? String(validPage) : null }, { replace: true, preventScrollReset: true });
    }
  }, [data, page, update]);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Host applications"
        description="Review and manage host verification requests."
        action={<Button variant="outline" onClick={refresh} disabled={!current}><RefreshCw size={16} className={!current ? "animate-spin" : undefined} /> Refresh</Button>}
      />

      <Card>
        <div role="group" aria-label="Filter by application status" className="flex flex-wrap gap-2">
          {filters.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={(status ?? "") === value ? "primary" : "outline"}
              aria-pressed={(status ?? "") === value}
              onClick={() => update({ status: value || null, page: null }, { preventScrollReset: true })}
           >
              {label}
            </Button>
          ))}
        </div>
      </Card>

      <section aria-label="Application queue">
        {!current ? (
          <p role="status" className="rounded-2xl border border-border bg-surface px-5 py-10 text-center text-sm text-text-secondary">Loading applications…</p>
        ) : current.error ? (
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <p role="alert" className="text-sm text-error">Unable to load host applications.</p>
            <Button variant="outline" onClick={refresh}>Try again</Button>
          </div>
        ) : !data?.data.length ? (
          <p className="rounded-2xl border border-border bg-surface px-5 py-10 text-center text-sm text-text-secondary">No applications match this status.</p>
        ) : (
          <ul className="space-y-4">
            {data.data.map((application) => {
              const { label, variant } = statuses[application.status];
              return (
                <li key={application.id}>
                  <Card className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <FileCheck2 size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-semibold text-text">{application.applicant?.legalName ?? "Unknown applicant"}</h3>
                        <p className="break-all text-sm text-text-secondary">{application.applicant?.contactEmail}</p>
                        <p className="mt-1 text-xs text-text-secondary">
                          {application.verificationType === "BUSINESS" ? "Business" : "Individual"}
                          {application.submittedAt && ` · ${new Date(application.submittedAt).toLocaleDateString("en-IN")}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4 md:justify-end md:border-0 md:pt-0">
                      <Badge variant={variant}>{label}</Badge>
                      <Link
                        to={`/admin/host-applications/${application.id}${search}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-text hover:border-primary hover:text-primary"
                      >
                        Review <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data && data.pagination.total > 0 && data.data.length > 0 && (
        <div className="mt-4">
          <ListPagination
            {...data.pagination}
            pageSizes={paging.pageSizes}
            onPageChange={paging.setPage}
            onLimitChange={paging.setLimit}
          />
        </div>
      )}
    </div>
  );
}
