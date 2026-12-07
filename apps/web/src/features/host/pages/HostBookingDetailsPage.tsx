import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  MapPin,
  ReceiptText,
  Users,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/ui/PageHeader";
import { getHostBooking, type HostBookingRecord } from "../../../services/api/hostBookingApi";

const bookingStatusConfig: Record<HostBookingRecord["status"], { label: string; variant: "success" | "warning" | "error" | "info" | "neutral" }> = {
  PENDING_PAYMENT: { label: "Pending payment", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "success" },
  PAYMENT_FAILED: { label: "Payment failed", variant: "error" },
  EXPIRED: { label: "Expired", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "neutral" },
};

const paymentStatusConfig: Record<NonNullable<HostBookingRecord["payment"]>["status"], { label: string; variant: "success" | "warning" | "error" | "info" | "neutral" }> = {
  PENDING: { label: "Pending", variant: "warning" },
  SUCCEEDED: { label: "Paid", variant: "success" },
  FAILED: { label: "Failed", variant: "error" },
  REFUNDED: { label: "Refunded", variant: "info" },
};

function formatDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatCurrency(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amountMinor / 100);
}

function getNights(checkIn: string, checkOut: string): number {
  return Math.max(0, Math.round((Date.parse(`${checkOut.slice(0, 10)}T00:00:00`) - Date.parse(`${checkIn.slice(0, 10)}T00:00:00`)) / 86400000));
}

export default function HostBookingDetailsPage() {
  const location = useLocation();
  const { bookingId = "" } = useParams();
  const [booking, setBooking] = useState<HostBookingRecord>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    void getHostBooking(bookingId, controller.signal)
      .then(setBooking)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const message = typeof cause === "object" && cause !== null && "response" in cause
          ? (cause as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
        setError(message ?? "Unable to load this booking. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [bookingId]);

  if (loading) {
    return <div className="rounded-2xl border border-border bg-surface px-5 py-16 text-center text-sm text-text-secondary">Loading booking details…</div>;
  }

  if (error || !booking) {
    return (
      <Card>
        <p className="font-semibold text-error">Could not open booking</p>
        <p className="mt-2 text-sm text-text-secondary">{error ?? "This booking is unavailable."}</p>
        <Link to={`/host/bookings${location.search}`} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text shadow-sm transition hover:border-primary/40 hover:bg-surface-secondary">
          <ArrowLeft size={16} /> Back to bookings
        </Link>
      </Card>
    );
  }

  const bookingStatus = bookingStatusConfig[booking.status];
  const paymentStatus = booking.payment ? paymentStatusConfig[booking.payment.status] : undefined;
  const nights = getNights(booking.checkIn, booking.checkOut);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Booking details"
        description={`Reservation ${booking.bookingReference}`}
        action={<Link to={`/host/bookings${location.search}`} className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text shadow-sm transition hover:border-primary/40 hover:bg-surface-secondary"><ArrowLeft size={16} /> All bookings</Link>}
      />

      <Card className="overflow-hidden !p-0">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-secondary sm:h-28 sm:w-40">
            {booking.property.coverImageUrl
              ? <img src={booking.property.coverImageUrl} alt={booking.property.title} className="h-full w-full object-cover" />
              : <div className="grid h-full place-items-center text-text-secondary"><ReceiptText size={28} /></div>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{booking.bookingReference}</p>
            <h2 className="mt-1 text-xl font-bold text-text">{booking.property.title}</h2>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-text-secondary"><MapPin size={15} />{booking.property.city}, {booking.property.state}</p>
            <div className="mt-3"><Badge variant={bookingStatus.variant}>{bookingStatus.label}</Badge></div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm text-text-secondary">Total booking amount</p>
            <p className="mt-1 text-2xl font-bold text-text">{formatCurrency(booking.totalAmountMinor, booking.currency)}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-bold text-text"><CalendarDays size={19} className="text-primary" /> Stay details</h2>
          <dl className="mt-5 grid grid-cols-2 gap-5">
            <div><dt className="text-sm text-text-secondary">Check-in</dt><dd className="mt-1 font-semibold text-text">{formatDate(booking.checkIn)}</dd></div>
            <div><dt className="text-sm text-text-secondary">Check-out</dt><dd className="mt-1 font-semibold text-text">{formatDate(booking.checkOut)}</dd></div>
            <div><dt className="text-sm text-text-secondary">Length of stay</dt><dd className="mt-1 font-semibold text-text">{nights} {nights === 1 ? "night" : "nights"}</dd></div>
            <div><dt className="text-sm text-text-secondary">Guests</dt><dd className="mt-1 flex items-center gap-1.5 font-semibold text-text"><Users size={15} />{booking.guestCount}</dd></div>
          </dl>
          <div className="mt-5 border-t border-border pt-4 text-sm text-text-secondary">Booked {formatDateTime(booking.createdAt)}</div>
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 text-lg font-bold text-text"><ReceiptText size={19} className="text-primary" /> Price summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-text-secondary">Stay subtotal</dt><dd className="font-medium text-text">{formatCurrency(booking.subtotalMinor, booking.currency)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-text-secondary">Cleaning fee</dt><dd className="font-medium text-text">{formatCurrency(booking.cleaningFeeMinor, booking.currency)}</dd></div>
            <div className="flex justify-between gap-4 border-t border-border pt-3 text-base"><dt className="font-semibold text-text">Total</dt><dd className="font-bold text-text">{formatCurrency(booking.totalAmountMinor, booking.currency)}</dd></div>
          </dl>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-text"><CreditCard size={19} className="text-primary" /> Payment details</h2>
          {booking.payment ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3"><Badge variant={paymentStatus!.variant}>{paymentStatus!.label}</Badge><span className="text-sm text-text-secondary">{booking.payment.provider} · {formatCurrency(booking.payment.amountMinor, booking.payment.currency)}</span></div>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><dt className="text-xs font-medium text-text-secondary">Payment recorded</dt><dd className="mt-1 text-sm text-text">{formatDateTime(booking.payment.createdAt)}</dd></div>
                <div><dt className="text-xs font-medium text-text-secondary">Razorpay order ID</dt><dd className="mt-1 break-all text-sm text-text">{booking.payment.providerOrderId ?? "Not available"}</dd></div>
                <div className="sm:col-span-2"><dt className="text-xs font-medium text-text-secondary">Razorpay payment ID</dt><dd className="mt-1 break-all text-sm text-text">{booking.payment.providerPaymentId ?? "Not available"}</dd></div>
              </dl>
            </>
          ) : <p className="mt-4 text-sm text-text-secondary">No payment record is available for this booking.</p>}
          <div className="mt-5 border-t border-border pt-4"><p className="text-xs font-medium text-text-secondary">Guest reference</p><p className="mt-1 break-all text-sm text-text">{booking.guestId}</p></div>
        </Card>
      </div>
    </div>
  );
}
