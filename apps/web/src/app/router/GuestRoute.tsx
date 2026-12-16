
import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../store/hooks";

export default function GuestRoute() {
  const { accessToken, user, isInitialized } = useAppSelector(
    (state) => state.auth
  );

  // Wait until session restoration has finished.
  if (!isInitialized) {
    return <div>Checking authentication...</div>;
  }

  // An authenticated user should not access guest-only pages.
  if (accessToken && user) {
    const destination = user.roles.includes("admin") ? "/admin/dashboard" : "/";
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
