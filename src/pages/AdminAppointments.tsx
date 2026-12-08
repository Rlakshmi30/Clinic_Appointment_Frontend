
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
      <h1 className="mb-6 text-3xl font-bold text-[#3c1053]">
        Appointment Management
      </h1>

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

      <div className="grid gap-4 md:grid-cols-2">
        {appointments.map(a => (
          <article
            key={a.id}
            className="rounded-2xl bg-white p-6 shadow-sm"
          >
            <h2 className="font-bold text-purple-900">
              {a.doctor_name || "Doctor"}
            </h2>

            <p>Patient: {a.patient_name || "Patient"}</p>

            <p>
              {a.appointments_date.slice(0, 10)}
              {" | "}
              {a.appointments_time.slice(0, 5)} IST
            </p>

            <p className="mt-3 font-semibold">
              {a.status}
            </p>

            {a.status === "BOOKED" && (
              <button
                disabled={busy}
                onClick={() => cancel(a.id)}
                className="mt-4 min-h-12 rounded-xl border border-red-200 px-4 text-red-600"
              >
                Cancel Appointment
              </button>
            )}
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
