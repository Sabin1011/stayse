import { useMemo } from "react";
import { ArrowUpRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";
import { amounts, filterCustomers, dayKey, formatDay, summarize } from "../dashboard/metrics";
import { useHostOverview } from "../dashboard/useHostOverview";

export default function HostCustomersPage() {
  const { history, refresh } = useHostOverview(false);
  const pagination = useListPagination();
  const { limit, params, update } = pagination;
  const query = params.get("search") ?? "";
  const repeatOnly = params.get("repeat") === "1";
  const customers = useMemo(() => summarize(history ?? [], dayKey(new Date())).customers, [history]);
  const filtered = filterCustomers(customers, history ?? [], query, repeatOnly);
  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const page = Math.min(pagination.page, pages);
  const repeats = customers.filter(({ count }) => count > 1).length;

  return (
    <div className="space-y-6 text-text">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Customers</h1>
        <p className="mt-2 text-sm text-text-secondary">One customer per guest account with a confirmed booking. Select a customer to see their booking history.</p>
      </div>
      {history === undefined ? <p role="status">Loading customers…</p> : history === null ? (
        <Card><p role="alert" className="mb-3">Unable to load customers.</p><Button onClick={refresh}>Try again</Button></Card>
      ) : (
        <>
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 className="flex items-center gap-2 font-bold"><Users size={19} /> {customers.length} customers · {repeats} repeat</h2>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={repeatOnly} className="accent-primary"
                  onChange={() => update({ repeat: repeatOnly ? null : "1", page: null }, { preventScrollReset: true })} />
                Repeat customers only
              </label>
              <input
                type="search"
                aria-label="Guest ID or booking reference"
                placeholder="Guest ID or booking reference"
                value={query}
                onChange={(event) => {
                  update({ search: event.target.value || null, page: null }, { replace: true, preventScrollReset: true });
                }}
                className="w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm sm:w-64"
              />
            </div>
            {!filtered.length && <p className="py-8 text-center text-sm text-text-secondary">{customers.length ? "No customers match these filters." : "Customers will appear after your first confirmed booking."}</p>}
            {filtered.slice((page - 1) * limit, page * limit).map(({ latest, count, guests, revenue }) => (
              <Link
                key={latest.guestId}
                to={`/host/bookings?search=${encodeURIComponent(latest.guestId)}`}
                className="grid items-center gap-3 border-t border-border py-5 hover:text-primary md:grid-cols-[minmax(0,1.4fr)_1fr_1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold">Guest {latest.guestId}</p>
                  <p className="mt-1 text-xs text-text-secondary">{count} confirmed · {guests} guests in total</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-text-secondary">Latest booking · {formatDay(dayKey(new Date(latest.createdAt)))}</p>
                  <p className="truncate text-sm font-semibold">{latest.property.title}</p>
                </div>
                <div><p className="text-xs text-text-secondary">Paid revenue</p><p className="text-sm font-bold">{amounts(revenue)}</p></div>
                <ArrowUpRight size={18} className="hidden md:block" />
              </Link>
            ))}
          </Card>
          {filtered.length > 0 && (
            <ListPagination
              page={page} limit={limit} total={filtered.length} totalPages={pages}
              pageSizes={pagination.pageSizes} onPageChange={pagination.setPage} onLimitChange={pagination.setLimit}
            />
          )}
        </>
      )}
    </div>
  );
}
