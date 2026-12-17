import TodayStays from "../dashboard/TodayStays";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, Building2, CalendarCheck, CalendarDays, ChevronRight,
  Moon, RefreshCw, Users, Wallet, type LucideIcon,
} from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import ApplicationStatusCard from "../../host-application/components/ApplicationStatusCard";
import { ActivityChart, StatusChart } from "../dashboard/BookingCharts";
import { amounts, dayKey, formatDay, money, statuses, summarize } from "../dashboard/metrics";
import { useHostOverview } from "../dashboard/useHostOverview";

function Metric({ to, icon: Icon, label, value, caption, featured = false }: {
  to: string; icon: LucideIcon; label: string; value: string | number; caption: string; featured?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`min-w-0 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${featured
        ? "border-transparent bg-feature text-white"
        : "border-border bg-surface"}`}
    >
      <div className="flex items-center justify-between gap-1">
        <Icon size={20} className={featured ? "text-feature-accent" : "text-primary"} />
        <ArrowUpRight size={16} className="opacity-60" />
      </div>
      <h2 className="mt-4 text-sm font-medium">{label}</h2>
      <p className="mt-1 break-words text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">{value}</p>
      <p className={`mt-2 text-xs leading-5 ${featured ? "text-white/75" : "text-text-secondary"}`}>{caption}</p>
    </Link>
  );
}

export default function HostDashboardPage() {
  const { history, counts, refresh } = useHostOverview(true);
  const [schedule, setSchedule] = useState("All");
  const today = dayKey(new Date());
  const stats = useMemo(() => summarize(history ?? [], today), [history, today]);
  const movements = stats.movements.filter((item) => schedule === "All" || item.label === schedule);
  const confirmed = stats.counts.get("CONFIRMED") ?? 0;
  const repeats = stats.customers.filter(({ count }) => count > 1).length;
  const currencies = Array.from(new Set(history?.map(({ currency }) => currency)));
  const loading = history === undefined || counts === undefined;

  return (
    <div className="space-y-6 text-text">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">{formatDay(today)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Hosting overview</h1>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </Button>
      </div>

      {(history === null || counts === null) && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning/5 p-4 text-sm">
          Couldn’t load {history === null && counts === null ? "bookings or properties" : history === null ? "bookings and customer data" : "property counts"}.
          <Button variant="outline" size="sm" onClick={refresh}>Try again</Button>
        </div>
      )}

      {history === undefined && <p role="status">Loading booking activity…</p>}
      <section aria-label="All-time totals" className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        {history && (
          <>
            <Metric featured icon={Wallet} label="Paid revenue" to="/host/bookings?status=CONFIRMED"
              value={stats.revenue.size ? amounts(stats.revenue) : "0"} caption="Confirmed and paid · All time" />
            <Metric icon={CalendarCheck} label="Bookings" to="/host/bookings" value={history.length}
              caption={`${confirmed} confirmed · ${stats.counts.get("PENDING_PAYMENT") ?? 0} pending`} />
            <Metric icon={Users} label="Customers" to="/host/customers" value={stats.customers.length}
              caption={`${repeats} repeat · ${stats.guests} guests in total`} />
          </>
        )}
        {counts && <Metric icon={Building2} label="Properties" to="/host/properties" value={counts.all}
          caption={`${counts.published} published · ${counts.drafts} drafts`} />}
      </section>

      {history && (history.length === 0 ? (
        <Card>
          <h2 className="font-bold">No bookings yet</h2>
          <p className="mt-1 text-sm text-text-secondary">Your booking trends and upcoming stays will appear here as reservations come in.</p>
          <Link to="/host/properties" className="mt-3 inline-block text-sm font-bold text-primary">Manage properties →</Link>
        </Card>
      ) : (
        <>
          <TodayStays stays={stats.stays} />
          <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
            <ActivityChart bookings={history} today={today} currencies={currencies} />
            <StatusChart counts={stats.counts} total={history.length} />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Upcoming stays</h2>
                <select className="rounded-xl border border-border bg-surface p-2 text-sm" aria-label="Schedule filter"
                  value={schedule} onChange={(event) => setSchedule(event.target.value)}>
                  <option value="All">All activity</option>
                  <option value="Check-in">Check-ins</option>
                  <option value="Check-out">Check-outs</option>
                </select>
              </div>
              <p className="mt-2 text-xs text-text-secondary">Confirmed check-ins and check-outs from tomorrow</p>
              <div className="mt-4 max-h-80 divide-y divide-border overflow-y-auto">
                {!movements.length && <p className="py-8 text-sm text-text-secondary">No upcoming stays match this view.</p>}
                {movements.map(({ booking, date, label }) => (
                  <Link key={booking.id + label} to={`/host/bookings/${booking.id}`} className="flex items-center gap-3 py-3 text-sm hover:text-primary">
                    <CalendarDays size={20} className="shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{booking.property.title}</p>
                      <p className="truncate text-xs text-text-secondary">{booking.bookingReference} · {booking.guestCount} guests</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{label}</p>
                      <p className="text-xs text-text-secondary">{date === today ? "Today" : formatDay(date)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>

            <Card className="min-w-0">
              <h2 className="text-lg font-bold">Property performance</h2>
              <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
                <Moon size={14} /> {stats.nights} nights across all confirmed bookings
              </p>
              <div className="mt-4 max-h-80 space-y-5 overflow-y-auto">
                {!stats.properties.length && <p className="py-8 text-sm text-text-secondary">No confirmed bookings yet.</p>}
                {stats.properties.map(({ latest, count, revenue }) => (
                  <Link key={latest.property.id} to={`/host/properties/${latest.property.id}/edit`} className="block text-sm hover:text-primary">
                    <p className="truncate font-semibold">{latest.property.title}</p>
                    <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-text-secondary">
                      <span>{count} confirmed</span><span>{amounts(revenue)}</span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-surface-secondary">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${count / confirmed * 100}%` }} />
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Recent bookings</h2>
              <Link to="/host/bookings" className="text-sm font-semibold text-primary">View all →</Link>
            </div>
            <div className="divide-y divide-border">
              {history.slice(0, 5).map((booking) => (
                <Link key={booking.id} to={`/host/bookings/${booking.id}`}
                  className="grid items-center gap-3 py-4 text-sm hover:text-primary md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
                  <div className="flex min-w-0 items-center gap-3">
                    {booking.property.coverImageUrl && <img src={booking.property.coverImageUrl} alt="" className="size-12 rounded-xl object-cover" />}
                    <div className="min-w-0">
                      <p className="truncate font-bold">{booking.property.title}</p>
                      <p className="mt-1 text-xs text-text-secondary">{booking.bookingReference} · {formatDay(booking.checkIn)} – {formatDay(booking.checkOut)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 md:contents">
                    <Badge variant={booking.status === "CONFIRMED" ? "success" : booking.status === "PENDING_PAYMENT" ? "warning" : "neutral"}>
                      {statuses[booking.status].label}
                    </Badge>
                    <span className="font-semibold md:min-w-28 md:text-right">{money(booking.totalAmountMinor, booking.currency)}</span>
                  </div>
                  <ChevronRight size={17} className="hidden md:block" />
                </Link>
              ))}
            </div>
          </Card>
        </>
      ))}
      <ApplicationStatusCard isHost />
    </div>
  );
}
