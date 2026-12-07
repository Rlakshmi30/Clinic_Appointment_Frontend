import api from './axios';
import type {
    LoginCredentials ,
    LoginResponse,
    MeResponse,
} from '../types/auth'
export const authApi = {
    async login(credentials: LoginCredentials) {
        const response = await api.post<LoginResponse>(
            '/auth/login',
            credentials
        )
        return response.data
    },
    async getMe(accessToken: string) {
        const response = await api.get<MeResponse>('/auth/me', {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        })
        return response.data
    },
}