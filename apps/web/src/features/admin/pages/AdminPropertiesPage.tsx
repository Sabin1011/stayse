
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  RefreshCw,
  Building2,
  MapPin,
  Eye,
  Clock3,
  CheckCircle2,
  XCircle,
  ClipboardList,
} from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/pagination/Pagination";
import PageSizeSelector from "../../../components/pagination/PageSizeSelector";

import {
  getAdminProperties,
  type AdminPropertyFilter,
  type AdminPropertyCounts,
} from "../../../services/api/adminPropertyApi";

import type {
  PropertyRecord,
} from "../../host/types/property.types";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const FILTERS: {
  label: string;
  value: AdminPropertyFilter;
}[] = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING_REVIEW" },
  { label: "Approved", value: "PUBLISHED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Changes Requested", value: "CHANGES_REQUESTED" },
];

const EMPTY_COUNTS: AdminPropertyCounts = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  changesRequested: 0,
};

function getStatusDisplay(status: string) {
  switch (status) {
    case "PENDING_REVIEW":
      return {
        label: "Pending review",
        className: "bg-amber-100 text-amber-800",
      };

    case "PUBLISHED":
      return {
        label: "Approved",
        className: "bg-emerald-100 text-emerald-800",
      };

    case "REJECTED":
      return {
        label: "Rejected",
        className: "bg-red-100 text-red-800",
      };

    case "CHANGES_REQUESTED":
      return {
        label: "Changes requested",
        className: "bg-blue-100 text-blue-800",
      };

    default:
      return {
        label: status,
        className: "bg-gray-100 text-gray-700",
      };
  }
}

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);

  const [filter, setFilter] =
    useState<AdminPropertyFilter>("PENDING_REVIEW");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [counts, setCounts] =
    useState<AdminPropertyCounts>(EMPTY_COUNTS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminProperties(
        page,
        limit,
        filter,
      );

      setProperties(response.properties);
      setTotal(response.total);
      setTotalPages(response.totalPages);
      setCounts(response.counts);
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

      setError(message ?? "Unable to load properties.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, filter]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const handleFilterChange = (newFilter: AdminPropertyFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  const handlePageSizeChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Property Management"
        description="Manage property submissions, review decisions and published properties."
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <SummaryCard
          title="Total properties"
          value={counts.total}
          icon={<ClipboardList size={20} />}
          description="All submitted properties"
        />

        <SummaryCard
          title="Pending reviews"
          value={counts.pending}
          icon={<Clock3 size={20} />}
          description="Waiting for admin review"
        />

        <SummaryCard
          title="Approved"
          value={counts.approved}
          icon={<CheckCircle2 size={20} />}
          description="Published properties"
        />

        <SummaryCard
          title="Rejected"
          value={counts.rejected}
          icon={<XCircle size={20} />}
          description="Rejected submissions"
        />
      </div>

      {/* Main floating panel */}
      <section className="flex min-h-[760px] flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">

        {/* Panel heading */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-text">
              Property submissions
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              {total} properties in this view
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PageSizeSelector
              value={limit}
              options={PAGE_SIZE_OPTIONS}
              onChange={handlePageSizeChange}
            />

            <button
              type="button"
              onClick={() => void loadProperties()}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text shadow-sm transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Status filters */}
        <div className="mb-6 flex gap-2 overflow-x-auto border-b border-border pb-3">
          {FILTERS.map((item) => {
            const active = filter === item.value;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleFilterChange(item.value)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "border border-border bg-surface text-text-secondary hover:bg-background hover:text-text"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Property list */}
        <div className="flex flex-1 flex-col">
          {loading ? (
            <div className="flex flex-1 items-center justify-center">
              <RefreshCw
                size={26}
                className="animate-spin text-primary"
              />
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={() => void loadProperties()}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Try again
              </button>
            </div>
          ) : properties.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-background">
                <Building2
                  size={32}
                  className="text-text-secondary"
                />
              </div>

              <h3 className="mt-4 font-bold text-text">
                No properties found
              </h3>

              <p className="mt-2 text-sm text-text-secondary">
                There are no properties matching this status.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {properties.map((record) => {
                const property = record.props;
                const status = getStatusDisplay(property.status);

                return (
                  <article
                    key={property.id}
                    className="group flex min-h-[176px] flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:flex-row sm:items-center"
                  >
                    <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl bg-background sm:h-[144px] sm:w-48">
                      <img
                        src={
                          property.images[0]?.imageUrl ??
                          "/placeholder-property.png"
                        }
                        alt={property.basicDetails.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${status.className}`}
                          >
                            {status.label}
                          </span>

                          <span className="text-xs font-medium text-text-secondary">
                            {property.basicDetails.propertyType}
                          </span>
                        </div>

                        <h3 className="mt-3 truncate text-lg font-bold text-text">
                          {property.basicDetails.title}
                        </h3>

                        <p className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
                          <MapPin size={14} />
                          {property.location.city},{" "}
                          {property.location.state}
                        </p>

                        <p className="mt-2 truncate text-xs text-text-secondary">
                          Host ID: {property.hostId}
                        </p>

                        <p className="mt-2 text-sm font-bold text-text">
                          ₹
                          {property.pricing.pricePerNight.toLocaleString("en-IN")}
                          <span className="font-normal text-text-secondary">
                            {" "}/ night
                          </span>
                        </p>

                        {property.review && (
                          <p className="mt-2 line-clamp-2 text-xs text-text-secondary">
                            Latest review: {property.review.reviewNote || "No review note"}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        <Link
                          to={`/admin/properties/${property.id}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover sm:w-auto"
                        >
                          <Eye size={16} />
                          View property
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom pagination */}
        {!loading && !error && total > 0 && (
          <div className="mt-auto pt-6">
            <div className="border-t border-border pt-5">
              <Pagination
                page={page}
                totalPages={totalPages}
                total={total}
                limit={limit}
                onPageChange={setPage}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface SummaryCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
}

function SummaryCard({
  title,
  value,
  icon,
  description,
}: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-text-secondary">
          {title}
        </p>

        <div className="rounded-xl bg-background p-2 text-primary">
          {icon}
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold text-text">
        {value.toLocaleString("en-IN")}
      </p>

      <p className="mt-1 text-xs text-text-secondary">
        {description}
      </p>
    </div>
  );
}
