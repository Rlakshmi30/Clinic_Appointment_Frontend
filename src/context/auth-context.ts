import { createContext } from "react";
import type { User, LoginCredentials } from "../types/auth";

export interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => Promise<void>;
  changePassword: (current: string, replacement: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
