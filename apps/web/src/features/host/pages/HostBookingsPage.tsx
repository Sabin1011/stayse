
import { useEffect, useState } from "react";

import {
  CalendarDays,
  Users,
  MapPin,
  CreditCard,
  RefreshCw,
  Search,
  CalendarCheck,
  IndianRupee,
  ReceiptText,
  ArrowRight,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import PageHeader from "../../../components/ui/PageHeader";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";

import {
  getHostBookings,
  type GetHostBookingsResponse,
  type HostBookingRecord,
  type HostBookingStatus,
  type HostPaymentStatus,
} from "../../../services/api/hostBookingApi";

import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";

type FilterStatus = "ALL" | HostBookingStatus;

const bookingStatusConfig: Record<
  HostBookingStatus,
  {
    label: string;
    variant: "success" | "warning" | "error" | "info" | "neutral";
  }
> = {
  PENDING_PAYMENT: {
    label: "Pending payment",
    variant: "warning",
  },
  CONFIRMED: {
    label: "Confirmed",
    variant: "success",
  },
  PAYMENT_FAILED: {
    label: "Payment failed",
    variant: "error",
  },
  EXPIRED: {
    label: "Expired",
    variant: "neutral",
  },
  CANCELLED: {
    label: "Cancelled",
    variant: "neutral",
  },
};

const paymentStatusConfig: Record<
  HostPaymentStatus,
  {
    label: string;
    variant: "success" | "warning" | "error" | "info" | "neutral";
  }
> = {
  PENDING: {
    label: "Pending",
    variant: "warning",
  },
  SUCCEEDED: {
    label: "Paid",
    variant: "success",
  },
  FAILED: {
    label: "Failed",
    variant: "error",
  },
  REFUNDED: {
    label: "Refunded",
    variant: "info",
  },
};

const filters: { label: string; value: FilterStatus }[] = [
  { label: "All bookings", value: "ALL" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Pending payment", value: "PENDING_PAYMENT" },
  { label: "Payment failed", value: "PAYMENT_FAILED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Expired", value: "EXPIRED" },
];

function formatDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCurrency(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function getNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn.slice(0, 10)}T00:00:00`);
  const end = new Date(`${checkOut.slice(0, 10)}T00:00:00`);

  return Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 86400000),
  );
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return "Unable to load bookings. Please try again.";
}

function BookingCard({ booking, search }: { booking: HostBookingRecord; search: string }) {
  const bookingStatus = bookingStatusConfig[booking.status];

  const paymentStatus = booking.payment
    ? paymentStatusConfig[booking.payment.status]
    : null;

  const nights = getNights(booking.checkIn, booking.checkOut);

  return (
    <Card className="overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex min-w-0 gap-4">
            <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-secondary sm:h-24 sm:w-32">
              {booking.property.coverImageUrl ? (
                <img
                  src={booking.property.coverImageUrl}
                  alt={booking.property.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <CalendarCheck
                    size={26}
                    className="text-text-secondary"
                  />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                {booking.bookingReference}
              </p>

              <h3 className="mt-1 truncate text-base font-bold text-text sm:text-lg">
                {booking.property.title}
              </h3>

              <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                <MapPin size={14} />
                {booking.property.city}, {booking.property.state}
              </p>

              <div className="mt-3">
                <Badge variant={bookingStatus.variant}>
                  {bookingStatus.label}
                </Badge>
              </div>
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="text-xs text-text-secondary">Booking amount</p>
            <p className="mt-1 text-xl font-bold text-text">
              {formatCurrency(
                booking.totalAmountMinor,
                booking.currency,
              )}
            </p>
          </div>
        </div>

        <div className="my-5 border-t border-border" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <CalendarDays size={15} />
              Stay dates
            </div>

            <p className="mt-2 text-sm font-semibold text-text">
              {formatDate(booking.checkIn)}
            </p>

            <p className="mt-1 text-sm text-text-secondary">
              to {formatDate(booking.checkOut)}
            </p>

            <p className="mt-1 text-xs text-text-secondary">
              {nights} {nights === 1 ? "night" : "nights"}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <Users size={15} />
              Guest details
            </div>

            <p className="mt-2 text-sm font-semibold text-text">
              {booking.guestCount}{" "}
              {booking.guestCount === 1 ? "guest" : "guests"}
            </p>

            <p className="mt-1 break-all text-xs text-text-secondary">
              Guest ID: {booking.guestId}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <CreditCard size={15} />
              Payment
            </div>

            {paymentStatus ? (
              <>
                <div className="mt-2">
                  <Badge variant={paymentStatus.variant}>
                    {paymentStatus.label}
                  </Badge>
                </div>

                <p className="mt-2 text-sm font-semibold text-text">
                  {formatCurrency(
                    booking.payment!.amountMinor,
                    booking.payment!.currency,
                  )}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  Razorpay
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-text-secondary">
                No payment record
              </p>
            )}
          </div>
        </div>

        {booking.payment && (
          <>
            <div className="my-5 border-t border-border" />

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="min-w-0">
                <p className="font-medium text-text-secondary">
                  Razorpay Order ID
                </p>
                <p className="mt-1 break-all font-medium text-text">
                  {booking.payment.providerOrderId ?? "Not available"}
                </p>
              </div>

              <div className="min-w-0">
                <p className="font-medium text-text-secondary">
                  Razorpay Payment ID
                </p>
                <p className="mt-1 break-all font-medium text-text">
                  {booking.payment.providerPaymentId ?? "Not available"}
                </p>
              </div>
            </div>
          </>
        )}

        <div className="mt-5 flex justify-end border-t border-border pt-4">
          <Link
            to={`/host/bookings/${booking.id}${search}`}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
          >
            View booking details <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </Card>
  );
}

export default function HostBookingsPage() {
  const location = useLocation();
  const pagination = useListPagination();
  const { page, limit, update } = pagination;
  const query = pagination.params.get("search") ?? "";
  const filter = filters.find(({ value }) => value === pagination.params.get("status"))?.value ?? "ALL";
  const [search, setSearch] = useState(query);
  const [previousQuery, setPreviousQuery] = useState(query);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: GetHostBookingsResponse; error?: string }>();
  const key = JSON.stringify([page, limit, query, filter, attempt]);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const summary = result?.data?.summary;
  const loading = !current;
  const error = current?.error;

  if (previousQuery !== query) {
    setPreviousQuery(query);
    setSearch(query);
  }

  useEffect(() => {
    if (search.trim() === query) return;
    const timeout = window.setTimeout(() => {
      update({ search: search.trim() || null, page: null }, { replace: true, preventScrollReset: true });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search, query, update]);

  useEffect(() => {
    const controller = new AbortController();
    void getHostBookings({
      page, limit, search: query,
      ...(filter === "ALL" ? {} : { status: filter }),
    }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [page, limit, query, filter, key]);

  useEffect(() => {
    if (data && data.pagination.page !== page) {
      update({
        page: data.pagination.page > 1 ? String(data.pagination.page) : null,
      }, { replace: true, preventScrollReset: true });
    }
  }, [data, page, update]);

  const refresh = () => setAttempt((value) => value + 1);
  const total = data?.total ?? 0;
  const bookings = data?.bookings ?? [];

  return (
    <div className="space-y-7">
      <PageHeader
        title="Bookings"
        description="View reservations made for your properties and track their payment details."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="!p-3 sm:!p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary">
                Total bookings
              </p>
              <p className="mt-2 text-2xl font-bold text-text">
                {summary?.all ?? "—"}
              </p>
            </div>
            <div className="hidden shrink-0 rounded-xl sm:block bg-primary/10 p-3 text-primary">
              <ReceiptText size={21} />
            </div>
          </div>
        </Card>

        <Card className="!p-3 sm:!p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary">
                Confirmed bookings
              </p>
              <p className="mt-2 text-2xl font-bold text-text">
                {summary?.confirmed ?? "—"}
              </p>
            </div>
            <div className="hidden shrink-0 rounded-xl sm:block bg-success/10 p-3 text-success">
              <CalendarCheck size={21} />
            </div>
          </div>
        </Card>

        <Card className="!p-3 sm:!p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary">
                Pending payments
              </p>
              <p className="mt-2 text-2xl font-bold text-text">
                {summary?.pending ?? "—"}
              </p>
            </div>
            <div className="hidden shrink-0 rounded-xl sm:block bg-warning/10 p-3 text-warning">
              <CreditCard size={21} />
            </div>
          </div>
        </Card>

        <Card className="!p-3 sm:!p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary">
                Confirmed payment revenue
              </p>
              <p className="mt-2 text-xl font-bold text-text">
                {summary
                  ? summary.revenue.length
                    ? summary.revenue.map(({ currency, amountMinor }) => formatCurrency(amountMinor, currency)).join(" · ")
                    : "—"
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Successful payments only
              </p>
            </div>
            <div className="hidden shrink-0 rounded-xl sm:block bg-success/10 p-3 text-success">
              <IndianRupee size={21} />
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <Input
              aria-label="Search bookings"
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search booking reference, property, city or guest ID..."
              className="pl-10"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => update({
                  status: item.value === "ALL" ? null : item.value, page: null,
                }, { preventScrollReset: true })}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  filter === item.value
                    ? "bg-primary text-on-primary"
                    : "border border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-text"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16">
          <RefreshCw
            size={25}
            className="animate-spin text-primary"
          />
          <p className="mt-4 text-sm font-medium text-text-secondary">
            Loading your bookings...
          </p>
        </div>
      ) : error ? (
        <Card>
          <div className="flex flex-col items-center py-10 text-center">
            <p className="font-semibold text-error">
              Unable to load bookings
            </p>
            <p className="mt-2 max-w-md text-sm text-text-secondary">
              {error}
            </p>
            <Button
              type="button"
              className="mt-5"
              onClick={refresh}
            >
              Try again
            </Button>
          </div>
        </Card>
      ) : bookings.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-12 text-center">
            <div className="rounded-2xl bg-surface-secondary p-4 text-text-secondary">
              <CalendarDays size={30} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-text">
              {(summary?.all ?? 0) === 0
                ? "No bookings yet"
                : "No matching bookings"}
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
              {(summary?.all ?? 0) === 0
                ? "When guests book one of your properties, their reservations and payment information will appear here."
                : "Try changing your search or selecting a different booking status."}
            </p>

            {(search || filter !== "ALL") && (
              <Button
                type="button"
                variant="outline"
                className="mt-5"
                onClick={() => {
                  setSearch("");
                  update({ search: null, status: null, page: null }, { preventScrollReset: true });
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text">
              {total} {total === 1 ? "booking" : "bookings"}
            </p>
          </div>

          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} search={location.search} />
          ))}

          {data && (
            <ListPagination
              page={data.pagination.page}
              limit={data.pagination.limit}
              total={data.total}
              totalPages={data.pagination.totalPages}
              pageSizes={pagination.pageSizes}
              onPageChange={pagination.setPage}
              onLimitChange={pagination.setLimit}
            />
          )}
        </div>
      )}
    </div>
  );
}
