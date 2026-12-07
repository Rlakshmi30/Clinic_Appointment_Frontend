import api from './axios'

export interface DashboardData {
    total_patients?: number
    total_doctors?: number
    total_appointments: number
    pending_appointments: number
    confirmed_appointments: number
    completed_appointments: number
    cancelled_appointments: number
    upcoming_appointments?: number
    today_appointments?: number
}

export const dashboardApi = {
    async getDashboard(accessToken: string) {
        const response = await api.get<{
            success: boolean
            data: DashboardData
        }>('/dashboard', {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        })

        return response.data.data
    },
}