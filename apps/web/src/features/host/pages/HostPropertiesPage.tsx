import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  Building2,
  CircleCheck,
  FilePenLine,
  Plus,
  RefreshCw,
  MapPin,
  BedDouble,
  Users,
  Trash2,
} from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";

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

  const refresh = () => setAttempt((value) => value + 1);
  const setStatus = (next: string | null) => {
    update({ status: next, page: null }, { preventScrollReset: true });
  };

  return (
    <div className="space-y-7">
      <PageHeader
        title="Properties"
        description="Manage your listings, drafts, and submissions."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/host/properties/new"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary lg:hidden"
            >
              <Plus size={16} /> Add property
            </Link>
            <Button type="button" variant="outline" onClick={refresh} disabled={!current}>
              <RefreshCw size={16} className={!current ? "animate-spin" : ""} />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {[
          { label: "All properties", value: counts?.all, icon: Building2, color: "bg-primary/10 text-primary" },
          { label: "Published", value: counts?.published, icon: CircleCheck, color: "bg-success/10 text-success" },
          { label: "Drafts", value: counts?.drafts, icon: FilePenLine, color: "bg-warning/10 text-warning" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="!p-3 sm:!p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">{label}</p>
                <p className="mt-2 text-2xl font-bold text-text">{value ?? "—"}</p>
              </div>
              <div className={`hidden shrink-0 rounded-xl p-3 sm:block ${color}`}>
                <Icon size={21} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <div role="group" aria-label="Filter by property status" className="flex gap-2 overflow-x-auto pb-1">
          {[
            { value: null, label: "All statuses" },
            ...Object.entries(statusConfig).map(([value, { label }]) => ({ value, label })),
          ].map(({ value, label }) => {
            const active = (status ?? null) === value;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(value)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-on-primary"
                    : "border border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-text"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Card>

      {deleteError && <p role="alert" className="text-sm text-error">{deleteError}</p>}

      {!current ? (
        <div role="status" className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16">
          <RefreshCw size={25} className="animate-spin text-primary" />
          <p className="mt-4 text-sm font-medium text-text-secondary">Loading your properties...</p>
        </div>
      ) : current.error ? (
        <Card>
          <div className="flex flex-col items-center py-10 text-center">
            <p role="alert" className="font-semibold text-error">{current.error}</p>
            <Button type="button" className="mt-5" onClick={refresh}>Try again</Button>
          </div>
        </Card>
      ) : data?.properties.length ? (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-text">
            {data.total} {data.total === 1 ? "property" : "properties"}
          </p>

          {data.properties.map(({ props: item }) => {
            if (!item.id) return null;
            const id = item.id;
            const badge = statusConfig[item.status];
            const canEdit = item.revision?.status !== "PENDING_REVIEW"
              && ["DRAFT", "CHANGES_REQUESTED", "PUBLISHED"].includes(item.status);

            return (
              <Card key={id} className="overflow-hidden">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-secondary text-text-secondary sm:h-24 sm:w-32">
                        {item.images[0]?.imageUrl ? (
                          <img src={item.images[0].imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                        ) : (
                          <Building2 size={26} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="break-words text-base font-bold text-text sm:text-lg">{item.basicDetails.title}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                          <MapPin size={14} className="shrink-0" />
                          {item.location.city}, {item.location.state}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          {item.revision?.status === "PENDING_REVIEW" && (
                            <Badge variant="warning">Revision pending review</Badge>
                          )}
                          {item.revision?.status === "CHANGES_REQUESTED" && (
                            <Badge variant="warning">Revision needs changes</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 sm:text-right">
                      <p className="text-xs text-text-secondary">Price per night</p>
                      <p className="mt-1 text-xl font-bold text-text">
                        {new Intl.NumberFormat("en-IN", { style: "currency", currency: item.pricing.currency }).format(item.pricing.pricePerNight)}
                      </p>
                    </div>
                  </div>

                  <div className="my-5 border-t border-border" />

                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                    <div>
                      <p className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                        <Users size={15} /> Guest capacity
                      </p>
                      <p className="mt-2 text-sm font-semibold text-text">
                        {item.basicDetails.guestCapacity} {item.basicDetails.guestCapacity === 1 ? "guest" : "guests"}
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                        <BedDouble size={15} /> Bedrooms
                      </p>
                      <p className="mt-2 text-sm font-semibold text-text">{item.basicDetails.bedrooms}</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                    {item.status === "DRAFT" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={deletingId === id}
                        onClick={() => void handleDelete(id)}
                        aria-label={`Delete ${item.basicDetails.title}`}
                      >
                        <Trash2 size={15} /> Delete draft
                      </Button>
                    )}
                    <Link
                      to={`/host/properties/${id}/edit`}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
                    >
                      {canEdit ? "Edit property" : "View property"} <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}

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
      ) : (
        <Card>
          <div className="flex flex-col items-center py-12 text-center">
            <div className="rounded-2xl bg-surface-secondary p-4 text-text-secondary">
              <Building2 size={30} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-text">
              {status ? "No listings with this status" : "No properties yet"}
            </h3>
            {status ? (
              <Button type="button" variant="outline" className="mt-5" onClick={() => setStatus(null)}>
                Clear status filter
              </Button>
            ) : (
              <Link to="/host/properties/new" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <Plus size={16} /> Add property
              </Link>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
