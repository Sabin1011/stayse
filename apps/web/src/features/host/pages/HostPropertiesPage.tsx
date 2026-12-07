import { useEffect, useState } from "react";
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
} from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";

import {
  deleteProperty,
  getMyProperties,
} from "../../../services/api/propertyApi";

import type {
  PropertyStatus,
} from "../types/property.types";

import type { GetMyPropertiesPageResponse } from "../types/property.types";
import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";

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
  const pagination = useListPagination();
  const { page, limit, update } = pagination;
  const statusParam = pagination.params.get("status");
  const status = statusParam && Object.hasOwn(statusConfig, statusParam)
    ? statusParam as PropertyStatus
    : undefined;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: GetMyPropertiesPageResponse;
    error?: string;
  }>();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const key = JSON.stringify([page, limit, status, attempt]);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const counts = result?.data?.counts;

  useEffect(() => {
    const controller = new AbortController();
    void getMyProperties({ page, limit, status }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ key, error: "Unable to load your properties. Please try again." });
        }
      });
    return () => controller.abort();
  }, [key, page, limit, status]);

  useEffect(() => {
    if (data && data.page !== page) {
      update({ page: data.page > 1 ? String(data.page) : null }, { replace: true, preventScrollReset: true });
    }
  }, [data, page, update]);

  const handleDelete = async (propertyId: string) => {
    if (!window.confirm("Delete this draft property? This action cannot be undone.")) return;

    setDeletingId(propertyId);
    setDeleteError("");
    try {
      await deleteProperty(propertyId);
      setAttempt((value) => value + 1);
    } catch {
      setDeleteError("Unable to delete this property. Only draft properties can be deleted.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Properties"
        description="Manage your listings, drafts, and submissions."
        action={
          <Link
            to="/host/properties/new"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary lg:hidden"
          >
            <Plus size={16} /> Add property
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { label: "All properties", value: counts?.all },
          { label: "Drafts", value: counts?.drafts },
          { label: "Published", value: counts?.published },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-surface px-3 py-4 sm:px-5">
            <p className="text-xs font-medium text-text-secondary sm:text-sm">{label}</p>
            <p className="mt-1 text-2xl font-bold text-text">{value ?? "—"}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <h2 className="font-bold text-text">Your listings</h2>
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            Status
            <select
              value={status ?? ""}
              onChange={(event) => {
                pagination.update({ status: event.target.value || null, page: null }, { preventScrollReset: true });
              }}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-text"
            >
              <option value="">All statuses</option>
              {Object.entries(statusConfig).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        {deleteError && <p role="alert" className="border-b border-border p-4 text-sm text-error">{deleteError}</p>}
        {!current ? (
          <p role="status" className="flex items-center gap-2 px-5 py-10 text-sm text-text-secondary">
            <RefreshCw size={17} className="animate-spin" /> Loading properties…
          </p>
        ) : current.error ? (
          <div className="space-y-4 p-5">
            <p role="alert" className="text-sm text-error">{current.error}</p>
            <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Try again</Button>
          </div>
        ) : data?.properties.length ? (
          <ul className="divide-y divide-border">
            {data.properties.map(({ props: item }) => {
              if (!item.id) return null;
              const id = item.id;
              const badge = statusConfig[item.status];
              const canEdit = ["DRAFT", "CHANGES_REQUESTED", "PUBLISHED"].includes(item.status);
              return (
                <li key={id} className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-secondary text-text-secondary">
                      {item.images[0]?.imageUrl
                        ? <img src={item.images[0].imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                        : <Building2 size={24} />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words font-bold text-text">{item.basicDetails.title}</h3>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
                        <MapPin size={14} className="shrink-0" /> {item.location.city}, {item.location.state}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
                        <span className="inline-flex items-center gap-1"><Users size={13} /> {item.basicDetails.guestCapacity} guests</span>
                        <span className="inline-flex items-center gap-1"><BedDouble size={13} /> {item.basicDetails.bedrooms} bedrooms</span>
                        {item.revision?.status === "PENDING_REVIEW" && <span>Revision pending review</span>}
                        {item.revision?.status === "CHANGES_REQUESTED" && <span>Revision needs changes</span>}
                      </div>
                    </div>
                  </div>

                  <p className="shrink-0 text-sm font-bold text-text">
                    {new Intl.NumberFormat("en-IN", { style: "currency", currency: item.pricing.currency }).format(item.pricing.pricePerNight)}
                    <span className="ml-1 font-normal text-text-secondary">/ night</span>
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.status === "DRAFT" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={deletingId === id}
                        onClick={() => void handleDelete(id)}
                        aria-label={`Delete ${item.basicDetails.title}`}
                      >
                        <Trash2 size={15} />
                      </Button>
                    )}
                    <Link
                      to={`/host/properties/${id}/edit`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-text hover:border-primary hover:text-primary"
                    >
                      {canEdit && <Pencil size={15} />}
                      {item.revision?.status === "PENDING_REVIEW" || !canEdit ? "View" : "Edit"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            <Building2 size={27} className="text-text-secondary" />
            <p className="font-semibold text-text">{status ? "No listings with this status" : "No properties yet"}</p>
            {status ? (
              <button type="button" className="text-sm font-semibold text-primary" onClick={() => pagination.update({ status: null, page: null })}>Clear status filter</button>
            ) : (
              <Link to="/host/properties/new" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <Plus size={16} /> Add property
              </Link>
            )}
          </div>
        )}
      </div>

      {data && data.total > 0 && (
        <div className="mt-4">
          <ListPagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            totalPages={data.totalPages}
            pageSizes={pagination.pageSizes}
            onPageChange={pagination.setPage}
            onLimitChange={pagination.setLimit}
          />
        </div>
      )}
    </div>
  );
}
