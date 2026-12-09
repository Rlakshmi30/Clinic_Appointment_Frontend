import api from "./axios";

import type {
  LoginCredentials,
  LoginResponse,
  MeResponse,
} from "../types/auth";

export const authApi = {
  async login(credentials: LoginCredentials) {
    const response = await api.post<LoginResponse>(
      "/auth/login",
      credentials
    );

    return response.data;
  },

  async changePassword(currentPassword: string, newPassword: string, accessToken: string) {
    const response = await api.patch<LoginResponse>("/auth/password", { currentPassword, newPassword }, {
      headers: { Authorization: "Bearer " + accessToken },
    });
    return response.data;
  },

  async getMe(accessToken: string) {
    const response = await api.get<MeResponse>(
      "/auth/me",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return response.data;
  },

  async refresh() {
    const response = await api.post<LoginResponse>(
      "/auth/refresh"
    );

    return response.data;
  },

  async logout() {
    const response = await api.post("/auth/logout");

    return response.data;
  },
};