import { lazy, Suspense } from "react";

import AdminDashboard from "./pages/AdminDashboard";
import DoctorManagement from "./pages/DoctorManagement";
import Reports from "./pages/Reports";
import AdminAppointments from "./pages/AdminAppointments";
import DoctorDashboard from "./pages/DoctorDashboard";
import WorkingHours from "./pages/WorkingHours";
import Prescriptions from "./pages/Prescriptions";
import { Link, Navigate, Routes, Route, useLocation } from "react-router-dom";

import Home from "./pages/Home";
import Doctors from "./pages/Doctors";
import Appointments from "./pages/Appointments";
import MyAppointments from "./pages/MyAppointments";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import ProtectedRoute from "./components/ProtectedRoutes";
import ClinicShell from "./components/ClinicShell";
import { useAuth } from "./hooks/useAuth";

const PasswordSettings = lazy(() => import("./pages/PasswordSettings"));
const RescheduleAppointment = lazy(() => import("./pages/RescheduleAppointment"));

function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user?.mustChangePassword && pathname !== "/set-password") {
    return <Navigate to="/set-password" replace />;
  }

  return (
    <ClinicShell>
      <Suspense fallback={<p role="status" className="p-8 text-center">Loading…</p>}>
        <Routes>

          <Route path="/" element={<Home />} />

          <Route path="/doctors" element={<Doctors />} />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />
          <Route path="/change-password" element={<ProtectedRoute><PasswordSettings /></ProtectedRoute>} />
          <Route path="/set-password" element={<ProtectedRoute>{
            user?.mustChangePassword ? <PasswordSettings setup /> : <Navigate to="/dashboard" replace />
          }</ProtectedRoute>} />
          <Route path="/my-appointments/:appointmentId/reschedule" element={
            <ProtectedRoute roles={["patient"]}><RescheduleAppointment /></ProtectedRoute>
          } />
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
              <main className="clinic-not-found">
                <strong>404</strong>
                <h1>We couldn’t find that page</h1>
                <p>The link may be wrong, or the page may have been removed.</p>
                <div>
                  <Link className="clinic-primary" to={user?.role === "patient" ? "/my-appointments" : user ? "/dashboard" : "/"}>{user?.role === "patient" ? "Go to my appointments" : user ? "Go to dashboard" : "Return home"}</Link>
                  <Link className="clinic-secondary" to="/doctors">Find a doctor</Link>
                </div>
              </main>
            }
          />

        </Routes>
      </Suspense>
    </ClinicShell>
  );
}

export default App;
