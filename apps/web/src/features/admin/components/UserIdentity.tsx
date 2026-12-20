import { accountStatuses, type AdminUser } from "../../../services/api/adminUserApi";
import Badge from "../../../components/ui/Badge";

export function UserIdentity({ user }: { user: AdminUser }) {
  const initials = user.fullName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold uppercase text-primary" aria-hidden>
        {user.profileImageUrl ? <img className="size-full object-cover" src={user.profileImageUrl} alt="" /> : initials}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-text">{user.fullName}</p>
        <p className="truncate text-sm text-text-secondary">{user.email}</p>
      </div>
    </div>
  );
}

export function Roles({ user }: { user: AdminUser }) {
  return <div className="flex flex-wrap gap-2">{user.roles.length ? user.roles.map((role) => (
    <Badge key={role} className="capitalize" variant={role === "admin" ? "info" : "neutral"}>{role}</Badge>
  )) : "No roles"}</div>;
}

export function AccountStatus({ user }: { user: AdminUser }) {
  const status = accountStatuses[user.status];
  return <Badge variant={status.variant}>{status.label}</Badge>;
}
