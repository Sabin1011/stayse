import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../../../components/ui/Card";
import type { HostBookingRecord, HostBookingStatus } from "../../../services/api/hostBookingApi";
import { money, monthlyActivity, statuses } from "./metrics";

export function ActivityChart({ bookings, today, currencies }: {
  bookings: HostBookingRecord[];
  today: string;
  currencies: string[];
}) {
  const [metric, setMetric] = useState("bookings");
  const months = useMemo(() => monthlyActivity(bookings, today), [bookings, today]);
  const volume = metric === "bookings";
  const values = months.map((month) => volume ? month.count : month.revenue.get(metric) ?? 0);
  const max = Math.max(1, ...values);
  const format = (value: number, compact = false) => volume ? value.toLocaleString("en-IN") : money(value, metric, compact);

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Monthly activity</h2>
        <select
          aria-label="Monthly activity metric"
          value={metric}
          onChange={(event) => setMetric(event.target.value)}
          className="max-w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold"
        >
          <option value="bookings">Bookings</option>
          {currencies.map((currency) => <option key={currency} value={currency}>Revenue · {currency}</option>)}
        </select>
      </div>
      <p className="mt-2 text-xs text-text-secondary">By booking date · Last six months including this month</p>
      <div className="relative mt-7">
        <div aria-hidden className="absolute inset-x-0 bottom-7 top-5 flex flex-col justify-between">
          {[0, 1, 2, 3].map((line) => <div key={line} className="border-t border-dashed border-border" />)}
        </div>
        <ol className="relative grid grid-cols-6 gap-1 sm:gap-3">
          {months.map(({ key, label }, i) => (
            <li key={key} title={`${key} · ${format(values[i])}`} className="min-w-0 text-center">
              <div className="flex h-44 flex-col items-center justify-end gap-1">
                <span className="max-w-full truncate text-[10px] font-bold tabular-nums sm:text-xs">{format(values[i], true)}</span>
                <div
                  className={`w-2/3 max-w-14 rounded-t-lg transition-all ${i === 5 ? "bg-primary" : "bg-primary/35"}`}
                  style={{ height: values[i] ? Math.max(3, 148 * values[i] / max) : 0 }}
                />
              </div>
              <p className="h-7 pt-2 text-xs font-medium text-text-secondary">{label}</p>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  );
}

export function StatusChart({ counts, total }: { counts: Map<HostBookingStatus, number>; total: number }) {
  let offset = 0;
  const segments = (Object.keys(statuses) as HostBookingStatus[]).map((status) => {
    const count = counts.get(status) ?? 0;
    const start = offset;
    offset += total ? count * 100 / total : 0;
    return { ...statuses[status], status, count, start, end: offset };
  });
  const gradient = segments.map(({ color, start, end }) => `${color} ${start}% ${end}%`).join(", ");
  const percent = total ? Math.round(100 * (counts.get("CONFIRMED") ?? 0) / total) : null;

  return (
    <Card className="flex min-w-0 flex-col">
      <h2 className="text-lg font-bold">Booking status</h2>
      <p className="mt-2 text-xs text-text-secondary">All time · Select a status to view bookings</p>
      <div className="mt-5 flex flex-1 flex-wrap items-center justify-center gap-6">
        <div
          className="grid size-36 place-items-center rounded-full"
          style={{ background: total ? `conic-gradient(${gradient})` : "var(--border)" }}
        >
          <div className="grid size-28 content-center rounded-full bg-surface text-center">
            <strong className="text-2xl">{percent === null ? "—" : `${percent}%`}</strong>
            <span className="text-xs text-text-secondary">Confirmed</span>
          </div>
        </div>
        <div className="min-w-40 flex-1 space-y-1">
          {segments.map(({ label, count, color, status }) => (
            <Link key={status} to={`/host/bookings?status=${status}`} className="flex items-center gap-2 rounded-lg p-2 text-xs hover:bg-surface-secondary">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
              <span className="flex-1 text-text-secondary">{label}</span>
              <strong>{count}</strong>
            </Link>
          ))}
        </div>
      </div>
    </Card>
  );
}
