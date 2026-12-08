
import { Link } from "react-router-dom";
import {
  Users,
  CalendarDays,
  BarChart3,
  Stethoscope
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export default function AdminDashboard() {
  const { user } = useAuth();

  const modules = [
    {
      title: "Doctor Management",
      description: "Add doctors and manage active profiles.",
      path: "/admin/doctors",
      icon: Stethoscope
    },
    {
      title: "Monthly Reports",
      description: "View appointments, revenue and statistics.",
      path: "/admin/reports",
      icon: BarChart3
    },
    {
      title: "Doctor Directory",
      description: "Browse registered doctors.",
      path: "/doctors",
      icon: Users
    },
    {
      title: "Appointment Management",
      description: "Manage clinic appointments.",
      path: "/admin/appointments",
      icon: CalendarDays
    }
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-8 text-white">
        <p className="text-pink-100">
          ClinicCare Administration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Admin Dashboard
        </h1>

        <p className="mt-3">
          Welcome, {user?.name || user?.email}
        </p>
      </section>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {modules.map(item => (
          <Link
            key={item.path}
            to={item.path}
            className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm transition hover:shadow-lg"
          >
            <item.icon
              size={32}
              className="mb-4 text-[#ad5389]"
            />

            <h2 className="text-xl font-bold text-[#3c1053]">
              {item.title}
            </h2>

            <p className="mt-2 text-gray-500">
              {item.description}
            </p>

            <p className="mt-5 font-semibold text-[#ad5389]">
              Manage →
            </p>
          </Link>
        ))}
      </div>

    </main>
  );
}
