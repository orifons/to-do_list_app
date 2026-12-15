import { createBrowserRouter, Navigate, RouterProvider } from "react-router";

import { AuthLayout, LoginPage, SignupPage } from "@/features/auth/pages";
import { TaskLayout, TaskListPage } from "@/features/task/pages";

const router = createBrowserRouter([
  {
    Component: AuthLayout, children: [
      { Component: LoginPage, path: "/sign-in" },
      { Component: SignupPage, path: "/sign-up" }
    ]
  },
  {
    Component: TaskLayout, children: [
      { Component: TaskListPage, path: "/tasks" },
    ]
  },
  { path: "*", element: <Navigate to="/tasks" replace /> },
]);

export default function RouterApp() {
  return (
    <RouterProvider router={router} useTransitions={true} />
  );
}
