import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { AuthLayout } from '../components/ClinicShell'
import axios from 'axios'

export default function Login() {

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const { login } = useAuth()
    const navigate = useNavigate()

    async function handleSubmit(event: FormEvent) {
        event.preventDefault()

        setError('')
        setLoading(true)

        try {
            await login({ email, password })

            navigate('/dashboard')

        } catch (err) {

            if (axios.isAxiosError(err)) {
                setError(
                    err.response?.data?.error?.message ||
                    'Unable to login. Please try again.'
                )
            } else {
                setError('Something went wrong.')
            }

        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthLayout>
            <div className="clinic-auth-form">
                <h1>Log in</h1>
                <p>Patients, doctors and clinic staff use the same login.</p>

                <form
                    onSubmit={handleSubmit}
                    className="mt-8 space-y-5"
                >

                    <div>
                        <label htmlFor="login-email">
                            Email
                        </label>

                        <input
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                            className="w-full rounded-xl border border-gray-300 p-3"
                        />
                    </div>

                    <div>
                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="clinic-password">
                            <input
                                id="login-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                            <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword(value => !value)}>
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="clinic-primary disabled:opacity-50"
                    >
                        {loading ? 'Logging in...' : 'Log in'}
                    </button>

                </form>

                <div className="clinic-auth-switch"><span>New patient?</span> <Link to="/register"><span className="clinic-auth-mobile-prefix">New patient? </span>Create an account</Link></div>
            </div>
        </AuthLayout>
    )
}