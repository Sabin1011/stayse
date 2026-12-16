import { useRef, Suspense} from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import PageLoader from "../feedback/PageLoader";
import ErrorBoundary from "../feedback/ErrorBoundary";

import DashboardSidebar, { type DashboardSidebarProps } from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";
import { useAppSelector } from "../../app/store/hooks";
import { useLogout } from "../../features/auth/hooks/useLogout";

export default function WorkspaceLayout(props: Omit<DashboardSidebarProps, "onNavigate">) {
  const { title, navigation } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const user = useAppSelector((state) => state.auth.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const section = navigation.find(({ path }) => pathname.startsWith(path))?.label ?? title;

  const handleLogout = async () => {
    await logout().catch(() => undefined);
    navigate("/login", { replace: true });
  };

  return (
    <div className="mx-auto grid min-h-screen bg-background lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col self-start overflow-y-auto border-r border-border bg-surface px-2 py-2 lg:flex">
        <DashboardSidebar {...props} />
      </aside>

      <dialog
        ref={dialog}
        aria-label={`${title} navigation menu`}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-surface p-0 text-text backdrop:bg-slate-950/50"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="relative flex min-h-full flex-col px-2 py-2">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => dialog.current?.close()}
            className="absolute right-4 top-5 rounded-lg p-2 text-text-secondary hover:bg-surface-secondary"
          >
            <X size={19} />
          </button>
          <DashboardSidebar {...props} onNavigate={() => dialog.current?.close()} />
        </div>
      </dialog>

      <div className="min-w-0">
        <DashboardHeader
          title={title}
          section={section}
          modeLink={props.footerLink}
          userName={user?.fullName}
          onMenuClick={() => dialog.current?.showModal()}
          onLogout={() => void handleLogout()}
        />

        <main className="mx-auto w-full max-w-[94rem] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        <ScrollRestoration />
      </div>
    </div>
  );
}
