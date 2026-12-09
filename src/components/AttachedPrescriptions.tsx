import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Download } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { prescriptionApi } from "../api/prescription.api";
import type { Prescription } from "../api/prescription.api";

interface Props {
    appointmentId: string;
    initiallyExpanded?: boolean;
}

export default function AttachedPrescriptions({
    appointmentId,
    initiallyExpanded = false
}: Props) {
    const { user, accessToken } = useAuth();

    const [expanded, setExpanded] = useState(initiallyExpanded);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const query = useQuery({
        queryKey: [
            "attached-prescriptions",
            user?.id,
            appointmentId
        ],
        queryFn: () =>
            prescriptionApi.getByAppointment(
                appointmentId,
                accessToken!
            ),
        enabled: expanded && Boolean(accessToken)
    });

    async function download(item: Prescription) {
        if (!accessToken) return;

        setBusy(true);
        setError("");

        try {
            await prescriptionApi.download(
                item.id,
                item.original_filename,
                accessToken
            );
        } catch {
            setError("Unable to download prescription.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="mt-4 rounded-xl border border-purple-200 bg-purple-50 p-4">

            <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(value => !value)}
                className="flex min-h-12 w-full items-center gap-2 font-semibold text-[#3c1053]"
            >
                <FileText size={20} />

                {expanded
                    ? "Hide Prescriptions"
                    : "View Attached Prescriptions"}
            </button>

            {expanded && (
                <div className="mt-3 space-y-3">

                    {query.isLoading && (
                        <p>Loading prescriptions...</p>
                    )}

                    {query.isError && (
                        <button
                            type="button"
                            onClick={() => query.refetch()}
                            className="text-red-600"
                        >
                            Unable to load prescriptions. Retry
                        </button>
                    )}

                    {query.isSuccess &&
                        query.data.length === 0 && (
                            <p className="text-sm text-gray-500">
                                No prescriptions attached.
                            </p>
                        )}

                    {error && (
                        <p role="alert" className="text-red-600">
                            {error}
                        </p>
                    )}

                    {query.data?.map(item => (
                        <div
                            key={item.id}
                            className="rounded-xl bg-white p-4"
                        >
                            <p className="font-semibold text-[#3c1053]">
                                {item.title || item.original_filename}
                            </p>

                            <p className="break-all text-sm text-gray-500">
                                {item.original_filename}
                            </p>

                            {item.prescription_date && (
                                <p className="mt-1 text-sm">
                                    Date: {item.prescription_date.slice(0, 10)}
                                </p>
                            )}

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => download(item)}
                                className="mt-3 flex min-h-12 items-center gap-2 rounded-lg bg-[#3c1053] px-4 text-white disabled:opacity-50"
                            >
                                <Download size={16} />
                                Download Original
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}