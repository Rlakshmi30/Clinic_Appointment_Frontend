import api from './axios';
import type { DoctorResponse } from '../types/doctor';

export interface DoctorFilters {
    search?: string;
    specialization?: string;
    sort?: string;
    page?: number;
    limit?: number;
}

interface PaginatedDoctorResponse extends DoctorResponse {
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export const doctorApi = {

    async getSpecializations(accessToken: string) {
        const response = await api.get<{
            success: boolean;
            data: { id: string; name: string }[];
        }>('/doctors/specializations', {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        return response.data.data;
    },

    async getDoctors(accessToken: string) {
        const response = await api.get<DoctorResponse>(
            '/doctors',
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        return response.data.data;
    },

    async getFilteredDoctors(
        accessToken: string,
        filters: DoctorFilters
    ) {
        const response = await api.get<PaginatedDoctorResponse>(
            '/doctors',
            {
                params: filters,
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        return response.data;
    },
};
