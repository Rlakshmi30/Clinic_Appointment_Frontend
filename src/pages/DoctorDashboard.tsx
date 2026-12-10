import WorkingHoursWarning from "../components/WorkingHoursWarning";
import ClinicConfirm from "../components/ClinicConfirm";
import DoctorWeekCalendar from "../components/DoctorWeekCalendar";
import { ChevronLeft } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import AttachedPrescriptions from "../components/AttachedPrescriptions";
import { useAuth } from "../hooks/useAuth";
import { appointmentApi } from "../api/appointment.api";
import type { Appointment, AppointmentStatus } from "../api/appointment.api";
import { consultationApi } from "../api/consultation.api";
import { useCurrentTime } from "../hooks/useCurrentTime";


export default function DoctorDashboard() {
  const { user, accessToken } = useAuth();
  const now = useCurrentTime();
  const queryClient = useQueryClient();

  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [view, setView] = useState<"today" | "week" | "all">(
    "today"
  );

  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState("");
  const [detailId, setDetailId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescriptionText, setPrescriptionText] = useState("");
  const [followUpAdvice, setFollowUpAdvice] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const notesRef = useRef<HTMLElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const [notesReadOnly, setNotesReadOnly] = useState(false);

  useEffect(() => {
    if (selectedId) notesRef.current?.querySelector("h1")?.focus();
    else if (detailId) detailHeading.current?.focus();
  }, [detailId, selectedId]);

  const query = useQuery({
    queryKey: ["appointments", user?.id, page],
    queryFn: () =>
      appointmentApi.getAppointments(accessToken!, page),
    enabled: Boolean(accessToken)
  });

  const appointments = query.data ?? [];

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());

  const endDate = new Date(`${today}T00:00:00Z`);
  endDate.setUTCDate(endDate.getUTCDate() + 6);
  const weekEnd = endDate.toISOString().slice(0, 10);

  const visible = appointments.filter(a => {
    const date = a.appointments_date.slice(0, 10);

    if (view === "today") return date === today;

    if (view === "week") {
      return date >= today && date <= weekEnd;
    }

    return true;
  }).sort((a, b) =>
    `${a.appointments_date.slice(0, 10)}T${a.appointments_time}`
      .localeCompare(
        `${b.appointments_date.slice(0, 10)}T${b.appointments_time}`
      )
  );

  async function updateStatus(
    id: string,
    status: AppointmentStatus,
    reason?: string
  ) {
    if (status === "CANCELLED" && (reason?.trim().length ?? 0) < 3) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await appointmentApi.updateStatus(
        id, status, accessToken!, reason
      );

      setMessage("Appointment status updated.");

      await queryClient.invalidateQueries({
        queryKey: ["appointments"]
      });

      await queryClient.invalidateQueries({
        queryKey: ["dashboard"]
      });

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Update failed"
          : "Something went wrong"
      );
    } finally {
      setBusy(false);
    }
  }

async function loadNotes(id: string) {
  return consultationApi.get(id, accessToken!);
}

