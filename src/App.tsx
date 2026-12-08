
import AdminDashboard from "./pages/AdminDashboard";
import DoctorManagement from "./pages/DoctorManagement";
import Reports from "./pages/Reports";
import AdminAppointments from "./pages/AdminAppointments";
import DoctorDashboard from "./pages/DoctorDashboard";
import WorkingHours from "./pages/WorkingHours";
import Prescriptions from "./pages/Prescriptions";
import { Link, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Doctors from "./pages/Doctors";
import Appointments from "./pages/Appointments";
import MyAppointments from "./pages/MyAppointments";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import ProtectedRoute from "./components/ProtectedRoutes";
import { useAuth } from "./hooks/useAuth";

function App() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">

      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">

          <Link
            to="/"
            className="text-2xl font-bold text-[#ad5389]"
          >
            ClinicCare
          </Link>

          <nav className="flex flex-wrap items-center gap-4 font-medium text-gray-600">

            <Link to="/">Home</Link>
            <Link to="/doctors">Doctors</Link>

            {user ? (
              <>
                <Link to="/dashboard">
                  Dashboard
                </Link>

                {user.role === "doctor" && (
                  <Link to="/working-hours">
                    Schedule & Leaves
                  </Link>
                )}

                {user.role === "patient" && (
                  <>
                    <Link to="/appointments">
                      Book Appointment
                    </Link>

                    <Link to="/my-appointments">
                      My Appointments
                    </Link>

                    <Link to="/prescriptions">
                      My Prescriptions
                    </Link>
                  </>
                )}

                <button
                  onClick={logout}
                  className="min-h-12 rounded-xl bg-[#ad5389] px-5 text-white"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/register">
                  Register
                </Link>

                <Link
                  to="/login"
                  className="rounded-xl bg-[#ad5389] px-5 py-3 text-white"
                >
                  Login
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <div className="flex-1">
        <Routes>

          <Route path="/" element={<Home />} />

          <Route path="/doctors" element={<Doctors />} />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />
          <Route
            path="/prescriptions"
            element={
              <ProtectedRoute roles={["patient"]}>
                <Prescriptions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                {user?.role === "doctor" ? (
                  <DoctorDashboard />
                ) : user?.role === "admin" ? (
                  <AdminDashboard />
                ) : (
                  <Dashboard />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/appointments"
            element={
              <ProtectedRoute roles={["patient"]}>
                <Appointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute roles={["patient"]}>
                <MyAppointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/working-hours"
            element={
              <ProtectedRoute roles={["doctor"]}>
                <WorkingHours />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/doctors"
            element={
              <ProtectedRoute roles={["admin"]}>
                <DoctorManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute roles={["admin"]}>
                <Reports />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/appointments"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminAppointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <main className="p-12 text-center">
                <h1 className="text-3xl font-bold">
                  Page Not Found
                </h1>

                <Link
                  to="/"
                  className="mt-4 inline-block text-purple-700 underline"
                >
                  Return Home
                </Link>
              </main>
            }
          />

        </Routes>
      </div>

      <footer className="bg-gray-900 py-6 text-center text-white">
        © 2026 ClinicCare. All rights reserved.
      </footer>

    </div>
  );
}

export default App;
