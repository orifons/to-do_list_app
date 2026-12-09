import { create } from "zustand";

import { initialState, type AuthState, type User } from "@/features/auth/type";

const authStore = create<AuthState>()((set) => ({
  ...initialState,
  setAccessToken: (accessToken) => set({ accessToken }),
  setSession: (user: User, accessToken: string) =>
    set({ user, accessToken, isAuthenticated: true }),
  startInitialization: () => set({ isInitializing: true }),
  finishInitialization: () => set({ isInitializing: false }),
  signIn: (user: User, accessToken: string) =>
    set({ user, accessToken, isAuthenticated: true, isInitializing: false }),
  signOut: () =>
    set({
      ...initialState,
      isInitializing: false,
    }),
}));

if (typeof window !== "undefined") {
  localStorage.removeItem("auth-store");
}

export default authStore;
