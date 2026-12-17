import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, LogIn, LogOut, Moon } from "lucide-react";
import Card from "../../../components/ui/Card";
import { formatDay, type summarize } from "./metrics";

const views = [
  { key: "arrivals", label: "Check-ins", icon: LogIn },
  { key: "departures", label: "Check-outs", icon: LogOut },
  { key: "tonight", label: "Staying tonight", icon: Moon },
] as const;

export default function TodayStays({ stays }: { stays: ReturnType<typeof summarize>["stays"] }) {
  const [selected, setSelected] = useState<keyof typeof stays | null>(null);
  const active = selected ?? views.find(({ key }) => stays[key].length)?.key ?? "arrivals";
  const bookings = stays[active];
  const guests = bookings.reduce((sum, booking) => sum + booking.guestCount, 0);

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Today’s stays</h2>
        <span aria-live="polite" className="text-sm text-text-secondary">
          {guests} {guests === 1 ? "guest" : "guests"} across {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {views.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={active === key}
            onClick={() => setSelected(key)}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border p-2 text-xs font-semibold hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary sm:flex-row sm:gap-3 sm:p-3 sm:text-sm"
          >
            <Icon size={17} /> {label} <strong className="text-base">{stays[key].length}</strong>
          </button>
        ))}
      </div>
      <div key={active} className="mt-2 max-h-64 divide-y divide-border overflow-y-auto">
        {!bookings.length && <p className="pt-4 text-sm text-text-secondary">No confirmed stays in this view.</p>}
        {bookings.map((booking) => (
          <Link key={booking.id} to={`/host/bookings/${booking.id}`} className="flex items-center gap-3 py-3 text-sm hover:text-primary">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{booking.property.title}</p>
              <p className="truncate text-xs text-text-secondary">{booking.bookingReference} · {booking.guestCount} {booking.guestCount === 1 ? "guest" : "guests"}</p>
            </div>
            <span className="text-right text-xs text-text-secondary">
              {active === "departures" ? "Arrived" : "Leaving"} {formatDay(active === "departures" ? booking.checkIn : booking.checkOut)}
            </span>
            <ChevronRight size={16} className="shrink-0" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
