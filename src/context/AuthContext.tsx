import { createContext, useState } from "react";
import type { ReactNode } from "react";
import type { User, LoginCredentials} from '../types/auth'
import { authApi } from '../api/auth.api'

interface AuthContextType {
    user: User | null
    accessToken: string | null
    login: (Credential: LoginCredentials) => Promise<User>
    logout: () => void
}
export const AuthContext = createContext<AuthContextType | undefined>(undefined)
export function AuthProvider({
    children,
} : {
    children: ReactNode
}) {
    const [user, setUser] = useState<User | null>(null)
    const [accessToken, setAccessToken] = 
    useState<string | null>(null)
    async function login(credentials: LoginCredentials){
        const response = await authApi.login(credentials)
        const token = response.data.accessToken
        const profile = await authApi.getMe(token)
        setAccessToken(token)
        setUser(profile.data.user)
        return profile.data.user
    }
    function logout() {
        setUser(null)
        setAccessToken(null)
    }
    return (
        <AuthContext.Provider
        value={{
            user,
            accessToken,
            login,
            logout,
        }}
        >
            {children}
            </AuthContext.Provider>
    )
}