import { Navigate, Outlet } from "react-router";

import authStore from "@/features/auth/store/auth";

function AuthLayout() {
  const { isAuthenticated, isInitializing } = authStore();

  if (isInitializing) {
    return (
      <main className="grid min-h-svh place-items-center" role="status">
        Restoring your session...
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/tasks" replace />;
  }

  return (
    <Outlet />
  );
}

export default AuthLayout