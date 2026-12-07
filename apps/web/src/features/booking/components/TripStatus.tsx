import Badge from "../../../components/ui/Badge";
import type { GuestTrip } from "../../../services/api/guestTripApi";

const statuses = {
  PENDING_PAYMENT: { label: "Pending payment", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "success" },
  PAYMENT_FAILED: { label: "Payment failed", variant: "error" },
  EXPIRED: { label: "Expired", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "neutral" },
} as const;

export default function TripStatus({ status }: { status: GuestTrip["status"] }) {
  const { label, variant } = statuses[status];
  return <Badge variant={variant}>{label}</Badge>;
}
