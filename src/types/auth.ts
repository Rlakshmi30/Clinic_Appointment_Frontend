export type Role = 'admin' | 'doctor'| 'patient'
export interface User {
    id: string
    name?: string
    email: string
    mustChangePassword?: boolean
    role: Role 
}
export interface LoginCredentials {
    email: string
    password: string
}
export interface LoginResponse {
    success: boolean
    message: string
    data: {
        user: User
        accessToken: string
    }
}
export interface MeResponse {
    success: boolean
    data: {
        user: User
    }
}