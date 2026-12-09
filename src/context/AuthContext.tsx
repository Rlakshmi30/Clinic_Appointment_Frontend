import { useEffect, useState } from "react";

import type { ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";

import type { User, LoginCredentials } from "../types/auth";
import { AuthContext } from "./auth-context";

import { authApi } from "../api/auth.api";

import {
  setAccessToken as setApiToken,
  setSessionListener,
  refreshSession,
  invalidateSession,
  waitForRefresh,
} from "../api/axios";

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();

  const [user, setUser] =
    useState<User | null>(null);

  const [accessToken, setAccessToken] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    setSessionListener(session => {
      if (!active) return;

      if (session) {
        setUser(session.user);
        setAccessToken(session.accessToken);
      } else {
        setUser(null);
        setAccessToken(null);
        queryClient.clear();
      }
    });

    refreshSession()
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      setSessionListener(null);
    };
  }, [queryClient]);

  async function login(
    credentials: LoginCredentials
  ) {
    invalidateSession();

    await waitForRefresh();
    await queryClient.cancelQueries();

    queryClient.clear();

    const response =
      await authApi.login(credentials);

    const { user, accessToken } = response.data;

    setApiToken(accessToken);
    setAccessToken(accessToken);
    setUser(user);

    return user;
  }

  async function changePassword(current: string, replacement: string) {
    if (!accessToken) throw new Error("Sign in to update your password.");
    await waitForRefresh();
    const response = await authApi.changePassword(current, replacement, accessToken);
    invalidateSession();
    setApiToken(response.data.accessToken);
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
  }

  async function logout() {
    setLoading(true);

    invalidateSession();

    setUser(null);
    setAccessToken(null);

    try {
      await queryClient.cancelQueries();
      queryClient.clear();

      await waitForRefresh();
      await authApi.logout();
    } catch {
      window.alert(
        "Server logout could not be confirmed. Please retry when the server is available."
      );
    } finally {
      queryClient.clear();
      setLoading(false);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        login,
        logout,
        changePassword,
      }}
    >
      {loading ? (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <div className="text-lg font-semibold text-[#3c1053]">
            Loading ClinicCare...
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
