import axios from "axios";
import type { AxiosResponse } from "axios";

import axiosInstance from "@/configs/axios";
import { API_URLS } from "@/configs/api-urls";
import authStore from "@/features/auth/store/auth";
import { setCsrfToken } from "@/features/auth/services/csrf-token";
import type {
  RegisterRequest,
  SignInRequest,
  SignInResponse,
  User,
} from "@/features/auth/type";

type CsrfTokenResponse = { csrfToken: string };
type RefreshResponse = { access: string };

let sessionRestorePromise: Promise<void> | null = null;

export const authService = {
  getCsrfToken: async () => {
    const { data } = await axiosInstance.get<CsrfTokenResponse>(
      API_URLS.auth.csrfToken,
    );
    setCsrfToken(data.csrfToken);
  },

  signIn: async (data: SignInRequest): Promise<AxiosResponse<SignInResponse>> => {
    await authService.getCsrfToken();
    const response = await axiosInstance.post<SignInResponse>(API_URLS.auth.signIn, data);
    return response;
  },

  signOut: async (): Promise<void> => {
    await authService.getCsrfToken();
    await axiosInstance.post(API_URLS.auth.signOut);
    authStore.getState().signOut();
  },

  restoreSession: async (): Promise<void> => {
    if (sessionRestorePromise) return sessionRestorePromise;

    const restore = async () => {
      await authService.getCsrfToken();

      let access: string;
      try {
        const { data } = await axiosInstance.post<RefreshResponse>(
          API_URLS.auth.restoreSession,
        );
        access = data.access;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          authStore.getState().signOut();
          return;
        }
        throw error;
      }

      authStore.getState().setAccessToken(access);
      const { data: users } = await axiosInstance.get<User[]>(
        API_URLS.auth.getCurrentUser,
      );
      const user = users[0];
      if (!user) {
        authStore.getState().signOut();
        return;
      }
      authStore.getState().setSession(user, access);
    };

    const pendingRestore = restore();
    sessionRestorePromise = pendingRestore.finally(() => {
      authStore.getState().finishInitialization();
      sessionRestorePromise = null;
    });
    return sessionRestorePromise;
  },

  register: async (data: RegisterRequest) => {
    const response = await axiosInstance.post(API_URLS.auth.register, data);
    return response;
  },

  getCurrentUser: async () => {
    const response = await axiosInstance.get(API_URLS.auth.getCurrentUser);
    return response;
  },
};