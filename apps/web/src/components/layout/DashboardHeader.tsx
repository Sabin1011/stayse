import { Link } from "react-router-dom";
import { ArrowLeftRight, LogOut, Menu, Moon, Sun } from "lucide-react";
import { useTheme } from "../../app/providers/ThemeProvider";

interface DashboardHeaderProps {
  title: string;
  section: string;
  userName?: string;
  modeLink?: { label: string; path: string };
  onMenuClick: () => void;
  onLogout: () => void;
}

export default function DashboardHeader({
  title, section, userName, modeLink, onMenuClick, onLogout,
}: DashboardHeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-7 lg:px-9">
      <div className="flex min-w-0 items-center gap-3 text-sm font-semibold">
        <button
          type="button"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-text-secondary hover:bg-surface-secondary lg:hidden"
        >
          <Menu size={20} />
        </button>
        <span className="hidden text-text-secondary sm:inline">{title}</span>
        <span aria-hidden="true" className="hidden text-text-secondary sm:inline">/</span>
        <span className={modeLink ? "hidden truncate text-text min-[400px]:inline" : "truncate text-text"}>{section}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {modeLink && (
          <Link
            to={modeLink.path}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary transition hover:bg-primary/15 sm:text-sm"
          >
            <ArrowLeftRight size={15} aria-hidden="true" />
            {modeLink.label}
          </Link>
        )}
        <button
          type="button"
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          onClick={toggleTheme}
          className="rounded-lg p-2 text-text-secondary hover:bg-surface-secondary hover:text-text"
        >
          {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
        </button>
        <Link
          to="/account/profile"
          aria-label="My profile"
          title={userName ?? "My profile"}
          className="grid size-9 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary"
        >
          {(userName?.trim().charAt(0) || title.charAt(0)).toUpperCase()}
        </Link>
        <button
          type="button"
          aria-label="Log out"
          onClick={onLogout}
          className="rounded-lg p-2 text-text-secondary hover:bg-surface-secondary hover:text-error"
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
