import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Building2, FileCheck2 } from "lucide-react";
import { isAxiosError } from "axios";
import { getHosting, getUser, setAccountStatus, type AdminUser, type Hosting } from "../../../services/api/adminUserApi";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/ui/PageHeader";
import ListPagination from "../../../components/pagination/ListPagination";
import { useListPagination } from "../../../hooks/useListPagination";
import { AccountStatus, Roles, UserIdentity } from "../components/UserIdentity";
import { applicationStatuses, propertyStatuses } from "../reviewStatuses";

function date(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function HostingRecords({ id }: { id: string }) {
  const paging = useListPagination();
  const { page, limit } = paging;
  const [attempt, retry] = useState(0);
  const key = [id, page, limit, attempt].join("/");
  const [result, setResult] = useState<{ key: string; data?: Hosting }>();
  useEffect(() => {
    const controller = new AbortController();
    void getHosting(id, page, limit, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key });
    });
    return () => controller.abort();
  }, [id, key, page, limit]);

  if (result?.key !== key) return <Card role="status">Loading host records…</Card>;
  if (!result.data) return <Card role="alert" className="space-y-3">
    <p>Unable to load host records.</p>
    <Button variant="outline" onClick={() => retry(attempt + 1)}>Try again</Button>
  </Card>;
  const data = result.data;
  const row = "flex flex-wrap items-center gap-3 border-t border-border py-4 text-sm hover:text-primary";
  return (
    <>
      <Card>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><FileCheck2 size={20} /> Host applications</h2>
        {!data.applications.length && <p className="text-sm text-text-secondary">No host applications found.</p>}
        {data.applications.map((application) => {
          const status = applicationStatuses[application.status];
          return (
            <Link className={row} key={application.id} to={`/admin/host-applications/${application.id}`}>
              <div className="min-w-40 flex-1">
                <p className="font-semibold capitalize">{application.verificationType.toLowerCase().replaceAll("_", " ")} application</p>
                <p className="mt-1 text-text-secondary">{application.submittedAt
                  ? "Submitted " + date(application.submittedAt) : "Created " + date(application.createdAt)}</p>
              </div>
              <Badge variant={status.variant}>{status.label}</Badge><ArrowUpRight size={16} />
            </Link>
          );
        })}
      </Card>
      <Card>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Building2 size={20} /> Properties ({data.total})</h2>
        {!data.total && <p className="text-sm text-text-secondary">This host has no properties yet.</p>}
        {data.properties.map((property) => {
          const status = propertyStatuses[property.status];
          return (
            <Link className={row} key={property.id} to={`/admin/properties/${property.id}`}>
              <div className="min-w-40 flex-1">
                <p className="break-words font-semibold">{property.title || "Untitled property"}</p>
                <p className="mt-1 text-text-secondary">{property.city && property.city + " · "}Created {date(property.createdAt)}</p>
              </div>
              <Badge variant={status.variant}>{status.label}</Badge><ArrowUpRight size={16} />
            </Link>
          );
        })}
        {data.total > 0 && <ListPagination {...data} pageSizes={paging.pageSizes}
          onPageChange={paging.setPage} onLimitChange={paging.setLimit} />}
      </Card>
    </>
  );
}

function AccountAccess({ user, refresh }: { user: AdminUser; refresh: () => void }) {
  const [state, setState] = useState<"idle" | "confirm" | "saving" | "error">("idle");
  if (user.roles.includes("admin") || !["active", "suspended"].includes(user.status)) return null;
  const suspend = user.status === "active";
  const action = suspend ? "Suspend account" : "Reactivate account";
  async function save() {
    setState("saving");
    try {
      await setAccountStatus(user.id, suspend ? "suspended" : "active");
      refresh();
    } catch {
      setState("error");
    }
  }
  if (state === "idle") return <Button variant="outline" onClick={() => setState("confirm")}>{action}</Button>;
  return (
    <div className="max-w-sm space-y-3 text-sm">
      {state === "error" ? <p role="alert">Unable to update access. Reload to check the current status.</p> :
        <p>{suspend ? "Block sign-in and revoke refresh sessions? Existing access tokens work until expiry."
          : "Allow this user to sign in again?"}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={state === "saving"} onClick={() => setState("idle")}>Cancel</Button>
        {state === "error" ? <Button size="sm" onClick={refresh}>Reload</Button> :
          <Button size="sm" isLoading={state === "saving"} onClick={save}>{action}</Button>}
      </div>
    </div>
  );
}

export default function AdminUserDetailsPage() {
  const { userId = "" } = useParams();
  const { state } = useLocation();
  const [attempt, retry] = useState(0);
  const key = userId + "/" + attempt;
  const [result, setResult] = useState<{ key: string; user?: AdminUser; missing?: boolean }>();
  const current = result?.key === key ? result : undefined;
  const user = current?.user;
  const refresh = () => retry(attempt + 1);
  useEffect(() => {
    const controller = new AbortController();
    void getUser(userId, controller.signal).then((user) => {
      if (!controller.signal.aborted) setResult({ key, user });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ key, missing: isAxiosError(error) && error.response?.status === 404 });
    });
    return () => controller.abort();
  }, [userId, key]);

  return (
    <div className="space-y-6 text-text">
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-primary" to={"/admin/users" + (state?.directory ?? "")}>
        <ArrowLeft size={16} /> Back to users
      </Link>
      <PageHeader title="User details" />
      {!current ? <Card role="status">Loading user…</Card> : !user ? (
        <Card role="alert" className="space-y-3"><p>{current.missing ? "User not found." : "Unable to load this account."}</p>
          {!current.missing && <Button variant="outline" onClick={refresh}>Try again</Button>}</Card>
      ) : (
        <>
          <Card className="space-y-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <UserIdentity user={user} />
              <AccountAccess user={user} refresh={refresh} />
            </div>
            <dl className="grid gap-5 border-t border-border pt-5 text-sm sm:grid-cols-2 xl:grid-cols-3">
              {[
                ["Roles", <Roles user={user} />], ["Account status", <AccountStatus user={user} />],
                ["Email verified", user.emailVerifiedAt ? date(user.emailVerifiedAt) : "Not verified"],
                ["Created", date(user.createdAt)], ["Last updated", date(user.updatedAt)], ["User ID", user.id],
                ["Email address", user.email],
              ].map(([label, value]) => (
                <div key={String(label)}><dt className="mb-2 text-text-secondary">{label}</dt>
                  <dd className="break-all font-medium">{value}</dd></div>
              ))}
            </dl>
          </Card>
          {user.roles.includes("host") && <HostingRecords id={user.id} />}
        </>
      )}
    </div>
  );
}
