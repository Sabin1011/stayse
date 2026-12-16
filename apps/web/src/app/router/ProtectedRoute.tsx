import LoginDialog from "../../features/auth/components/LoginDialog";
import { useNavigate, Outlet } from "react-router-dom";

import { useAppSelector } from "../store/hooks";

export default function ProtectedRoute() {
  const navigate = useNavigate();
  const { accessToken, user, isInitialized } = useAppSelector(
    (state) => state.auth
  );

  // Wait until authentication restoration finishes.
  if (!isInitialized) {
    return <div>Checking authentication...</div>;
  }

  if (!accessToken || !user) {
    return <LoginDialog onDismiss={() => navigate("/", { replace: true })} />;
  }

  // Allow authenticated users to access the requested page.
  return <Outlet />;
}