async function openNotes(id: string) {
  setBusy(true);
  setError("");
  setMessage("");
  setSelectedId("");
  setDiagnosis("");
  setPrescriptionText("");
  setFollowUpAdvice("");
  setNotesReadOnly(false);

  try {
    const note = await loadNotes(id);

    setDiagnosis(note.diagnosis || "");
    setPrescriptionText(note.prescription_text || "");
    setFollowUpAdvice(note.follow_up_advice || "");

    const createdAt = new Date(
      note.created_at
    ).getTime();

    setNotesReadOnly(
      !Number.isFinite(createdAt) ||
      Date.now() - createdAt >= 24 * 60 * 60 * 1000
    );

    setSelectedId(id);

  } catch (err) {
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 404
    ) {
      setSelectedId(id);
    } else {
      setError(
        "Unable to load consultation notes."
      );
    }
  } finally {
    setBusy(false);
  }
}
  async function saveNotes() {
  if (notesReadOnly || !selectedId) return;

  if (diagnosis.trim().length < 2) {
    setError("Diagnosis is required.");
    return;
  }

  setBusy(true);
  setError("");
  setMessage("");

  try {
    await consultationApi.save(
      selectedId,
      {
        diagnosis: diagnosis.trim(),
        prescriptionText,
        followUpAdvice
      },
      accessToken!
    );

    setMessage("Consultation notes saved successfully.");

  } catch (err) {
    setError(
      axios.isAxiosError(err)
        ? err.response?.data?.message ||
          "Unable to save notes."
        : "Something went wrong."
    );
  } finally {
    setBusy(false);
  }
}

  const inputClass =
    "w-full rounded-xl border border-gray-300 p-3 text-base";

  const detail = appointments.find(appointment => appointment.id === detailId);
  const selectedAppointment = appointments.find(appointment => appointment.id === selectedId);

  function renderActions(a: Appointment) {
    const started = new Date(
            `${a.appointments_date.slice(0, 10)}T${a.appointments_time.slice(0, 5)}:00+05:30`
          ).getTime() <= now;

    return <>
                {a.status === "BOOKED" && (
                  <>
                    <button
                      disabled={busy || !started}
                      onClick={() => updateStatus(a.id, "COMPLETED")}
                      className="min-h-12 rounded-xl bg-green-700 px-4 text-white disabled:opacity-40"
                    >
                      Complete
                    </button>

                    <button
                      disabled={busy || !started}
                      onClick={() => updateStatus(a.id, "NO_SHOW")}
                      className="min-h-12 rounded-xl bg-gray-700 px-4 text-white disabled:opacity-40"
                    >
                      No Show
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => setCancelTarget(a.id)}
                      className="min-h-12 rounded-xl border border-red-300 px-4 text-red-600"
                    >
                      Cancel
                    </button>
                  </>
                )}

                {a.status === "COMPLETED" && (
                  <button
                    disabled={busy}
                    onClick={() => openNotes(a.id)}
                    className="min-h-12 rounded-xl bg-[#ad5389] px-4 text-white"
                  >
                                        Consultation Notes
                  </button>
                )}
    </>;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      {!detail && !selectedId && <>
      <header className="clinic-heading">
        <h1>{view === "today" ? "Today’s appointments" : view === "week" ? "Next 7 days" : "All appointments"}</h1>
        <p>All times in IST</p>
      </header>

      <div className="clinic-doctor-metrics my-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Appointments", appointments.length],
          ["Booked", appointments.filter(a => a.status === "BOOKED").length],
          ["Completed", appointments.filter(a => a.status === "COMPLETED").length],
          ["Cancelled", appointments.filter(a => a.status === "CANCELLED").length]
        ].map(([label, count]) => (
          <div key={label} className="rounded-2xl bg-white px-4 py-3 shadow-sm">
            <p className="text-gray-500">{label}</p>
            <p className="text-2xl font-bold text-[#3c1053]">
              {count}
            </p>
          </div>
        ))}
      </div>

      <p className="mb-4 text-sm text-gray-500">
        Counts reflect appointments on the current page.
      </p>

      <div className="clinic-tabs mb-5">
        {(["today", "week", "all"] as const).map(item => (
          <button
            key={item}
            aria-pressed={view === item}
            onClick={() => setView(item)}
          >
            {item === "today"
              ? "Today"
              : item === "week"
                ? "Next 7 Days"
                : "All Appointments"}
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
        <p className="rounded-xl bg-white p-8 text-center text-gray-500">
          No appointments for this period on this page.
        </p>
      )}

      {view === "week" && query.isSuccess && <DoctorWeekCalendar today={today} appointments={visible} onOpen={setDetailId} />}
      <div className={view === "week" ? "clinic-record-list clinic-week-list" : "clinic-record-list"}>
        {visible.length > 0 && <div className="clinic-record-heading" aria-hidden="true"><span>Date and time</span><span>Patient</span><span>Reason</span><span>Status</span><span>Actions</span></div>}
        {visible.map(a => {
          return (
            <article className="clinic-record" key={a.id}>
              <div className="clinic-record-date">
                <small>{a.appointments_date.slice(0, 10)}</small>
                <strong>{a.appointments_time.slice(0, 5)} IST</strong>
              </div>
              <div className="clinic-record-person"><h2>{a.patient_name || "Patient"}</h2></div>
              <p className="clinic-record-reason">{a.reason}</p>
              <div><span className={"clinic-status clinic-status--" + a.status.toLowerCase()}>{a.status.replaceAll("_", " ").toLowerCase()}</span>
{a.outside_working_hours && <WorkingHoursWarning />}</div>
              <div className="clinic-record-actions">
                <button type="button" className="clinic-secondary" onClick={() => setDetailId(a.id)}>View</button>
                {renderActions(a)}
              </div>

              <div className="clinic-record-details"><AttachedPrescriptions appointmentId={a.id} /></div>

            </article>
          );
        })}
      </div>

      {(page > 1 || appointments.length >= 50) && <div className="my-6 flex items-center justify-center gap-4">

        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Previous
        </button>

        <span>Page {page}</span>

        <button
          disabled={appointments.length < 50}
          onClick={() => setPage(p => p + 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Next
        </button>
      </div>}

      </>}

      {detail && !selectedId && (
        <div className="clinic-visit-detail">
          <button type="button" className="clinic-back" onClick={() => setDetailId("")}><ChevronLeft size={16} /> Appointments</button>
          <header className="clinic-heading clinic-heading-actions">
            <div>
              <h1 ref={detailHeading} tabIndex={-1}>{detail.patient_name || "Patient"}</h1>
              <p>{detail.appointments_date.slice(0, 10)} · {detail.appointments_time.slice(0, 5)} IST</p>
            </div>
            <div className="clinic-record-actions">{renderActions(detail)}</div>
          </header>
          {message && <p role="status" className="clinic-detail-card">{message}</p>}
          {error && <p role="alert" className="clinic-detail-card text-red-700">{error}</p>}
          <div className="clinic-detail-grid">
            <div className="clinic-detail-body">
              <section className="clinic-detail-card"><h2>Reason for visit</h2><p>{detail.reason}</p></section>
              <AttachedPrescriptions key={detail.id} appointmentId={detail.id} initiallyExpanded />
            </div>
            <aside className="clinic-detail-card">
              <h2>Appointment</h2>
              <p>{detail.appointments_date.slice(0, 10)} · {detail.appointments_time.slice(0, 5)} IST</p>
              <div><span className={"clinic-status clinic-status--" + detail.status.toLowerCase()}>{detail.status.replaceAll("_", " ").toLowerCase()}</span>
{detail.outside_working_hours && <WorkingHoursWarning />}</div>
            </aside>
          </div>
        </div>
      )}

{selectedId && (
  <section ref={notesRef} className="clinic-notes scroll-mt-6">
    <button type="button" className="clinic-back" onClick={() => setSelectedId("")}><ChevronLeft size={16} /> {detail ? "Appointment" : "Appointments"}</button>
    <header className="clinic-heading">
      <h1 tabIndex={-1}>Consultation notes</h1>
      {selectedAppointment && <p>{selectedAppointment.patient_name || "Patient"} · {selectedAppointment.appointments_date.slice(0, 10)} · {selectedAppointment.appointments_time.slice(0, 5)} IST</p>}
    </header>
    <div className="clinic-detail-grid">
    <div className="clinic-detail-card space-y-4">
    {notesReadOnly && (
      <p className="rounded-xl bg-yellow-50 p-4 text-yellow-800">
        These notes are read-only.
        The 24-hour editing window has expired.
      </p>
    )}

    {message && (
      <p role="status"
        className="rounded-xl bg-green-50 p-4 text-green-800">
        {message}
      </p>
    )}

    {error && (
      <p role="alert"
        className="rounded-xl bg-red-50 p-4 text-red-700">
        {error}
      </p>
    )}

    <label className="block">
      Diagnosis

      <textarea
        value={diagnosis}
        readOnly={notesReadOnly}
        maxLength={2000}
        onChange={e => setDiagnosis(e.target.value)}
        className={inputClass}
      />
    </label>

    <label className="block">
      Prescription

      <textarea
        value={prescriptionText}
        readOnly={notesReadOnly}
        maxLength={5000}
        onChange={e =>
          setPrescriptionText(e.target.value)
        }
        className={inputClass}
      />
    </label>

    <label className="block">
      Follow-up Advice

      <textarea
        value={followUpAdvice}
        readOnly={notesReadOnly}
        maxLength={2000}
        onChange={e =>
          setFollowUpAdvice(e.target.value)
        }
        className={inputClass}
      />
    </label>

    <div className="flex flex-wrap gap-3">

      {!notesReadOnly && (
        <button
          disabled={busy}
          onClick={saveNotes}
          className="min-h-12 rounded-xl
            bg-[#3c1053] px-6 text-white
            disabled:opacity-40"
        >
          {busy ? "Saving..." : "Save Notes"}
        </button>
      )}

      <button
        disabled={busy}
        onClick={() => setSelectedId("")}
        className="min-h-12 rounded-xl border px-6"
      >
        Close
      </button>

    </div>
    </div>
    {selectedAppointment && (
      <aside className="clinic-detail-card">
        <h2>Visit</h2>
        <p>{selectedAppointment.reason}</p>
        <span className="clinic-status clinic-status--completed">Completed</span>
      </aside>
    )}
    </div>
  </section>
)}
  {cancelTarget && (
    <ClinicConfirm title="Cancel this appointment?" confirmLabel="Cancel appointment" cancelLabel="Keep appointment"
      onDismiss={() => setCancelTarget(null)}
      onConfirm={data => {
        const reason = String(data.get("reason") || "").trim();
        if (reason.length < 3) return;
        setCancelTarget(null);
        void updateStatus(cancelTarget, "CANCELLED", reason);
      }}>
      <label className="clinic-dialog-field">Reason for cancelling
        <textarea name="reason" rows={3} minLength={3} required onChange={event => {
          event.target.setCustomValidity(event.target.value.trim().length < 3 ? "Enter at least 3 characters." : "");
        }} />
      </label>
    </ClinicConfirm>
  )}
</main>
  );
}
