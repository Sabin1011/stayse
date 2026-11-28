
import { NavLink } from "react-router-dom";
import { X, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

export interface DashboardNavItem {
  label: string;
  path: string;
  icon: ReactNode;
}

interface DashboardSidebarProps {
  title: string;
  subtitle: string;
  items: DashboardNavItem[];
  isOpen: boolean;
  onClose: () => void;
}

export default function DashboardSidebar({
  title,
  subtitle,
  items,
  isOpen,
  onClose,
}: DashboardSidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        aria-label={`${title} navigation`}
        className={`
          fixed left-3 top-3 bottom-3 z-50
          flex w-[min(272px,calc(100vw-24px))] flex-col
          overflow-hidden rounded-[28px]
          border border-slate-200/10
          bg-[#111B2D] text-white
          shadow-[0_20px_60px_-18px_rgba(15,23,42,0.45)]
          transition-transform duration-300 ease-in-out
          lg:left-4 lg:top-4 lg:bottom-4 lg:w-[272px]
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-[120%]"}
        `}
      >
        {/* Brand */}
        <div className="flex h-[88px] shrink-0 items-center justify-between border-b border-white/[0.07] px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500 text-xl font-black text-white shadow-lg shadow-blue-500/25">
              s.
            </div>

            <div>
              <h2 className="text-[23px] font-extrabold tracking-[-1.2px] text-white">
                stayse<span className="text-blue-400">.</span>
              </h2>
              <p className="mt-0.5 text-[11px] font-medium tracking-wide text-slate-400">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 pt-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            {title}
          </p>

          <nav className="space-y-2">
            {items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path === "/host/dashboard" ||
                  item.path === "/admin/dashboard"
                }
                onClick={onClose}
                className={({ isActive }) =>
                  `
                    group relative flex items-center gap-3.5
                    overflow-hidden rounded-2xl px-3.5 py-3.5
                    text-[13px] font-semibold
                    transition-all duration-200
                    ${
                      isActive
                        ? "bg-blue-500 text-white shadow-lg shadow-blue-950/30"
                        : "text-slate-400 hover:bg-white/[0.07] hover:text-white"
                    }
                  `
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`
                        flex h-9 w-9 shrink-0 items-center justify-center
                        rounded-xl transition-colors
                        ${
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-white/[0.05] text-slate-400 group-hover:text-white"
                        }
                      `}
                    >
                      {item.icon}
                    </span>

                    <span className="flex-1">{item.label}</span>

                    <ArrowUpRight
                      size={15}
                      className={`
                        shrink-0 transition-all
                        ${
                          isActive
                            ? "translate-x-0 opacity-70"
                            : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-50"
                        }
                      `}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Workspace card */}
        <div className="shrink-0 p-4">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.045] p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
              <span className="text-[11px] font-semibold text-slate-300">
                Workspace active
              </span>
            </div>

            <p className="text-xs leading-5 text-slate-400">
              Manage your Stayse workspace from one place.
            </p>
          </div>

          <p className="mt-4 text-center text-[10px] font-medium tracking-wide text-slate-600">
            STAYSE · ACCOMMODATION PLATFORM
          </p>
        </div>
      </aside>
    </>
  );
}
