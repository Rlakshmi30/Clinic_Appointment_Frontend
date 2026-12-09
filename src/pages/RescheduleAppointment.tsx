import { ChevronLeft, Info } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { appointmentApi } from "../api/appointment.api";
import { getAvailableSlots } from "../api/availability.api";
import { useAuth } from "../hooks/useAuth";
import { useCurrentTime } from "../hooks/useCurrentTime";

const displayDay = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const formatDay = (date: string) => displayDay.format(new Date(date + "T12:00:00Z"));

export default function RescheduleAppointment() {
  const { appointmentId = "" } = useParams();
  const { accessToken, user } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const now = useCurrentTime();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const appointmentQuery = useQuery({
    queryKey: ["appointment", user?.id, appointmentId],
    queryFn: () => appointmentApi.getAppointment(appointmentId, accessToken!),
    enabled: Boolean(accessToken && appointmentId),
    retry: false,
  });
  const appointment = appointmentQuery.data;
  const doctorId = appointment?.doctor_id;
  const slots = useQuery({
    queryKey: ["slots", doctorId, user?.id],
    queryFn: () => getAvailableSlots(doctorId!, accessToken!),
    enabled: Boolean(doctorId && accessToken),
  });
  const currentDate = appointment?.appointments_date.slice(0, 10) ?? "";
  const currentTime = appointment?.appointments_time.slice(0, 5) ?? "";
  const eligible = appointment?.status === "BOOKED" &&
    Date.parse(currentDate + "T" + currentTime + ":00+05:30") - now >= 7_200_000;
  const times = slots.data?.find(day => day.date === date)?.times ?? [];

  async function confirm() {
    if (!eligible || !accessToken || !times.includes(time) || busy) return;
    setBusy(true);
    setError("");
    try {
      await appointmentApi.reschedule(appointmentId, { date, time: time.slice(0, 5), currentDate, currentTime }, accessToken);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["appointments"] }),
        client.invalidateQueries({ queryKey: ["appointment", user?.id, appointmentId] }),
        client.invalidateQueries({ queryKey: ["dashboard"] }),
        client.invalidateQueries({ queryKey: ["slots", doctorId] }),
      ]);
      navigate("/my-appointments", { replace: true, state: { message: "Appointment rescheduled successfully." } });
    } catch (err) {
      const response = axios.isAxiosError(err) ? err.response : undefined;
      setError(response?.data?.error?.message || response?.data?.message || "Unable to reschedule. Try again.");
      setTime("");
      if (response?.data?.error?.code === "APPOINTMENT_CHANGED") await appointmentQuery.refetch();
      await slots.refetch();
    } finally {
      setBusy(false);
    }
  }

  return <main>
    <Link className="clinic-back" to="/my-appointments"><ChevronLeft size={16} /> My appointments</Link>
    <header className="clinic-heading">
      <h1>Reschedule appointment</h1>
      {appointment && <p>{appointment.doctor_name} · {appointment.specialization} · Same doctor, new time</p>}
    </header>
    {appointmentQuery.isLoading && <p role="status">Loading appointment…</p>}
    {appointmentQuery.isError && <p role="alert">Unable to load this appointment. <button className="clinic-secondary ml-2" onClick={() => void appointmentQuery.refetch()}>Retry</button></p>}
    {appointment && !eligible && <p className="clinic-detail-card">Booked appointments can be rescheduled at least two hours before the visit.</p>}
    {appointment && eligible && <>
      <div className="clinic-reschedule-summary">
        <div className="clinic-detail-card"><small>Current time</small><strong>{formatDay(currentDate)} · {currentTime} IST</strong><span>Stays booked until you confirm a new time</span></div>
        <div className="clinic-detail-card"><small>New time</small><strong>{date && time ? formatDay(date) + " · " + time.slice(0, 5) + " IST" : "Choose a new time"}</strong></div>
      </div>
      <section className="clinic-booking-fields mt-4">
        <h2 className="text-lg font-bold">Pick a new date and time</h2>
        {slots.isLoading && <p role="status">Loading available times…</p>}
        {slots.isError && <button className="clinic-secondary justify-self-start" onClick={() => void slots.refetch()}>Retry loading times</button>}
        {slots.isSuccess && !slots.data.length && <p>No times are available.</p>}
        <div className="clinic-date-picker" role="group" aria-label="Available dates">
          {slots.data?.map(day => <button type="button" aria-pressed={date === day.date} key={day.date}
            onClick={() => { setDate(day.date); setTime(""); }}><strong>{formatDay(day.date)}</strong><span>{day.times.length} free</span></button>)}
        </div>
        {date && <div className="clinic-time-grid" role="group" aria-label="Available times in IST">
          {times.map(slot => <button type="button" className="clinic-secondary" key={slot} aria-pressed={time === slot} onClick={() => setTime(slot)}>{slot.slice(0, 5)}</button>)}
        </div>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="clinic-reschedule-actions">
          <p><Info size={16} /> Your current time stays booked if the new time becomes unavailable.</p>
          <Link className="clinic-secondary" to="/my-appointments">Keep current time</Link>
          <button type="button" className="clinic-primary" disabled={busy || !times.includes(time)} onClick={() => void confirm()}>{busy ? "Saving…" : "Confirm new time"}</button>
        </div>
      </section>
    </>}
  </main>;
}
