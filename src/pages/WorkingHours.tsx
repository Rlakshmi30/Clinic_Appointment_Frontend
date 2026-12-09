import ClinicConfirm from "../components/ClinicConfirm";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import api from "../api/axios";
import { useAuth } from "../hooks/useAuth";

import {
    updateWorkingHours,
    createLeave,
    getLeaves,
    removeLeave
} from "../api/availability.api";

import type { WorkingHour } from "../api/availability.api";

interface Doctor {
    id: string;
    name: string;
    email: string;
}

interface Leave {
    id: string;
    start_date: string;
    end_date: string;
    reason: string | null;
}

interface DoctorDetails {
    workingHours: {
        weekday: number;
        start_time: string;
        end_time: string;
    }[];
}

const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

export default function WorkingHours() {
    const { user, accessToken } = useAuth();
    const client = useQueryClient();

    const [availabilityTab, setAvailabilityTab] = useState<"hours" | "leaves">("hours");
    const [removeTarget, setRemoveTarget] = useState<Leave | null>(null);
    const [draft, setDraft] = useState<WorkingHour[] | null>(null);

    const [leave, setLeave] = useState({
        startDate: "",
        endDate: "",
        reason: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const headers = {
        Authorization: `Bearer ${accessToken}`
    };

    const doctorQuery = useQuery({
        queryKey: ["own-doctor-profile", user?.id],
        queryFn: async () => {
            const response = await api.get<{ data: Doctor[] }>(
                "/doctors",
                {
                    headers,
                    params: {
                        search: user?.name || "",
                        limit: 50
                    }
                }
            );

            const doctor = response.data.data.find(
                item => item.email.toLowerCase() ===
                    user?.email.toLowerCase()
            );

            if (!doctor) {
                throw new Error("Doctor profile not found");
            }

            return doctor;
        },
        enabled: Boolean(accessToken && user)
    });

    const doctorId = doctorQuery.data?.id || "";

    const scheduleQuery = useQuery({
        queryKey: ["working-hours", doctorId],
        queryFn: async () => {
            const response = await api.get<{
                data: DoctorDetails;
            }>(`/doctors/${doctorId}`, { headers });

            return response.data.data.workingHours.map(hour => ({
                weekday: hour.weekday,
                startTime: hour.start_time.slice(0, 5),
                endTime: hour.end_time.slice(0, 5)
            }));
        },
        enabled: Boolean(doctorId && accessToken)
    });

    const hours = draft ?? scheduleQuery.data ?? [];
    function getRangeError(index: number): string {
        const hour = hours[index];

        if (!hour) return "";

        if (!hour.startTime || !hour.endTime) {
            return "Please select both start and end time.";
        }

        if (hour.startTime >= hour.endTime) {
            return "End time must be after start time.";
        }

        const overlapping = hours.some((other, i) =>
            i !== index &&
            other.weekday === hour.weekday &&
            Boolean(other.startTime && other.endTime) &&
            other.startTime < hour.endTime &&
            other.endTime > hour.startTime
        );

        if (overlapping) {
            return "Duplicate or overlapping time range.";
        }

        return "";
    }

    const hasInvalidHours = hours.some(
        (_, index) => Boolean(getRangeError(index))
    );

    const leavesQuery = useQuery({
        queryKey: ["doctor-leaves", doctorId],
        queryFn: async (): Promise<Leave[]> =>
            getLeaves(doctorId, accessToken!),
        enabled: Boolean(doctorId && accessToken)
    });

    function addRange(weekday: number) {
        setDraft([
            ...hours,
            {
                weekday,
                startTime: "",
                endTime: ""
            }
        ]);
    }

    function changeRange(
        index: number,
        field: "startTime" | "endTime",
        value: string
    ) {
        setDraft(hours.map((hour, i) =>
            i === index
                ? { ...hour, [field]: value }
                : hour
        ));
    }

    async function saveHours() {
        setError("");
        setMessage("");

        if (hours.some(h => h.startTime >= h.endTime)) {
            setError("End time must be after start time.");
            return;
        }

        for (let day = 0; day < 7; day++) {
            const ranges = hours
                .filter(h => h.weekday === day)
                .sort((a, b) =>
                    a.startTime.localeCompare(b.startTime)
                );

            for (let i = 1; i < ranges.length; i++) {
                if (ranges[i].startTime < ranges[i - 1].endTime) {
                    setError(`Overlapping hours on ${days[day]}.`);
                    return;
                }
            }
        }

        setBusy(true);

        try {
            await updateWorkingHours(
                doctorId,
                hours,
                accessToken!
            );

            setMessage("Working hours updated successfully.");

            await client.invalidateQueries({
                queryKey: ["working-hours", doctorId]
            });

            await client.invalidateQueries({
                queryKey: ["slots", doctorId]
            });

            setDraft(null);

        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                    "Unable to update schedule."
                    : "Something went wrong."
            );
        } finally {
            setBusy(false);
        }
    }

    async function saveLeave() {
        setError("");
        setMessage("");
        if (
            !leave.startDate ||
            !leave.endDate ||
            leave.endDate < leave.startDate
        ) {
            setError("Please select a valid date range.");
            return;
        }

        setBusy(true);

        try {
            await createLeave(
                doctorId,
                leave,
                accessToken!
            );

            setMessage("Leave added successfully.");

            setLeave({
                startDate: "",
                endDate: "",
                reason: ""
            });

            await client.invalidateQueries({
                queryKey: ["doctor-leaves", doctorId]
            });

            await client.invalidateQueries({
                queryKey: ["slots", doctorId]
            });

        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.status === 409
                        ? "Leave conflicts with existing appointments."
                        : err.response?.data?.message ||
                        "Unable to add leave."
                    : "Something went wrong."
            );
        } finally {
            setBusy(false);
        }
    }

    const inputClass =
        "min-h-12 rounded-xl border border-gray-300 p-3 text-base";

    async function deleteLeave(leaveId: string) {
        if (!accessToken || !doctorId || busy) return;
        setBusy(true);
        setError("");
        setMessage("");
        try {
            await removeLeave(doctorId, leaveId, accessToken);
            await Promise.all([
                client.invalidateQueries({ queryKey: ["doctor-leaves", doctorId] }),
                client.invalidateQueries({ queryKey: ["slots", doctorId] }),
            ]);
            setMessage("Leave removed successfully.");
        } catch (err) {
            setError(axios.isAxiosError(err) ? err.response?.data?.error?.message || "Unable to remove leave." : "Unable to remove leave.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="mx-auto max-w-6xl px-4 py-8">

            <header className="clinic-heading">
                <h1>{availabilityTab === "hours" ? "Working hours" : "Leaves"}</h1>
                <p>{availabilityTab === "hours" ? "Weekly availability in IST." : "Patients can’t book on your leave dates."}</p>
            </header>
            <div className="clinic-tabs mb-2">
                <button type="button" aria-pressed={availabilityTab === "hours"} onClick={() => setAvailabilityTab("hours")}>Working hours</button>
                <button type="button" aria-pressed={availabilityTab === "leaves"} onClick={() => setAvailabilityTab("leaves")}>Leaves</button>
            </div>

            {doctorQuery.isLoading && <p>Loading profile...</p>}

            {doctorQuery.isError && (
                <button
                    onClick={() => doctorQuery.refetch()}
                    className="mt-4 text-red-600"
                >
                    Doctor profile not found. Retry
                </button>
            )}

            {message && (
                <p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">
                    {message}
                </p>
            )}

            {error && (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
                    {error}
                </p>
            )}

            {doctorId && (
                <>
                    <section hidden={availabilityTab !== "hours"} className="mt-6 rounded-2xl bg-white p-6 shadow-sm">

                        <h2 className="mb-5 text-2xl font-bold text-[#3c1053]">
                            Weekly Working Hours (IST)
                        </h2>

                        {scheduleQuery.isLoading && (
                            <p>Loading schedule...</p>
                        )}

                        {scheduleQuery.isError && (
                            <button onClick={() => scheduleQuery.refetch()}>
                                Unable to load schedule. Retry
                            </button>
                        )}

                        {scheduleQuery.isSuccess && (
                            <>
                                {days.map((day, weekday) => (
                                    <div
                                        key={day}
                                        className="clinic-hours-day border-b border-gray-100 py-4"
                                    >
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-semibold">
                                                {day}
                                            </h3>

                                            <button
                                                onClick={() => addRange(weekday)}
                                                className="min-h-12 px-3 text-[#ad5389]"
                                            >
                                                + Add Hours
                                            </button>
                                        </div>

                                        {!hours.some(h => h.weekday === weekday) && (
                                            <p className="text-sm text-gray-400">
                                                Not available
                                            </p>
                                        )}

                                        {hours.map((hour, index) =>
                                            hour.weekday === weekday && (
                                                <div
                                                    key={index}
                                                    className="clinic-hours-range mt-3 flex flex-wrap items-center gap-3"
                                                >
                                                    <input
                                                        aria-label={`${day} start time`}
                                                        type="time"
                                                        value={hour.startTime}
                                                        onChange={e =>
                                                            changeRange(index, "startTime", e.target.value)
                                                        }
                                                        className={inputClass}
                                                    />

                                                    <span>to</span>

                                                    <input
                                                        aria-label={`${day} end time`}
                                                        type="time"
                                                        value={hour.endTime}
                                                        onChange={e =>
                                                            changeRange(index, "endTime", e.target.value)
                                                        }
                                                        className={inputClass}
                                                    />

                                                    <button
                                                        onClick={() =>
                                                            setDraft(hours.filter((_, i) => i !== index))
                                                        }
                                                        className="min-h-12 px-3 text-red-600"
                                                    >
                                                        Remove
                                                    </button>
                                                    {getRangeError(index) && (
                                                        <p
                                                            role="alert"
                                                            className="w-full text-sm font-medium text-red-600"
                                                        >
                                                            {getRangeError(index)}
                                                        </p>
                                                    )}
                                                </div>
                                            )
                                        )}
                                    </div>
                                ))}

                                <button
  disabled={busy || hasInvalidHours}
  onClick={saveHours}
  className="mt-6 min-h-12 w-full rounded-xl
    bg-[#3c1053] font-semibold text-white
    disabled:cursor-not-allowed disabled:opacity-40"
>
  {busy ? "Saving..." : "Save Working Hours"}
</button>
                            </>
                        )}
                    </section>

                    <div className="clinic-leave-layout" hidden={availabilityTab !== "leaves"}>
                    <section hidden={availabilityTab !== "leaves"} className="mt-6 space-y-4 rounded-2xl bg-white p-6 shadow-sm">

                        <h2 className="text-2xl font-bold text-[#3c1053]">
                            Add Leave
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2">

                            <label>
                                <span className="mb-2 block">Start Date</span>
                                <input
                                    type="date"
                                    value={leave.startDate}
                                    onChange={e => setLeave({
                                        ...leave,
                                        startDate: e.target.value
                                    })}
                                    className={`${inputClass} w-full`}
                                />
                            </label>

                            <label>
                                <span className="mb-2 block">End Date</span>
                                <input
                                    type="date"
                                    min={leave.startDate}
                                    value={leave.endDate}
                                    onChange={e => setLeave({
                                        ...leave,
                                        endDate: e.target.value
                                    })}
                                    className={`${inputClass} w-full`}
                                />
                            </label>

                        </div>

                        <label className="block">
                            <span className="mb-2 block">
                                Reason (optional)
                            </span>

                            <textarea
                                value={leave.reason}
                                maxLength={300}
                                onChange={e => setLeave({
                                    ...leave,
                                    reason: e.target.value
                                })}
                                className={`${inputClass} w-full`}
                            />
                        </label>

                        <button
                            disabled={busy}
                            onClick={saveLeave}
                            className="min-h-12 w-full rounded-xl bg-[#ad5389] font-semibold text-white"
                        >
                            Add Leave
                        </button>

                    </section>

                    <section hidden={availabilityTab !== "leaves"} className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
                        <h2 className="mb-4 text-xl font-bold text-[#3c1053]">
                            Scheduled Leaves
                        </h2>

                        {leavesQuery.isLoading && <p>Loading leaves...</p>}

                        {leavesQuery.isError && (
                            <button onClick={() => leavesQuery.refetch()}>
                                Unable to load leaves. Retry
                            </button>
                        )}

                        {leavesQuery.isSuccess &&
                            leavesQuery.data.length === 0 && (
                                <p>No leaves scheduled.</p>
                            )}

                        {leavesQuery.data?.map(item => (
                            <div
                                key={item.id}
                                className="clinic-leave-row"
                            >
                                <div><p className="font-semibold">
                                    {item.start_date.slice(0, 10)}
                                    {" to "}
                                    {item.end_date.slice(0, 10)}
                                </p>

                                <p className="text-gray-600">
                                    {item.reason || "Leave"}
                                </p></div>
                                <button type="button" className="clinic-danger" disabled={busy} onClick={() => setRemoveTarget(item)}>Remove</button>
                            </div>
                        ))}
                    </section>
                    </div>
                </>
            )}
            {removeTarget && (
                <ClinicConfirm title="Remove this leave?" confirmLabel="Remove leave" cancelLabel="Keep leave"
                    onDismiss={() => setRemoveTarget(null)}
                    onConfirm={() => { setRemoveTarget(null); void deleteLeave(removeTarget.id); }}>
                    <p>{removeTarget.start_date.slice(0, 10)} to {removeTarget.end_date.slice(0, 10)}. Patients may be able to book again during your working hours.</p>
                </ClinicConfirm>
            )}
        </main>
    );
}
