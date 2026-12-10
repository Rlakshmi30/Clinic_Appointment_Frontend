import WorkingHoursWarning from "../components/WorkingHoursWarning";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CalendarDays, ChevronLeft, Plus, RefreshCw } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient
} from "@tanstack/react-query";


import axios from "axios";
import { useAuth } from "../hooks/useAuth";
import { appointmentApi } from "../api/appointment.api";
import type { Appointment } from "../api/appointment.api";
import ClinicConfirm from "../components/ClinicConfirm";
import AttachedPrescriptions from "../components/AttachedPrescriptions";
import PatientConsultationNotes from "../components/PatientConsultationNotes";
import { useCurrentTime } from "../hooks/useCurrentTime";

export default function MyAppointments() {
  const { user, accessToken } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const now = useCurrentTime();

  const [tab, setTab] = useState<"upcoming" | "past">(
    "upcoming"
  );

  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(() => typeof location.state?.message === "string" ? location.state.message : "");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const detailHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (detailId) detailHeading.current?.focus();
  }, [detailId]);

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
      appointmentTime(appointment) > now
    );
  }

  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => appointmentTime(a) - appointmentTime(b));

  const past = appointments.filter(
    appointment => !isUpcoming(appointment)
  );

  const visible = tab === "upcoming" ? upcoming : past;
  const detail = appointments.find(appointment => appointment.id === detailId);

  function canCancel(appointment: Appointment) {
    return isUpcoming(appointment) && appointmentTime(appointment) - now >= 2 * 60 * 60 * 1000;
  }

  function confirmCancellation(id: string) {
    setError("");
    setMessage("");
    setCancelId(id);
  }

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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">

      {detail ? (
        <div className="clinic-visit-detail">
          <button type="button" className="clinic-back" onClick={() => setDetailId(null)}><ChevronLeft size={16} /> My appointments</button>
          <header className="clinic-heading clinic-heading-actions">
            <div>
              <h1 ref={detailHeading} tabIndex={-1}>Appointment</h1>
              <p>{detail.appointments_date.slice(0, 10)} · {detail.appointments_time.slice(0, 5)} IST</p>
            </div>
            <div><span className={"clinic-status clinic-status--" + detail.status.toLowerCase()}>{detail.status.replaceAll("_", " ").toLowerCase()}</span>
{detail.outside_working_hours && <WorkingHoursWarning />}</div>
          </header>
          {message && <p role="status" className="clinic-detail-card mb-4">{message}</p>}
          {error && <p role="alert" className="clinic-detail-card mb-4 text-red-700">{error}</p>}
          <div className="clinic-detail-grid">
            <div className="clinic-detail-body">
              {detail.status === "COMPLETED" && <PatientConsultationNotes key={detail.id} appointmentId={detail.id} initiallyExpanded />}
              <section className="clinic-detail-card"><h2>Your reason for visit</h2><p>{detail.reason}</p></section>
              <AttachedPrescriptions key={detail.id} appointmentId={detail.id} initiallyExpanded />
            </div>
            <aside className="clinic-detail-card">
              <h2>{detail.doctor_name || "Consultation"}</h2>
              {detail.specialization && <p>{detail.specialization}</p>}
              {canCancel(detail) && <Link className="clinic-secondary mt-2 mr-2" to={"/my-appointments/" + detail.id + "/reschedule"}>Reschedule</Link>}
              {canCancel(detail) && <button type="button" className="clinic-danger mt-2" disabled={cancelMutation.isPending}
                onClick={() => confirmCancellation(detail.id)}>Cancel appointment</button>}
            </aside>
          </div>
        </div>
      ) : <>
      <header className="clinic-heading clinic-heading-actions">
        <div><h1>My appointments</h1><p>All times in IST</p></div>
        <Link className="clinic-primary clinic-visits-book" to="/appointments"><Plus size={17} /> Book appointment</Link>
      </header>

      <div className="clinic-tabs mb-5">
        {(["upcoming", "past"] as const).map(item => (
          <button
            key={item}
            aria-pressed={tab === item}
            onClick={() => setTab(item)}
          >
            {item === "upcoming"
              ? "Upcoming"
              : "Past"}
          </button>
        ))}
      </div>

      {query.isLoading && <div className="clinic-skeleton" role="status" aria-label="Loading appointments">
        {[1, 2, 3].map(row => <div key={row}><span /><span /><span /></div>)}
      </div>}

      {query.isError && (
        <div className="clinic-empty">
          <span className="clinic-avatar text-red-700"><AlertCircle size={21} /></span>
          <h2>We couldn’t load your appointments</h2>
          <p>Check your connection and try again.</p>
          <button className="clinic-primary" onClick={() => query.refetch()}><RefreshCw size={16} /> Retry</button>
        </div>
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
        <div className="clinic-empty">
          <span className="clinic-avatar"><CalendarDays size={21} /></span>
          <h2>No {tab} appointments{page > 1 ? " on this page" : ""}</h2>
          {tab === "upcoming" && <Link className="clinic-primary" to="/doctors">Find a doctor</Link>}
        </div>
      )}

      <div className="clinic-record-list">
        {visible.length > 0 && <div className="clinic-record-heading" aria-hidden="true"><span>Date and time</span><span>Doctor</span><span>Reason</span><span>Status</span><span>Actions</span></div>}
        {visible.map(appointment => {
          return (
            <article className="clinic-record" key={appointment.id}>
              <div className="clinic-record-date">
                <small>{appointment.appointments_date.slice(0, 10)}</small>
                <strong>{appointment.appointments_time.slice(0, 5)} IST</strong>
              </div>
              <div className="clinic-record-person">
                <h2>{appointment.doctor_name || "Consultation"}</h2>
                <p>{appointment.specialization}</p>
              </div>
              <p className="clinic-record-reason">{appointment.reason}</p>
              <div><span className={"clinic-status clinic-status--" + appointment.status.toLowerCase()}>
                {appointment.status.replaceAll("_", " ").toLowerCase()}
              </span>
{appointment.outside_working_hours && <WorkingHoursWarning />}</div>
              <div className="clinic-record-actions">
              <button type="button" className="clinic-secondary" onClick={() => setDetailId(appointment.id)}>View</button>
              {canCancel(appointment) && <Link className="clinic-secondary clinic-row-link" to={"/my-appointments/" + appointment.id + "/reschedule"}>Reschedule</Link>}
              {canCancel(appointment) && (
                <button
                  disabled={cancelMutation.isPending}
                  onClick={() => confirmCancellation(appointment.id)}
                  className="clinic-danger"
                >
                  Cancel
                </button>
              )}

              {isUpcoming(appointment) && !canCancel(appointment) && (
                <p className="mt-4 text-sm text-gray-500">
                  Cancellation closes 2 hours before the appointment.
                </p>
              )}
              </div>
            </article>
          );
        })}
      </div>

      {(page > 1 || appointments.length >= 50) && <div className="mt-6 flex items-center justify-center gap-4">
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
      </div>}

      </>}

      {cancelId && !cancelMutation.isPending && (
        <ClinicConfirm title="Cancel this appointment?" confirmLabel="Cancel appointment" cancelLabel="Keep booking"
          onDismiss={() => setCancelId(null)}
          onConfirm={() => {
            cancelMutation.mutate(cancelId);
            setCancelId(null);
          }}>
          <p>Your booked time will be released.</p>
        </ClinicConfirm>
      )}
    </main>
  );
}
