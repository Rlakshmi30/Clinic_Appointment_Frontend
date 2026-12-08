export interface Doctor {
    id: string
    name: string
    email: string
    specialization: string
    license_number: string
    consultation_fee: string
    experience_years: number
    bio: string | null  
} 
export interface DoctorResponse {
    success: boolean
    message: string
    data: Doctor[]
}