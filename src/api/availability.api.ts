
import axios from "axios";

const BASE = "/api/v1/doctors";

export interface AvailableSlots {
    date: string;
    times: string[];
}

export interface WorkingHour {
    weekday: number;
    startTime: string;
    endTime: string;
}

const headers = (token: string) => ({
    Authorization: `Bearer ${token}`
});

export const getAvailableSlots = async (
    doctorId: string,
    token: string
): Promise<AvailableSlots[]> => {

    const response = await axios.get(
        `${BASE}/${doctorId}/slots`,
        { headers: headers(token) }
    );

    return response.data.data;
};

export const updateWorkingHours = async (
    doctorId: string,
    hours: WorkingHour[],
    token: string
) => {

    const response = await axios.put(
        `${BASE}/${doctorId}/working-hours`,
        { hours },
        { headers: headers(token) }
    );

    return response.data;
};

export const createLeave = async (
    doctorId: string,
    data: {
        startDate: string;
        endDate: string;
        reason?: string;
    },
    token: string
) => {

    const response = await axios.post(
        `${BASE}/${doctorId}/leaves`,
        data,
        { headers: headers(token) }
    );

    return response.data;
};

export const getLeaves = async (
    doctorId: string,
    token: string
) => {

    const response = await axios.get(
        `${BASE}/${doctorId}/leaves`,
        { headers: headers(token) }
    );

    return response.data.data;
};

export const removeLeave = async (doctorId: string, leaveId: string, token: string) => {
    const response = await axios.delete(
        BASE + "/" + doctorId + "/leaves/" + leaveId,
        { headers: headers(token) }
    );
    return response.data;
};
