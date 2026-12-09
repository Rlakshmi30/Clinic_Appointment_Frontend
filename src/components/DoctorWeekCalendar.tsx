import type { Appointment } from "../api/appointment.api";

const hourHeight = 88;
const dayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function minutes(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

export default function DoctorWeekCalendar({ today, appointments, onOpen }: {
  today: string;
  appointments: Appointment[];
  onOpen: (id: string) => void;
}) {
  const bookedMinutes = appointments.map(appointment => minutes(appointment.appointments_time));
  const start = Math.floor(Math.min(480, ...bookedMinutes) / 60);
  const end = Math.ceil((Math.max(1080, ...bookedMinutes) + 30) / 60);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    const quarters = new Map<number, Appointment[]>();
    for (const appointment of appointments) {
      if (appointment.appointments_date.slice(0, 10) !== key) continue;
      const quarter = Math.floor(minutes(appointment.appointments_time) / 15);
      const events = quarters.get(quarter);
      if (events) events.push(appointment);
      else quarters.set(quarter, [appointment]);
    }
    return { key, label: dayLabel.format(date), quarters };
  });
  const hours = Array.from({ length: end - start }, (_, index) => start + index);

  return (
    <section className="clinic-week-calendar" aria-label="Seven-day appointment calendar in IST">
      <div className="clinic-week-head" aria-hidden="true">
        <span>IST</span>
        {days.map(day => <strong key={day.key} className={day.key === today ? "clinic-week-today" : ""}>{day.label}</strong>)}
      </div>
      <div className="clinic-week-body" style={{ height: hours.length * hourHeight }}>
        <div className="clinic-week-hours" aria-hidden="true">
          {hours.map(hour => <span key={hour}>{String(hour).padStart(2, "0")}:00</span>)}
        </div>
        {days.map(day => (
          <div key={day.key} className="clinic-week-column" aria-label={day.label}>
            {[...day.quarters].map(([quarter, events]) => (
              <div key={quarter} className="clinic-week-event-group" style={{ top: (quarter / 4 - start) * hourHeight }}>
                {events.map(appointment => (
                  <button type="button" key={appointment.id} className={"clinic-week-event clinic-status--" + appointment.status.toLowerCase()}
                    title={appointment.patient_name || "Patient"}
                    aria-label={day.label + ", " + appointment.appointments_time.slice(0, 5) + ", " + (appointment.patient_name || "Patient") + ", " + appointment.status.replaceAll("_", " ")}
                    onClick={() => onOpen(appointment.id)}>
                    <strong>{appointment.appointments_time.slice(0, 5)}</strong> {appointment.patient_name || "Patient"}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
