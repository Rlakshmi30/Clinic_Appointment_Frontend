import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { useAuth } from "../hooks/useAuth";
import { appointmentApi } from "../api/appointment.api";
import type { AppointmentStatus } from "../api/appointment.api";
import { consultationApi } from "../api/consultation.api";

export default function DoctorDashboard() {
  const { user, accessToken } = useAuth();
  const queryClient = useQueryClient();

  const [view, setView] = useState<"today" | "week" | "all">(
    "today"
  );

  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescriptionText, setPrescriptionText] = useState("");
  const [followUpAdvice, setFollowUpAdvice] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const notesRef = useRef<HTMLElement>(null);
const [notesReadOnly, setNotesReadOnly] = useState(false);

useEffect(() => {
  if (selectedId) {
    notesRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}, [selectedId]);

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
    status: AppointmentStatus
  ) {
    let reason: string | undefined;

    if (status === "CANCELLED") {
      reason = window.prompt("Enter cancellation reason:") || "";

      if (reason.trim().length < 3) return;
    }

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
    const note = await consultationApi.get(
      id,
      accessToken!
    );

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

    setMessage(
      "Consultation notes saved successfully."
    );

    await openNotes(selectedId);

    setMessage(
      "Consultation notes saved successfully."
    );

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

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-8 text-white">
        <h1 className="text-3xl font-bold">
          Doctor Dashboard
        </h1>
        <p className="mt-2">
          Welcome, {user?.name || user?.email}
        </p>
      </section>

      <div className="my-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["Appointments", appointments.length],
          ["Booked", appointments.filter(a => a.status === "BOOKED").length],
          ["Completed", appointments.filter(a => a.status === "COMPLETED").length],
          ["Cancelled", appointments.filter(a => a.status === "CANCELLED").length]
        ].map(([label, count]) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-gray-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-[#3c1053]">
              {count}
            </p>
          </div>
        ))}
      </div>

      <p className="mb-4 text-sm text-gray-500">
        Counts reflect appointments on the current page.
      </p>

      <div className="mb-6 flex flex-wrap gap-3">
        {(["today", "week", "all"] as const).map(item => (
          <button
            key={item}
            aria-pressed={view === item}
            onClick={() => setView(item)}
            className={`min-h-12 rounded-xl px-5 ${
              view === item
                ? "bg-[#3c1053] text-white"
                : "bg-white text-gray-600"
            }`}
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

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map(a => {
          const started = new Date(
            `${a.appointments_date.slice(0, 10)}T${a.appointments_time.slice(0, 5)}:00+05:30`
          ).getTime() <= Date.now();

          return (
            <article
              key={a.id}
              className="rounded-2xl bg-white p-6 shadow-sm"
            >
              <h2 className="text-xl font-bold text-[#3c1053]">
                {a.patient_name || "Patient"}
              </h2>

              <p className="mt-2">
                {a.appointments_date.slice(0, 10)} |{" "}
                {a.appointments_time.slice(0, 5)} IST
              </p>

              <p className="mt-2 text-gray-600">
                {a.reason}
              </p>

              <p className="mt-3 font-semibold text-purple-800">
                Status: {a.status.replace("_", " ")}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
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
                      onClick={() => updateStatus(a.id, "CANCELLED")}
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
              </div>
            </article>
          );
        })}
      </div>

      <div className="my-6 flex items-center justify-center gap-4">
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
      </div>

{selectedId && (
  <section
    ref={notesRef}
    className="mt-8 scroll-mt-6 space-y-4
      rounded-2xl bg-white p-6 shadow-sm"
  >
    <h2 className="text-2xl font-bold text-[#3c1053]">
      Consultation Notes
    </h2>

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
  </section>
)}
</main>
  );
}