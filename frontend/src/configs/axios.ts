import axios, { type InternalAxiosRequestConfig } from "axios";

import { API_URLS } from "@/configs/api-urls";
import { getCsrfToken } from "@/features/auth/services/csrf-token";
import authStore from "@/features/auth/store/auth";

type RefreshResponse = { access: string };
type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

function isAuthRequest(url?: string) {
  return [
    API_URLS.auth.csrfToken,
    API_URLS.auth.signIn,
    API_URLS.auth.restoreSession,
    API_URLS.auth.signOut,
    API_URLS.auth.register,
  ].includes(url ?? "");
}

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<string> | null = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axiosInstance
      .post<RefreshResponse>(API_URLS.auth.restoreSession)
      .then(({ data }) => {
        authStore.getState().setAccessToken(data.access);
        return data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

axiosInstance.interceptors.request.use(
  (config) => {
    if (!isAuthRequest(config.url)) {
      const accessToken = authStore.getState().accessToken;
      if (accessToken) {
        config.headers.set("Authorization", `Bearer ${accessToken}`);
      }
    }

    if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(config.method?.toUpperCase() ?? "")) {
      const csrfToken = getCsrfToken();
      if (csrfToken) {
        config.headers.set("X-CSRFToken", csrfToken);
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const request = error.config as RetryableRequestConfig | undefined;
    if (!request || isAuthRequest(request.url)) {
      return Promise.reject(error);
    }

    if (request._retry) {
      authStore.getState().signOut();
      window.location.replace("/sign-in");
      return Promise.reject(error);
    }

    if (!authStore.getState().accessToken) {
      return Promise.reject(error);
    }

    request._retry = true;
    let accessToken: string;
    try {
      accessToken = await refreshAccessToken();
    } catch (refreshError) {
      authStore.getState().signOut();
      window.location.replace("/sign-in");
      return Promise.reject(refreshError);
    }

    request.headers.set("Authorization", `Bearer ${accessToken}`);
    return axiosInstance.request(request);
  },
);

export default axiosInstance;
