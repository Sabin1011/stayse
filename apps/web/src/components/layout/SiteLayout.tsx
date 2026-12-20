import ChatWidget from "../../features/ai-assistant/ChatWidget";
import { FavoritesContext, useFavoritesList } from "../../features/favorites/useFavorites";
import LoginDialog from "../../features/auth/components/LoginDialog";
import { LoginPromptContext } from "../../features/auth/hooks/useLoginPrompt";
import { useAppSelector } from "../../app/store/hooks";
import { Suspense, useEffect, useState } from "react";
import {
  Navigate,
  Outlet,
  useBlocker,
  ScrollRestoration,
  useLocation,
} from "react-router-dom";

import SiteNavbar from "../../features/home/components/SiteNavbar";
import PageLoader from "../feedback/PageLoader";
import ErrorBoundary from "../feedback/ErrorBoundary";

export default function SiteLayout() {
  const { pathname } = useLocation();

  const { user, accessToken, isInitialized } = useAppSelector((state) => state.auth);
  const showFavorites = ["/", "/search", "/favorites"].includes(pathname);
  const favorites = useFavoritesList(showFavorites ? user?.id : undefined, pathname);
  const signedIn = Boolean(user && accessToken);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const blocker = useBlocker(({ nextLocation }) =>
    !signedIn && /^\/(account|favorites|checkout|trips|host-application)(\/|$)/.test(nextLocation.pathname)
  );

  function requestLogin(action = () => {}) {
    if (signedIn) action();
    else setPending(() => action);
  }

  useEffect(() => {
    if (!signedIn) return;
    if (blocker.state === "blocked") blocker.proceed();
  }, [signedIn, blocker]);

  if (!isInitialized) return <PageLoader />;
  if (user?.roles.includes("admin") && !user.roles.some((role) => role === "host" || role === "guest")
    && !pathname.startsWith("/account")) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <LoginPromptContext.Provider value={requestLogin}>
      <div className="min-h-screen bg-background">
        <SiteNavbar />
        {(["/", "/search"].includes(pathname) || pathname.startsWith("/stays/")) && (
          <ChatWidget key={signedIn ? user?.id : "anonymous"} />
        )}

        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageLoader />}>
            <FavoritesContext.Provider value={favorites}>
              <Outlet />
            </FavoritesContext.Provider>
          </Suspense>
        </ErrorBoundary>

        {!signedIn && (pending || blocker.state === "blocked") && (
          <LoginDialog
            onSuccess={() => {
              setPending(null);
              pending?.();
            }}
            onDismiss={() => {
              setPending(null);
              blocker.reset?.();
            }}
          />
        )}
        <ScrollRestoration />
      </div>
    </LoginPromptContext.Provider>
  );
}