import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Building2, MapPin, RefreshCw } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import PageHeader from "../../../components/ui/PageHeader";
import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";
import {
  getAdminProperties,
  type AdminPropertiesResponse,
} from "../../../services/api/adminPropertyApi";

const statuses = {
  PENDING_REVIEW: { label: "Pending review", variant: "warning" },
  PUBLISHED: { label: "Approved", variant: "success" },
  CHANGES_REQUESTED: { label: "Changes requested", variant: "info" },
  REJECTED: { label: "Rejected", variant: "error" },
  DRAFT: { label: "Draft", variant: "neutral" },
} as const;

const filters = [
  { label: "All statuses", value: "ALL" },
  { label: "Pending review", value: "PENDING_REVIEW" },
  { label: "Approved", value: "PUBLISHED" },
  { label: "Changes requested", value: "CHANGES_REQUESTED" },
  { label: "Rejected", value: "REJECTED" },
] as const;

export default function AdminPropertiesPage() {
  const paging = useListPagination();
  const { page, limit, update } = paging;
  const { search } = useLocation();
  const status = filters.find(({ value }) => value === paging.params.get("status"))?.value ?? "PENDING_REVIEW";
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: AdminPropertiesResponse; error?: boolean }>();
  const key = JSON.stringify([page, limit, status, attempt]);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const counts = result?.data?.counts;
  const refresh = () => setAttempt((count) => count + 1);

  useEffect(() => {
    const controller = new AbortController();
    void getAdminProperties(page, limit, status, controller.signal)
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
    const validPage = Math.min(page, Math.max(1, data.totalPages));
    if (validPage !== page) {
      update({ page: validPage > 1 ? String(validPage) : null }, { replace: true, preventScrollReset: true });
    }
  }, [data, page, update]);

  return (
    <div>
      <PageHeader
        title="Property reviews"
        description="Review new listings and revisions to published properties."
        action={<Button variant="outline" onClick={refresh} disabled={!current}><RefreshCw size={16} /> Refresh</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total submissions", value: counts?.total },
          { label: "Pending review", value: counts?.pending },
          { label: "Approved", value: counts?.approved },
          { label: "Rejected", value: counts?.rejected },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-surface px-4 py-4 sm:px-5">
            <p className="text-sm font-medium text-text-secondary">{label}</p>
            <p className="mt-1 text-2xl font-bold text-text">{value ?? "—"}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <h2 className="font-bold text-text">Property queue</h2>
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            Status
            <select
              value={status}
              onChange={(event) => update({
                status: event.target.value === "PENDING_REVIEW" ? null : event.target.value,
                page: null,
              }, { preventScrollReset: true })}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-text"
            >
              {filters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        {!current ? (
          <p role="status" className="px-5 py-10 text-sm text-text-secondary">Loading properties…</p>
        ) : current.error ? (
          <div className="space-y-4 p-5">
            <p role="alert" className="text-sm text-error">Unable to load properties.</p>
            <Button variant="outline" onClick={refresh}>Try again</Button>
          </div>
        ) : !data?.properties.length ? (
          <p className="px-5 py-10 text-center text-sm text-text-secondary">No properties match this status.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.properties.map(({ props: property }) => {
              if (!property.id) return null;
              const entry = statuses[property.revision?.status ?? property.status];
              const listing = property.revision?.details ?? property;
              return (
                <li key={property.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:gap-5 sm:px-5">
                  <div className="grid size-18 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-secondary text-text-secondary">
                    {property.images[0]?.imageUrl
                      ? <img src={property.images[0].imageUrl} loading="lazy" alt="" className="size-full object-cover" />
                      : <Building2 size={22} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-bold text-text">{listing.basicDetails.title}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
                      <MapPin size={14} className="shrink-0" /> {listing.location.city}, {listing.location.state}
                    </p>
                    <p className="mt-1 break-all text-xs text-text-secondary">
                      {property.revision && "Listing revision · "}Host {property.hostId} · {listing.basicDetails.propertyType.replaceAll("_", " ")}
                    </p>
                  </div>
                  <div className="ml-auto flex flex-wrap items-center gap-3">
                    <span className="text-sm font-semibold text-text">
                      {new Intl.NumberFormat("en-IN", { style: "currency", currency: listing.pricing.currency }).format(listing.pricing.pricePerNight)}
                      <span className="ml-1 font-normal text-text-secondary">/ night</span>
                    </span>
                    <Badge variant={entry.variant}>{entry.label}</Badge>
                    <Link
                      to={`/admin/properties/${property.id}${search}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-text hover:border-primary hover:text-primary"
                    >
                      Review <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data && data.total > 0 && data.properties.length > 0 && (
        <div className="mt-4">
          <ListPagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            totalPages={data.totalPages}
            pageSizes={paging.pageSizes}
            onPageChange={paging.setPage}
            onLimitChange={paging.setLimit}
          />
        </div>
      )}
    </div>
  );
}
