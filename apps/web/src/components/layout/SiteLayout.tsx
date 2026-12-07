import { Outlet, ScrollRestoration } from "react-router-dom";
import SiteNavbar from "../../features/home/components/SiteNavbar";

export default function SiteLayout() {
  return (
    <div className="min-h-screen bg-background">
      <SiteNavbar />
      <Outlet />
      <ScrollRestoration />
    </div>
  );
}
