import { Navigate, Outlet } from "react-router";

import authStore from "@/features/auth/store/auth";

function AuthLayout() {
  const { isInitializing, isAuthenticated } = authStore();

  if (isInitializing) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/tasks" replace />;
  }

  return (
    <Outlet />
  );
}

export default AuthLayout