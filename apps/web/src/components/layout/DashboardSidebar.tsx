import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface DashboardSidebarProps {
  title: string;
  homePath: string;
  navigation: DashboardNavItem[];
  primaryAction?: { label: string; path: string; icon: ReactNode };
  footerLink?: { label: string; path: string };
  onNavigate?: () => void;
}

export default function DashboardSidebar({
  title, homePath, navigation, primaryAction, footerLink, onNavigate,
}: DashboardSidebarProps) {
  return (
    <>
      <Link to={homePath} onClick={onNavigate} className="flex items-center gap-3 px-3 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-extrabold text-on-primary">s.</span>
        <span className="leading-tight">
          <span className="block text-lg font-extrabold tracking-tight text-text">Stayse</span>
          <span className="text-xs font-medium text-text-secondary">{title}</span>
        </span>
      </Link>

      {primaryAction && (
        <Link
          to={primaryAction.path}
          onClick={onNavigate}
          className="mx-3 mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          {primaryAction.icon} {primaryAction.label}
        </Link>
      )}

      <nav aria-label={`${title} navigation`} className="mt-5 space-y-1 px-3">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive
                ? "bg-primary/10 text-primary"
                : "text-text-secondary hover:bg-surface-secondary hover:text-text"}`
            }
          >
            <Icon size={19} /> {label}
          </NavLink>
        ))}
      </nav>

      {footerLink && (
        <div className="mt-auto px-3 pb-4 pt-7">
          <Link
            to={footerLink.path}
            onClick={onNavigate}
            className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm font-semibold text-text-secondary hover:bg-surface-secondary hover:text-text"
          >
            {footerLink.label} <ArrowUpRight size={17} />
          </Link>
        </div>
      )}
    </>
  );
}
