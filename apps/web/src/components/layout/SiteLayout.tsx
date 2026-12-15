import { Suspense } from "react";
import {
  Outlet,
  ScrollRestoration,
  useLocation,
} from "react-router-dom";

import SiteNavbar from "../../features/home/components/SiteNavbar";
import PageLoader from "../feedback/PageLoader";
import ErrorBoundary from "../feedback/ErrorBoundary";

export default function SiteLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <SiteNavbar />

      <ErrorBoundary key={pathname}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>

      <ScrollRestoration />
    </div>
  );
}