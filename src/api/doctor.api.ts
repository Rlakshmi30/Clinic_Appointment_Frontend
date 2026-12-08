import api from './axios';
import type { DoctorResponse } from '../types/doctor';

export const doctorApi = {
    async getDoctors(accessToken: string) {
        const response = await api.get<DoctorResponse>(
            '/doctors',
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        )
        return response.data.data
    },
}