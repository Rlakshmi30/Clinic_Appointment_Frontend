import WorkingHoursWarning from "../components/WorkingHoursWarning";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { appointmentApi } from "../api/appointment.api";
import { useAuth } from "../hooks/useAuth";

export default function AdminAppointments() {
  const { accessToken } = useAuth();
  const client = useQueryClient();

  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ["admin-appointments", page],
    queryFn: () =>
      appointmentApi.getAppointments(accessToken!, page),
    enabled: Boolean(accessToken)
  });

  const appointments = query.data ?? [];

  async function cancel(id: string) {
    const reason = window.prompt("Cancellation reason:");

    if (!reason || reason.trim().length < 3) return;

    setBusy(true);
    setError("");

    try {
      await appointmentApi.updateStatus(
        id,
        "CANCELLED",
        accessToken!,
        reason.trim()
      );

      await client.invalidateQueries({
        queryKey: ["admin-appointments"]
      });

      await client.invalidateQueries({
        queryKey: ["slots"]
      });

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Cancellation failed"
          : "Something went wrong"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <header className="clinic-heading"><h1>Appointments</h1><p>All times in IST</p></header>

      {query.isLoading && <p>Loading appointments...</p>}

      {query.isError && (
        <button onClick={() => query.refetch()}>
          Unable to load appointments. Retry
        </button>
      )}

      {error && (
        <p role="alert" className="mb-4 text-red-600">
          {error}
        </p>
      )}

      {query.isSuccess && appointments.length === 0 && (
        <p>No appointments found.</p>
      )}

      <div className="clinic-record-list">
        {appointments.length > 0 && <div className="clinic-record-heading" aria-hidden="true">
          <span>Date and time</span><span>Doctor</span><span>Patient</span><span>Status</span><span>Actions</span>
        </div>}
        {appointments.map(a => (
          <article className="clinic-record" key={a.id}>
            <div className="clinic-record-date"><small>{a.appointments_date.slice(0, 10)}</small><strong>{a.appointments_time.slice(0, 5)} IST</strong></div>
            <div className="clinic-record-person"><h2>{a.doctor_name || "Doctor"}</h2></div>
            <p className="clinic-record-reason">{a.patient_name || "Patient"}</p>
            <div><span className={"clinic-status clinic-status--" + a.status.toLowerCase()}>{a.status.replaceAll("_", " ").toLowerCase()}</span>
{a.outside_working_hours && <WorkingHoursWarning />}</div>
            <div className="clinic-record-actions">
              {a.status === "BOOKED" && (
                <button disabled={busy} onClick={() => cancel(a.id)} className="clinic-danger">Cancel appointment</button>
              )}
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 flex justify-center gap-4">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Previous
        </button>

        <span className="self-center">Page {page}</span>

        <button
          disabled={appointments.length < 50}
          onClick={() => setPage(p => p + 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </main>
  );
}
