import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Building2, FileCheck2, RefreshCw } from "lucide-react";

import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/ui/PageHeader";
import { getAdminDashboard, type AdminDashboardSummary } from "../../../services/api/adminDashboardApi";

const applicationStatuses = [
  { status: "SUBMITTED", label: "Submitted" },
  { status: "UNDER_REVIEW", label: "Under review" },
  { status: "CHANGES_REQUESTED", label: "Changes requested" },
  { status: "APPROVED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
  { status: "DRAFT", label: "Draft" },
] as const;

const propertyStatuses = [
  { status: "PENDING_REVIEW", label: "Pending review" },
  { status: "CHANGES_REQUESTED", label: "Changes requested" },
  { status: "PUBLISHED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
] as const;

export default function AdminDashboardPage() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; summary: AdminDashboardSummary | null }>();
  const current = result?.attempt === attempt ? result : undefined;
  const summary = current?.summary;
  const refresh = () => setAttempt((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    void getAdminDashboard(controller.signal)
      .then((summary) => {
        if (!controller.signal.aborted) setResult({ attempt, summary });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ attempt, summary: null });
      });

    return () => controller.abort();
  }, [attempt]);

  const queues = summary ? [
    {
      title: "Host applications",
      icon: FileCheck2,
      href: "/admin/host-applications",
      count: summary.hostApplications.SUBMITTED + summary.hostApplications.UNDER_REVIEW,
      countLabel: "Awaiting review",
      rows: applicationStatuses.map(({ status, label }) => ({
        status, label, count: summary.hostApplications[status],
      })),
    },
    {
      title: "Property reviews",
      icon: Building2,
      href: "/admin/properties",
      count: summary.propertyReviews.PENDING_REVIEW,
      countLabel: "Pending review",
      rows: propertyStatuses.map(({ status, label }) => ({
        status, label, count: summary.propertyReviews[status],
      })),
    },
  ] : [];

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Track host applications and property listings through review."
        action={
          <Button variant="outline" onClick={refresh} disabled={!current}>
            <RefreshCw size={16} className={!current ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      {!current ? (
        <Card>
          <p role="status" className="text-sm text-text-secondary">Loading dashboard…</p>
        </Card>
      ) : !summary ? (
        <Card>
          <p role="alert" className="text-sm text-error">Unable to load the dashboard.</p>
          <Button variant="outline" className="mt-4" onClick={refresh}>Try again</Button>
        </Card>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2">
          {queues.map(({ title, icon: Icon, href, count, countLabel, rows }) => (
            <Card key={href}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-bold text-text">{title}</h2>
                </div>
                <Link
                  to={href}
                  aria-label={`Open ${title.toLowerCase()}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-text hover:border-primary hover:text-primary"
                >
                  <span className="hidden sm:inline lg:hidden xl:inline">Open queue</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-5 text-sm text-text-secondary">{countLabel}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-text">{count}</p>
              <ul className="mt-5 divide-y divide-border border-t border-border">
                {rows.map((row) => (
                  <li key={row.status}>
                    <Link
                      to={`${href}?status=${row.status}`}
                      className="flex items-center justify-between gap-4 py-3 text-sm text-text-secondary hover:text-primary"
                    >
                      {row.label}
                      <span className="font-semibold tabular-nums text-text">{row.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
