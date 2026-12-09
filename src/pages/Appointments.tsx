
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { ChevronLeft } from "lucide-react";
import { initials } from "../utils/name";
import { useAuth } from "../hooks/useAuth";
import { doctorApi } from "../api/doctor.api";
import { appointmentApi } from "../api/appointment.api";
import { getAvailableSlots } from "../api/availability.api";
import { prescriptionApi } from "../api/prescription.api";

export default function Appointments() {
  const { user, accessToken } = useAuth();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();

  const [doctorId, setDoctorId] = useState(
    params.get("doctorId") || ""
  );

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [selectedPrescriptionIds, setSelectedPrescriptionIds] =
  useState<string[]>([]);

const [uploading, setUploading] = useState(false);
const [uploadError, setUploadError] = useState("");

const prescriptionsQuery = useQuery({
  queryKey: ["prescriptions", user?.id],
  queryFn: () => prescriptionApi.getAll(accessToken!),
  enabled: Boolean(accessToken && user?.role === "patient")
});

const prescriptions = prescriptionsQuery.data ?? [];

async function uploadNewPrescription(file?: File) {
  if (!file || !accessToken || loading || uploading) return;

  setUploadError("");

  if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
    setUploadError("Only JPG, PNG and PDF files are allowed.");
    return;
  }

  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    setUploadError("File must be non-empty and at most 5 MB.");
    return;
  }

  if (prescriptions.length >= 10) {
    setUploadError("Maximum 10 prescriptions are allowed.");
    return;
  }

  setUploading(true);

  try {
    const uploaded = await prescriptionApi.upload(
      { file },
      accessToken
    );

    setSelectedPrescriptionIds(previous => [
      ...new Set([...previous, uploaded.id])
    ]);

    await prescriptionsQuery.refetch();
  } catch (err) {
    setUploadError(
      axios.isAxiosError(err)
        ? err.response?.data?.message || "Upload failed."
        : "Upload failed."
    );
  } finally {
    setUploading(false);
  }
}

  const doctorsQuery = useQuery({
    queryKey: ["doctors", user?.id],
    queryFn: () => doctorApi.getDoctors(accessToken!),
    enabled: Boolean(accessToken)
  });

  const doctors = doctorsQuery.data ?? [];

  const slotsQuery = useQuery({
    queryKey: ["slots", doctorId, user?.id],
    queryFn: () => getAvailableSlots(
      doctorId, accessToken!
    ),
    enabled: Boolean(doctorId && accessToken),
    refetchInterval: 30000
  });

  const slots = slotsQuery.data ?? [];

  const times =
    slots.find(slot => slot.date === date)?.times ?? [];

  const selectedDoctor = doctors.find(
    doctor => doctor.id === doctorId
  );

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!accessToken || user?.role !== "patient") {
      setError("Please sign in as a patient.");
      return;
    }

    if (!doctorId || !date || !times.includes(time)) {
      setError("Please select an available appointment slot.");
      return;
    }

    if (
      reason.trim().length < 10 ||
      reason.trim().length > 300
    ) {
      setError("Reason must contain 10 to 300 characters.");
      return;
    }

    setLoading(true);

    try {
      const response =
        await appointmentApi.createAppointment(
          {
            doctorId,
            date,
            time: time.slice(0, 5),
            reason: reason.trim(),
            prescriptionIds: selectedPrescriptionIds,
          },
          accessToken
        );

      if (!response.success) {
        setError(response.message || "Booking failed");
        return;
      }

      setMessage("Appointment booked successfully!");
      setDate("");
      setTime("");
      setReason("");
      setSelectedPrescriptionIds([]);


      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["appointments"]
        }),
        queryClient.invalidateQueries({
          queryKey: ["dashboard"]
        }),
        queryClient.invalidateQueries({
          queryKey: ["slots", doctorId]
        })
      ]);

    } catch (err) {
      if (axios.isAxiosError(err)) {
        const response = err.response;
        const payload = response?.data;
        const reachedBookingLimit = response?.status === 409 &&
          typeof payload === "string" &&
          payload.includes("Maximum three upcoming appointments allowed");

        setError(reachedBookingLimit
          ? "You can have up to three upcoming appointments. Manage your existing visits before booking another."
          : payload?.message || payload?.error?.message || "Unable to book appointment");
      } else {
        setError("Something went wrong");
      }

      setTime("");
      await slotsQuery.refetch();

    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full min-h-12 rounded-xl border border-gray-300 p-3 text-base focus:outline-purple-500";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">

      <Link to="/doctors" className="clinic-back"><ChevronLeft size={16} /> All doctors</Link>
      <header className="clinic-heading">
        <h1>Book a visit</h1>
        <p>Choose your doctor and an available time.</p>
      </header>

      <form onSubmit={handleSubmit} className="clinic-booking">
        <section className="clinic-booking-profile">
        <label className="block">
          <span className="mb-2 block font-medium">
            Patient Name
          </span>
          <input
            readOnly
            value={user?.name || user?.email || ""}
            className={`${inputClass} bg-gray-100`}
          />
        </label>

        <label className="block">
          <span className="mb-2 block font-medium">
            Select Doctor
          </span>

          <select
            required
            value={doctorId}
            className={inputClass}
            onChange={e => {
              setDoctorId(e.target.value);
              setDate("");
              setTime("");
              setMessage("");
              setError("");
            }}
          >
            <option value="">
              {doctorsQuery.isLoading
                ? "Loading doctors..."
                : "Choose a doctor"}
            </option>

            {doctors.map(doctor => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.name} - {doctor.specialization}
              </option>
            ))}
          </select>
        </label>

        {doctorsQuery.isError && (
          <button
            type="button"
            onClick={() => doctorsQuery.refetch()}
            className="text-red-600"
          >
            Unable to load doctors. Retry
          </button>
        )}

        {selectedDoctor && (
          <div className="clinic-doctor-identity">
            <span className="clinic-avatar">{initials(selectedDoctor.name)}</span>
            <div>
              <h2>{selectedDoctor.name}</h2>
              <p>{selectedDoctor.specialization}</p>
              <p>Consultation fee ₹{Number(selectedDoctor.consultation_fee).toLocaleString("en-IN")}</p>
            </div>
          </div>
        )}
        </section>
        <section className="clinic-booking-fields">
          <h2 className="text-lg font-bold">Choose a date and time</h2>

        {doctorId && slotsQuery.isLoading && (
          <p>Loading available slots...</p>
        )}

        {slotsQuery.isError && (
          <button
            type="button"
            onClick={() => slotsQuery.refetch()}
            className="text-red-600"
          >
            Unable to load slots. Retry
          </button>
        )}

        {doctorId &&
          slotsQuery.isSuccess &&
          slots.length === 0 && (
            <p className="rounded-xl bg-gray-100 p-4">
              No available slots in the next 14 days.
              Please select another doctor.
            </p>
          )}

        {slots.length > 0 && (
          <fieldset className="clinic-date-picker">
            <legend className="sr-only">Available dates</legend>
            {slots.map(slot => {
              const entry = new Date(slot.date + "T12:00:00+05:30");
              return (
                <button type="button" key={slot.date} aria-pressed={date === slot.date}
                  onClick={() => { setDate(slot.date); setTime(""); }}>
                  <span>{entry.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}</span>
                  <strong>{entry.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</strong>
                  <span>{entry.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
                </button>
              );
            })}
          </fieldset>
        )}

        {date && (
          <section>
            <h2 className="mb-3 font-medium">
              Available times (IST)
            </h2>

            <div className="clinic-time-grid">
              {times.map(slot => (
                <button
                  type="button"
                  key={slot}
                  aria-pressed={time === slot}
                  onClick={() => setTime(slot)}
                  className={`min-h-12 rounded-xl border p-2 ${
                    time === slot
                      ? "bg-[#3c1053] text-white"
                      : "border-purple-200 text-purple-900 hover:bg-purple-50"
                  }`}
                >
                  {slot.slice(0, 5)}
                </button>
              ))}
            </div>
          </section>
        )}

        <label className="block">
          <span className="mb-2 block font-medium">
            Reason for visit
          </span>

          <textarea
            required
            minLength={10}
            maxLength={300}
            rows={4}
            value={reason}
            onChange={e => setReason(e.target.value)}
            className={inputClass}
            placeholder="Briefly describe your reason..."
          />

          <span className="block text-right text-sm text-gray-500">
            {reason.length}/300
          </span>
        </label>
        <section className="space-y-4 rounded-2xl border border-purple-200 bg-purple-50 p-5">

  <h2 className="font-bold text-[#3c1053]">
    Attach Prescriptions (Optional)
  </h2>

  <p className="text-sm text-gray-600">
    Select existing prescriptions or upload a new one
    to share with your selected doctor.
  </p>

  {prescriptionsQuery.isLoading && (
    <p>Loading prescriptions...</p>
  )}

  {prescriptionsQuery.isError && (
    <button
      type="button"
      onClick={() => prescriptionsQuery.refetch()}
      className="text-red-600"
    >
      Unable to load prescriptions. Retry
    </button>
  )}

  {prescriptionsQuery.isSuccess &&
    prescriptions.length === 0 && (
      <p className="text-sm text-gray-500">
        No existing prescriptions.
      </p>
  )}

  {prescriptions.map(item => (
    <label
      key={item.id}
      className="flex items-center gap-3 rounded-xl bg-white p-4"
    >
      <input
        type="checkbox"
        disabled={loading || uploading}
        checked={selectedPrescriptionIds.includes(item.id)}
        onChange={e => {
          setSelectedPrescriptionIds(previous =>
            e.target.checked
              ? [...new Set([...previous, item.id])]
              : previous.filter(id => id !== item.id)
          );
        }}
        className="h-5 w-5 accent-purple-800"
      />

      <div className="min-w-0">
        <p className="break-all font-semibold text-purple-900">
          {item.title || item.original_filename}
        </p>

        <p className="text-sm text-gray-500">
          {item.original_filename}
        </p>
      </div>
    </label>
  ))}

  <label className="block rounded-xl border-2 border-dashed border-purple-300 bg-white p-4">

    <span className="mb-2 block font-semibold text-purple-900">
      Upload New Prescription
    </span>

    <input
      type="file"
      accept="image/jpeg,image/png,application/pdf"
      disabled={
        uploading ||
        loading ||
        !prescriptionsQuery.isSuccess ||
        prescriptions.length >= 10
      }
      onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        void uploadNewPrescription(file);
      }}
      className="w-full text-sm"
    />

    <p className="mt-2 text-xs text-gray-500">
      JPG, PNG or PDF — Maximum 5 MB
    </p>
          <p className="mt-2 text-sm text-gray-600">
            When AI summaries are enabled, the clinic’s configured AI service processes the uploaded document.
          </p>
  </label>

  {uploading && <p>Uploading prescription...</p>}

  {uploadError && (
    <p role="alert" className="text-red-600">
      {uploadError}
    </p>
  )}

  <p className="font-medium text-purple-900">
    {selectedPrescriptionIds.length} prescription(s) selected
  </p>

</section>

        <button
          type="submit"
          disabled={
  loading ||
  uploading ||
  !doctorId ||
  !date ||
  !times.includes(time)
}
          className="w-full min-h-12 rounded-xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Booking..." : "Confirm Appointment"}
        </button>

        {message && (
          <div role="status" className="rounded-xl bg-green-50 p-4 text-green-800">
            {message}
            <Link
              to="/my-appointments"
              className="mt-2 block font-semibold underline"
            >
              View My Appointments
            </Link>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        </section>
      </form>
    </main>
  );
}
