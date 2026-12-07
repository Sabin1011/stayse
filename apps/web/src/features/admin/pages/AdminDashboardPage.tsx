import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Building2, FileCheck2 } from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import { getAdminHostApplications } from "../../../services/api/adminHostApplicationApi";
import { getAdminProperties } from "../../../services/api/adminPropertyApi";

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState<{ applications: number | null; properties: number | null }>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.allSettled([
      getAdminHostApplications(1, 1, "SUBMITTED", signal),
      getAdminHostApplications(1, 1, "UNDER_REVIEW", signal),
      getAdminProperties(1, 1, "PENDING_REVIEW", signal),
    ]).then(([submitted, underReview, properties]) => {
      if (signal.aborted) return;

      setCounts({
        applications: submitted.status === "fulfilled" && underReview.status === "fulfilled"
          ? submitted.value.pagination.total + underReview.value.pagination.total
          : null,
        properties: properties.status === "fulfilled" ? properties.value.total : null,
      });
    });
    return () => controller.abort();
  }, []);

  const queues = [
    { label: "Host applications", status: "Awaiting review", count: counts?.applications, href: "/admin/host-applications", icon: FileCheck2 },
    { label: "Property reviews", status: "Pending review", count: counts?.properties, href: "/admin/properties", icon: Building2 },
  ];

  return (
    <div>
      <PageHeader title="Overview" description="Open a review queue to pick up pending submissions." />
      <div className="grid gap-4 md:grid-cols-2">
        {queues.map(({ label, status, count, href, icon: Icon }) => (
          <Link
            key={href}
            to={href}
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-primary sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon size={21} /></span>
              <ArrowUpRight size={19} className="text-text-secondary group-hover:text-primary" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-text">{label}</h2>
            <p className="mt-2 text-sm text-text-secondary">
              {count === undefined ? "Loading count…" : count === null ? "Count unavailable" : `${count} ${status.toLowerCase()}`}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
