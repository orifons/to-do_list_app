import { Navigate, Outlet } from "react-router";

import Navbar from "@/components/shared/navbar";
import authStore from "@/features/auth/store/auth";

function TaskLayout() {
  const { isAuthenticated, isInitializing } = authStore();

  if (isInitializing) {
    return (
      <main className="grid min-h-svh place-items-center" role="status">
        Restoring your session...
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace />;
  }

  return (
    <main className="min-h-svh bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 sm:py-12 lg:px-8">
        <Navbar />
        <Outlet />
      </div>
    </main>
  )
}

export default TaskLayout