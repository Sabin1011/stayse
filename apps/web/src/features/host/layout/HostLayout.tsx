
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileCheck2,
  Building2,
} from "lucide-react";

import DashboardSidebar, {
  type DashboardNavItem,
} from "../../../components/layout/DashboardSidebar";

import DashboardHeader from "../../../components/layout/DashboardHeader";
import { useAppSelector } from "../../../app/store/hooks";
import { useLogout } from "../../auth/hooks/useLogout";

const navigationItems: DashboardNavItem[] = [
  {
    label: "Overview",
    path: "/host/dashboard",
    icon: <LayoutDashboard size={19} />,
  },
  {
    label: "My Properties",
    path: "/host/properties",
    icon: <Building2 size={19} />,
  },
  {
    label: "Host Application",
    path: "/host/application",
    icon: <FileCheck2 size={19} />,
  },
];

function getHostPageTitle(pathname: string): string {
  if (pathname === "/host/dashboard") return "Host Dashboard";
  if (pathname.startsWith("/host/properties")) return "My Properties";
  if (pathname.startsWith("/host/application")) return "Host Application";

  return "Host Workspace";
}

export default function HostLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const user = useAppSelector((state) => state.auth.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Local credentials are cleared by the logout hook.
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const handleSwitchToGuest = () => {
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardSidebar
        title="HOST MENU"
        subtitle="Host workspace"
        items={navigationItems}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="min-h-screen lg:pl-[304px]">
        <DashboardHeader
          title={getHostPageTitle(location.pathname)}
          userName={user?.fullName ?? "Host"}
          userEmail={user?.email}
          onMenuClick={() => setIsSidebarOpen(true)}
          onLogout={handleLogout}
          modeSwitchLabel="Switch to Guest"
          onModeSwitch={handleSwitchToGuest}
        />

        <main className="mx-auto w-full max-w-[1600px] px-3 pb-7 pt-5 sm:px-5 lg:px-7 lg:pt-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
