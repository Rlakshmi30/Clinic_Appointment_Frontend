export interface CreateAppointmentInput {
    doctorId: string
    date: string
    time: string
    reason: string
}

export interface AppointmentResponse {
    success: boolean
    message: string
    data?: unknown
}