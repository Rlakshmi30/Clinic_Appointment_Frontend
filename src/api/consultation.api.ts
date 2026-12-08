
import api from "./axios";

export interface ConsultationInput {
  diagnosis: string;
  prescriptionText?: string;
  followUpAdvice?: string;
}

export interface ConsultationNote {
  id: string;
  diagnosis: string;
  prescription_text: string | null;
  follow_up_advice: string | null;
  created_at: string;
  updated_at: string;
}

export const consultationApi = {
  async save(
    appointmentId: string,
    data: ConsultationInput,
    token: string
  ) {
    const response = await api.put(
      `/consultations/${appointmentId}`,
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    return response.data;
  },

  async get(
    appointmentId: string,
    token: string
  ): Promise<ConsultationNote> {
    const response = await api.get(
      `/consultations/${appointmentId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    return response.data.data;
  }
};
