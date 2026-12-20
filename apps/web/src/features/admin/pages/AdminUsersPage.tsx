import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { accountStatuses, getUsers, type UserPage } from "../../../services/api/adminUserApi";
import { useListPagination } from "../../../hooks/useListPagination";
import ListPagination from "../../../components/pagination/ListPagination";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/ui/PageHeader";
import { AccountStatus, Roles, UserIdentity } from "../components/UserIdentity";

const field = "rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text focus:border-primary";
const grid = "grid gap-3 lg:grid-cols-[minmax(0,2fr)_1.2fr_1fr_1fr_20px] lg:items-center";

export default function AdminUsersPage() {
  const paging = useListPagination();
  const { params, page, limit, update } = paging;
  const { search } = useLocation();
  const q = params.get("q") ?? "";
  const role = params.get("role") ?? "";
  const status = params.get("status") ?? "";
  const [attempt, retry] = useState(0);
  const key = JSON.stringify([q, role, status, page, limit, attempt]);
  const [result, setResult] = useState<{ key: string; data?: UserPage }>();
  const current = result?.key === key ? result : undefined;
  const data = current?.data;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ q, page: String(page), limit: String(limit) });
    if (role) query.set("role", role);
    if (status) query.set("status", status);
    void getUsers(query, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      if (page > Math.max(1, data.totalPages)) {
        update({ page: null }, { replace: true });
      } else setResult({ key, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key });
    });
    return () => controller.abort();
  }, [key, page, limit, role, status, q, update]);

  return (
    <div className="space-y-5">
      <PageHeader title="Users" description="Find accounts, manage access and review host activity." />
      <form className="flex flex-wrap gap-3" onSubmit={(event) => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
        update({ q: value || null, page: null });
      }}>
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-3 text-text-secondary" size={17} />
          <input key={q} defaultValue={q} name="q" aria-label="Search users" maxLength={200}
            placeholder="Name, email or user ID" className={field + " w-full pl-10"} />
        </div>
        <Button type="submit" size="sm">Search</Button>
        <select className={field} aria-label="Role" value={role}
          onChange={(e) => update({ role: e.target.value || null, page: null })}>
          <option value="">All roles</option>
          <option value="guest">Guest</option><option value="host">Host</option><option value="admin">Admin</option>
        </select>
        <select className={field} aria-label="Status" value={status}
          onChange={(e) => update({ status: e.target.value || null, page: null })}>
          <option value="">All statuses</option>
          {Object.entries(accountStatuses).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
        </select>
        {(q || role || status) && <Button size="sm" variant="outline"
          onClick={() => update({ role: null, status: null, q: null, page: null })}>Clear</Button>}
      </form>
      <Card className="overflow-hidden !p-0">
        {!current ? <p role="status" className="p-6">Loading users…</p> : !data ? (
          <div role="alert" className="space-y-3 p-6"><p>Unable to load users.</p>
            <Button variant="outline" onClick={() => retry(attempt + 1)}>Try again</Button></div>
        ) : !data.users.length ? <p className="p-6 text-text-secondary">No users match these filters.</p> : (
          <>
            <div className={grid + " hidden bg-surface-secondary px-5 py-3 text-xs font-semibold text-text-secondary lg:grid"}>
              <span>Account ({data.total})</span><span>Roles</span><span>Status</span><span>Created</span>
            </div>
            {data.users.map((user) => (
              <Link key={user.id} to={`/admin/users/${user.id}`} state={{ directory: search }}
                className={grid + " relative border-t border-border px-5 py-4 text-sm hover:bg-surface-secondary"}>
                <div className="min-w-0 pr-5"><UserIdentity user={user} /></div>
                <Roles user={user} />
                <div><AccountStatus user={user} /></div>
                <span className="text-text-secondary"><span className="lg:hidden">Created </span>
                  {new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                <ChevronRight size={18} className="absolute right-4 top-7 text-text-secondary lg:static" />
              </Link>
            ))}
          </>
        )}
      </Card>
      {data && data.total > 0 && <ListPagination {...data} pageSizes={paging.pageSizes}
        onPageChange={paging.setPage} onLimitChange={paging.setLimit} />}
    </div>
  );
}
