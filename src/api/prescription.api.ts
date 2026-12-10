import api from "./axios";

export type PrescriptionStatus =
    | "PENDING"
    | "PROCESSING"
    | "DONE"
    | "FAILED";

export interface Medicine {
    name: string | null;
    dosage: string | null;
    frequency: string | null;
    duration: string | null;
}

export interface PrescriptionSummary {
    medicines: Medicine[];
    diagnosis: string | null;
    doctorName: string | null;
    date: string | null;
    advice: string | null;
    confidence: number | null;
}

export interface Prescription {
    id: string;
    title: string | null;
    prescription_date: string | null;
    original_filename: string;
    mime_type: string;
    file_size: number;
    status: PrescriptionStatus;
    ai_summary: PrescriptionSummary | null;
    created_at: string;
}

export interface UploadPrescriptionInput {
    file: File;
    title?: string;
    prescriptionDate?: string;
}

const headers = (token: string) => ({
    Authorization: `Bearer ${token}`
});

export const prescriptionApi = {

    async getAll(token: string): Promise<Prescription[]> {
        const response = await api.get("/prescriptions", {
            headers: headers(token)
        });

        return response.data.data;
    },

    async getById(
        id: string,
        token: string
    ): Promise<Prescription> {
        const response = await api.get(
            `/prescriptions/${id}`,
            { headers: headers(token) }
        );

        return response.data.data;
    },

    async getByAppointment(
    appointmentId: string,
    token: string
): Promise<Prescription[]> {
    const response = await api.get(
        `/prescriptions/appointment/${appointmentId}`,
        { headers: headers(token) }
    );

    return response.data.data;
},

    async upload(
        input: UploadPrescriptionInput,
        token: string
    ): Promise<Prescription> {
        const formData = new FormData();

        formData.append("file", input.file);

        if (input.title?.trim()) {
            formData.append("title", input.title.trim());
        }

        if (input.prescriptionDate) {
            formData.append(
                "prescriptionDate",
                input.prescriptionDate
            );
        }

        const response = await api.post(
            "/prescriptions",
            formData,
            {
                headers: {
                    ...headers(token),
                    "Content-Type": undefined
                }
            }
        );

        return response.data.data;
    },

    async download(
        id: string,
        filename: string,
        token: string
    ): Promise<void> {
        const response = await api.get(
            `/prescriptions/${id}/download`,
            {
                responseType: "blob",
                headers: headers(token)
            }
        );

        const url = URL.createObjectURL(response.data);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
    },


    async retry(id: string, token: string): Promise<void> {
        await api.post(
            `/prescriptions/${id}/retry`,
            {},
            { headers: headers(token) }
        );
    },

    async remove(
        id: string,
        token: string
    ): Promise<void> {
        await api.delete(
            `/prescriptions/${id}`,
            { headers: headers(token) }
        );
    },

    async attach(
        appointmentId: string,
        prescriptionId: string,
        token: string
    ): Promise<void> {
        await api.post(
            `/prescriptions/attach/${appointmentId}`,
            { prescriptionId },
            { headers: headers(token) }
        );
    }
};
