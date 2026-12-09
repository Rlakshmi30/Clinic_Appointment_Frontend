import axios from "axios";
import type { LoginResponse } from "../types/auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

let currentToken: string | null = null;

let refreshPromise: Promise<LoginResponse> | null = null;

let sessionVersion = 0;

let sessionListener:
  | ((session: LoginResponse["data"] | null) => void)
  | null = null;

export function setAccessToken(token: string | null) {
  currentToken = token;
}

export function invalidateSession() {
  sessionVersion++;
  currentToken = null;
}

export function setSessionListener(
  listener: typeof sessionListener
) {
  sessionListener = listener;
}

export function refreshSession(): Promise<LoginResponse> {
  if (!refreshPromise) {
    const version = sessionVersion;

    refreshPromise = api
      .post<LoginResponse>("/auth/refresh")
      .then(response => {
        if (version !== sessionVersion) {
          throw new Error("Session changed");
        }

        currentToken = response.data.data.accessToken;

        sessionListener?.(response.data.data);

        return response.data;
      })
      .catch(error => {
        if (version === sessionVersion) {
          currentToken = null;
          sessionListener?.(null);
        }

        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function waitForRefresh() {
  if (refreshPromise) {
    await refreshPromise.catch(() => undefined);
  }
}

api.interceptors.request.use(config => {
  const isAuthRequest =
    /\/auth\/(login|register|refresh|logout)$/.test(
      config.url || ""
    );

  if (currentToken && !isAuthRequest) {
    config.headers.set(
      "Authorization",
      `Bearer ${currentToken}`
    );
  }

  return config;
});

api.interceptors.response.use(
  response => response,

  async error => {
    const original = error.config;

    if (!original) {
      return Promise.reject(error);
    }

    const excluded =
      /\/auth\/(login|register|refresh|logout)$/.test(
        original.url || ""
      );

    if (
      error.response?.status !== 401 ||
      original._retry ||
      excluded ||
      !currentToken
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      const sentToken =
        original.headers?.get?.("Authorization");

      if (
        sentToken &&
        sentToken !== `Bearer ${currentToken}`
      ) {
        original.headers.set(
          "Authorization",
          `Bearer ${currentToken}`
        );

        return api(original);
      }

      const response = await refreshSession();

      original.headers.set(
        "Authorization",
        `Bearer ${response.data.accessToken}`
      );

      return api(original);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export default api;