import type { HostBookingRecord, HostBookingStatus } from "../../../services/api/hostBookingApi";

export const statuses = {
  CONFIRMED: { label: "Confirmed", color: "#15977e" },
  PENDING_PAYMENT: { label: "Pending payment", color: "#e5a330" },
  CANCELLED: { label: "Cancelled", color: "#d95572" },
  PAYMENT_FAILED: { label: "Payment failed", color: "#8870bf" },
  EXPIRED: { label: "Expired", color: "#8995a9" },
} satisfies Record<HostBookingStatus, { label: string; color: string }>;

export function dayKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function formatDay(value: string) {
  return new Date(value.slice(0, 10) + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export function money(amount: number, currency: string, compact = false) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
    notation: compact ? "compact" : "standard",
  }).format(amount / 100);
}

type Totals = Map<string, number>;

export function amounts(totals: Totals) {
  return Array.from(totals, ([currency, value]) => money(value, currency)).join(" · ") || "—";
}

function addRevenue(totals: Totals, booking: HostBookingRecord) {
  if (booking.payment?.status !== "SUCCEEDED") return;
  totals.set(booking.currency, (totals.get(booking.currency) ?? 0) + booking.totalAmountMinor);
}

interface Group {
  count: number;
  guests: number;
  latest: HostBookingRecord;
  revenue: Totals;
}

function record(groups: Map<string, Group>, id: string, booking: HostBookingRecord) {
  const group = groups.get(id) ?? { count: 0, guests: 0, latest: booking, revenue: new Map<string, number>() };
  group.count++;
  group.guests += booking.guestCount;
  if (booking.createdAt > group.latest.createdAt) group.latest = booking;
  addRevenue(group.revenue, booking);
  groups.set(id, group);
}

export function summarize(bookings: HostBookingRecord[], today: string) {
  const customers = new Map<string, Group>();
  const properties = new Map<string, Group>();
  const revenue: Totals = new Map();
  const counts = new Map<HostBookingStatus, number>();
  const movements: { booking: HostBookingRecord; date: string; label: string }[] = [];
  const stays: Record<"arrivals" | "departures" | "tonight", HostBookingRecord[]> = { arrivals: [], departures: [], tonight: [] };
  let guests = 0;
  let nights = 0;

  for (const booking of bookings) {
    counts.set(booking.status, (counts.get(booking.status) ?? 0) + 1);
    if (booking.status !== "CONFIRMED") continue;
    record(customers, booking.guestId, booking);
    record(properties, booking.property.id, booking);
    addRevenue(revenue, booking);
    guests += booking.guestCount;
    const start = booking.checkIn.slice(0, 10);
    const end = booking.checkOut.slice(0, 10);
    nights += (Date.parse(end) - Date.parse(start)) / 86400000;
    if (start === today) stays.arrivals.push(booking);
    if (end === today) stays.departures.push(booking);
    if (start <= today && today < end) stays.tonight.push(booking);
    if (start > today) movements.push({ booking, date: start, label: "Check-in" });
    if (end > today) movements.push({ booking, date: end, label: "Check-out" });
  }

  return {
    revenue, counts, guests, nights, stays,
    customers: Array.from(customers.values()).sort((a, b) =>
      b.count - a.count || b.latest.createdAt.localeCompare(a.latest.createdAt)),
    properties: Array.from(properties.values()).sort((a, b) => b.count - a.count),
    movements: movements.sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function monthlyActivity(bookings: HostBookingRecord[], today: string) {
  const date = new Date(today + "T00:00:00");
  const months = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(date.getFullYear(), date.getMonth() - 5 + index, 1);
    return {
      key: dayKey(start).slice(0, 7),
      label: start.toLocaleDateString("en-IN", { month: "short" }),
      count: 0,
      revenue: new Map<string, number>(),
    };
  });
  for (const booking of bookings) {
    const key = dayKey(new Date(booking.createdAt)).slice(0, 7);
    const month = months.find((item) => item.key === key);
    if (!month) continue;
    month.count++;
    if (booking.status === "CONFIRMED") addRevenue(month.revenue, booking);
  }
  return months;
}

export function filterCustomers(customers: Group[], history: HostBookingRecord[], query: string, repeatOnly: boolean) {
  const term = query.trim().toLowerCase();
  const matchingGuests = new Set<string>();
  if (term) {
    for (const booking of history) {
      if (booking.status === "CONFIRMED" && booking.bookingReference.toLowerCase().includes(term)) {
        matchingGuests.add(booking.guestId);
      }
    }
  }
  return customers.filter(({ latest, count }) =>
    (!repeatOnly || count > 1) && (latest.guestId.toLowerCase().includes(term) || matchingGuests.has(latest.guestId))
  );
}
