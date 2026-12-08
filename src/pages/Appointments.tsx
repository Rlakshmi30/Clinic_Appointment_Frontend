
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { useAuth } from "../hooks/useAuth";
import { doctorApi } from "../api/doctor.api";
import { appointmentApi } from "../api/appointment.api";
import { getAvailableSlots } from "../api/availability.api";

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
            reason: reason.trim()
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
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            err.response?.data?.error?.message ||
            "Unable to book appointment"
          : "Something went wrong"
      );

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

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-7 text-white">
        <h1 className="text-3xl font-bold">
          Book Appointment
        </h1>
        <p className="mt-2 text-pink-100">
          Choose your doctor and an available time slot.
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-6 max-w-2xl space-y-5 rounded-2xl bg-white p-5 shadow-sm sm:p-8"
      >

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
          <div className="rounded-xl bg-pink-50 p-4">
            <h2 className="font-bold text-[#3c1053]">
              {selectedDoctor.name}
            </h2>
            <p>{selectedDoctor.specialization}</p>
            <p className="mt-2 font-semibold text-[#ad5389]">
              Consultation Fee: ₹
              {Number(
                selectedDoctor.consultation_fee
              ).toFixed(2)}
            </p>
          </div>
        )}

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

        <label className="block">
          <span className="mb-2 block font-medium">
            Available Date
          </span>

          <select
            required
            disabled={!slots.length}
            value={date}
            className={inputClass}
            onChange={e => {
              setDate(e.target.value);
              setTime("");
            }}
          >
            <option value="">Choose a date</option>

            {slots.map(slot => (
              <option key={slot.date} value={slot.date}>
                {new Date(
                  `${slot.date}T12:00:00+05:30`
                ).toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  timeZone: "Asia/Kolkata"
                })}
              </option>
            ))}
          </select>
        </label>

        {date && (
          <section>
            <h2 className="mb-3 font-medium">
              Available Time Slots (IST)
            </h2>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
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
            Reason for Appointment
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

        <button
          type="submit"
          disabled={
            loading ||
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

      </form>
    </main>
  );
}
