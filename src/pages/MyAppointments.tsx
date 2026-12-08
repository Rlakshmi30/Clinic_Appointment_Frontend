
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient
} from "@tanstack/react-query";

import axios from "axios";
import { useAuth } from "../hooks/useAuth";
import { appointmentApi } from "../api/appointment.api";
import type { Appointment } from "../api/appointment.api";

export default function MyAppointments() {
  const { user, accessToken } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<"upcoming" | "past">(
    "upcoming"
  );

  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancelId, setCancelId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["appointments", user?.id, page],
    queryFn: () =>
      appointmentApi.getAppointments(accessToken!, page),
    enabled: Boolean(accessToken)
  });

  const appointments = query.data ?? [];

  function appointmentTime(appointment: Appointment) {
    return new Date(
      `${appointment.appointments_date.slice(0, 10)}T${appointment.appointments_time.slice(0, 5)}:00+05:30`
    ).getTime();
  }

  function isUpcoming(appointment: Appointment) {
    return (
      appointment.status === "BOOKED" &&
      appointmentTime(appointment) > Date.now()
    );
  }

  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => appointmentTime(a) - appointmentTime(b));

  const past = appointments.filter(
    appointment => !isUpcoming(appointment)
  );

  const visible = tab === "upcoming" ? upcoming : past;

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      appointmentApi.updateStatus(
        id,
        "CANCELLED",
        accessToken!,
        "Cancelled by patient"
      ),

    onSuccess: async () => {
      setCancelId(null);
      setError("");
      setMessage("Appointment cancelled successfully.");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["appointments"]
        }),
        queryClient.invalidateQueries({
          queryKey: ["dashboard"]
        }),
        queryClient.invalidateQueries({
          queryKey: ["slots"]
        })
      ]);
    },

    onError: err => {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to cancel appointment."
          : "Something went wrong."
      );
    }
  });

  const statusColors: Record<string, string> = {
    BOOKED: "bg-purple-100 text-purple-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800",
    NO_SHOW: "bg-gray-200 text-gray-700"
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-7 text-white">
        <h1 className="text-3xl font-bold">
          My Appointments
        </h1>
        <p className="mt-2 text-pink-100">
          Manage your consultations and appointment history.
        </p>

        <Link
          to="/appointments"
          className="mt-5 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-purple-900"
        >
          + Book Appointment
        </Link>
      </section>

      <div className="my-6 flex gap-3">
        {(["upcoming", "past"] as const).map(item => (
          <button
            key={item}
            aria-pressed={tab === item}
            onClick={() => setTab(item)}
            className={`min-h-12 rounded-xl px-5 font-medium ${
              tab === item
                ? "bg-[#3c1053] text-white"
                : "bg-white text-gray-600"
            }`}
          >
            {item === "upcoming"
              ? "Upcoming"
              : "Past Appointments"}
          </button>
        ))}
      </div>

      {query.isLoading && <p>Loading appointments...</p>}

      {query.isError && (
        <button
          onClick={() => query.refetch()}
          className="text-red-600"
        >
          Unable to load appointments. Retry
        </button>
      )}

      {message && (
        <p role="status" className="mb-4 rounded-xl bg-green-50 p-4 text-green-800">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {query.isSuccess && visible.length === 0 && (
        <div className="rounded-2xl bg-white p-10 text-center text-gray-500">
          No {tab} appointments on this page.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map(appointment => {
          const canCancel =
            isUpcoming(appointment) &&
            appointmentTime(appointment) - Date.now()
              >= 2 * 60 * 60 * 1000;

          return (
            <article
              key={appointment.id}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#3c1053]">
                  {appointment.doctor_name || "Consultation"}
                </h2>

                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  statusColors[appointment.status] ||
                  "bg-gray-100"
                }`}>
                  {appointment.status.replace("_", " ")}
                </span>
              </div>

              <p className="mt-2 text-gray-500">
                {appointment.specialization}
              </p>

              <div className="mt-4 space-y-2 text-gray-700">
                <p>
                  Date: {appointment.appointments_date.slice(0, 10)}
                </p>
                <p>
                  Time: {appointment.appointments_time.slice(0, 5)} IST
                </p>
                <p>Reason: {appointment.reason}</p>
              </div>

              {canCancel && cancelId !== appointment.id && (
                <button
                  onClick={() => {
                    setError("");
                    setMessage("");
                    setCancelId(appointment.id);
                  }}
                  className="mt-5 min-h-12 w-full rounded-xl border border-red-200 font-medium text-red-600"
                >
                  Cancel Appointment
                </button>
              )}

              {canCancel && cancelId === appointment.id && (
                <div className="mt-4 rounded-xl bg-red-50 p-4">
                  <p>Confirm appointment cancellation?</p>

                  <div className="mt-3 flex gap-3">
                    <button
                      disabled={cancelMutation.isPending}
                      onClick={() =>
                        cancelMutation.mutate(appointment.id)
                      }
                      className="min-h-12 rounded-lg bg-red-600 px-4 text-white"
                    >
                      {cancelMutation.isPending
                        ? "Cancelling..."
                        : "Confirm"}
                    </button>

                    <button
                      disabled={cancelMutation.isPending}
                      onClick={() => setCancelId(null)}
                      className="min-h-12 rounded-lg bg-white px-4"
                    >
                      Keep Booking
                    </button>
                  </div>
                </div>
              )}

              {isUpcoming(appointment) && !canCancel && (
                <p className="mt-4 text-sm text-gray-500">
                  Cancellation closes 2 hours before the appointment.
                </p>
              )}

            </article>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="min-h-12 rounded-lg border px-4 disabled:opacity-40"
        >
          Previous
        </button>

        <span>Page {page}</span>

        <button
          disabled={appointments.length < 50}
          onClick={() => setPage(p => p + 1)}
          className="min-h-12 rounded-lg border px-4 disabled:opacity-40"
        >
          Next
        </button>
      </div>

    </main>
  );
}
