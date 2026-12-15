import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../store/hooks";

interface RoleBasedRouteProps {
  allowedRoles: string[];
}

export default function RoleBasedRoute({
  allowedRoles,
}: RoleBasedRouteProps) {
  const user = useAppSelector((state) => state.auth.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const hasRequiredRole = user.roles.some((role) =>
    allowedRoles.includes(role)
  );

  if (!hasRequiredRole) {
    if (user.roles.includes("admin")) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user.roles.includes("guest") || user.roles.includes("host")) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/account/profile" replace />;
  }

  return <Outlet />;
}