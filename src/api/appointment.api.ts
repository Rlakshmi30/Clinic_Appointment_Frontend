
import api from "./axios";
import type {
  CreateAppointmentInput,
  AppointmentResponse
} from "../types/appointment";

export type AppointmentStatus =
  | "BOOKED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface Appointment {
    outside_working_hours?: boolean;
  id: string;
  doctor_id: string;
  patients_id: string;
  doctor_name?: string;
  patient_name?: string;
  specialization?: string;
  appointments_date: string;
  appointments_time: string;
  reason: string;
  status: AppointmentStatus;
}

const headers = (token: string) => ({
  Authorization: `Bearer ${token}`
});

export const appointmentApi = {
  async createAppointment(
    data: CreateAppointmentInput,
    token: string
  ): Promise<AppointmentResponse> {
    const response = await api.post(
      "/appointments",
      data,
      { headers: headers(token) }
    );

    return response.data;
  },

  async getAppointments(
    token: string,
    page = 1
  ): Promise<Appointment[]> {
    const response = await api.get(
      "/appointments",
      {
        headers: headers(token),
        params: { page, limit: 50 }
      }
    );

    return response.data.data;
  },

  async getAppointment(id: string, token: string): Promise<Appointment> {
    const response = await api.get<{ data: Appointment }>("/appointments/" + id, { headers: headers(token) });
    return response.data.data;
  },

  async reschedule(id: string, slot: { date: string; time: string; currentDate: string; currentTime: string }, token: string) {
    const response = await api.patch<AppointmentResponse>("/appointments/" + id + "/reschedule", slot, { headers: headers(token) });
    return response.data;
  },

  async updateStatus(
    id: string,
    status: AppointmentStatus,
    token: string,
    reason?: string
  ) {
    const response = await api.patch(
      `/appointments/${id}/status`,
      { status, reason },
      { headers: headers(token) }
    );

    return response.data;
  }
};
