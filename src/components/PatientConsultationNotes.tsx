import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import axios from "axios";
import { useAuth } from "../hooks/useAuth";
import { consultationApi } from "../api/consultation.api";

interface Props {
    appointmentId: string;
    initiallyExpanded?: boolean;
}

export default function PatientConsultationNotes({
    appointmentId,
    initiallyExpanded = false
}: Props) {
    const { user, accessToken } = useAuth();

    const [expanded, setExpanded] = useState(initiallyExpanded);

    const query = useQuery({
        queryKey: [
            "patient-consultation",
            user?.id,
            appointmentId
        ],

        queryFn: async () => {
            try {
                return await consultationApi.get(
                    appointmentId,
                    accessToken!
                );
            } catch (error) {
                if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 404
                ) {
                    return null;
                }

                throw error;
            }
        },

        enabled: expanded && Boolean(accessToken),
        retry: false
    });

    const note = query.data;

    return (
        <section className="clinic-detail-card clinic-patient-notes">

            <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(value => !value)}
                className="flex min-h-10 w-full items-center gap-2 font-bold text-[#3c1053]"
            >
                <FileText size={20} />

                {expanded
                    ? "Hide Consultation Notes"
                    : "View Consultation Notes"}
            </button>

            {expanded && (
                <div className="mt-3 space-y-4">

                    {query.isLoading && (
                        <p>Loading consultation notes...</p>
                    )}

                    {query.isError && (
                        <button
                            type="button"
                            onClick={() => query.refetch()}
                            className="text-red-600"
                        >
                            Unable to load notes. Retry
                        </button>
                    )}

                    {query.isSuccess && !note && (
                        <p className="text-sm text-gray-600">
                            Consultation notes are not available yet.
                        </p>
                    )}

                    {note && (
                        <>
                            <div className="clinic-patient-note-field">
                                <h3 className="font-semibold">
                                    Diagnosis
                                </h3>

                                <p className="mt-2 whitespace-pre-wrap">
                                    {note.diagnosis}
                                </p>
                            </div>

                            <div className="clinic-patient-note-field">
                                <h3 className="font-semibold">
                                    Prescription
                                </h3>

                                <p className="mt-2 whitespace-pre-wrap">
                                    {note.prescription_text || "Not provided"}
                                </p>
                            </div>

                            <div className="clinic-patient-note-field">
                                <h3 className="font-semibold">
                                    Follow-up Advice
                                </h3>

                                <p className="mt-2 whitespace-pre-wrap">
                                    {note.follow_up_advice || "Not provided"}
                                </p>
                            </div>

                            <p className="text-xs text-gray-500">
                                Updated:{" "}
                                {new Date(note.updated_at).toLocaleString(
                                    "en-IN",
                                    { timeZone: "Asia/Kolkata" }
                                )}
                            </p>

                            <p className="text-sm text-green-800">
                                These notes were provided by your doctor
                                and are read-only.
                            </p>
                        </>
                    )}
                </div>
            )}
        </section>
    );
}