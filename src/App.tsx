import { Link, Routes, Route } from 'react-router-dom'

import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Appointments from './pages/Appointments'
import Login from './pages/Login'
import ProtectedRoute from './components/ProtectedRoutes'
import { useAuth } from './hooks/useAuth'
import Dashboard from './pages/Dashboard'

function App() {

    const { user, logout } = useAuth()

    return (
        <div className="flex min-h-screen flex-col bg-gray-50">

            <header className="bg-white shadow-sm">

                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">

                    <Link
                        to="/"
                        className="text-2xl font-bold text-[#ad5389]"
                    >
                        ClinicCare
                    </Link>

                    <nav className="flex flex-wrap items-center gap-6 font-medium text-gray-600">

                        <Link to="/">Home</Link>

                        <Link to="/doctors">Doctors</Link>

                        {user ? (
                            <>
                                <Link to="/dashboard">
                                    Dashboard
                                </Link>

                                {user.role === 'patient' && (
                                    <Link to="/appointments">
                                        Appointments
                                    </Link>
                                )}

                                <button
                                    onClick={logout}
                                    className="rounded-lg bg-[#ad5389] px-4 py-2 text-white"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <Link
                                to="/login"
                                className="rounded-lg bg-[#ad5389] px-4 py-2 text-white"
                            >
                                Login
                            </Link>
                        )}

                    </nav>

                </div>

            </header>

            <div className="flex-1">

                <Routes>

                    <Route path="/" element={<Home />} />

                    <Route
                        path="/doctors"
                        element={<Doctors />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/appointments"
                        element={
                            <ProtectedRoute roles={['patient']}>
                                <Appointments />
                            </ProtectedRoute>
                        }
                    />

                </Routes>

            </div>

            <footer className="bg-gray-900 py-6 text-center text-white">
                © 2026 ClinicCare. All rights reserved.
            </footer>

        </div>
    )
}

export default App