import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import axios from 'axios'

export default function Login() {

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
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
        <main className="flex min-h-[80vh] items-center justify-center bg-gradient-to-br from-[#fce4ec] to-[#ede7f6] px-4">

            <div className="w-full max-w-md rounded-3xl bg-white p-10 shadow-xl">

                <h1 className="text-center text-3xl font-bold text-[#ad5389]">
                    ClinicCare
                </h1>

                <h2 className="mt-4 text-center text-2xl font-semibold text-gray-800">
                    Welcome Back
                </h2>

                <p className="mt-2 text-center text-gray-500">
                    Sign in to manage your healthcare
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="mt-8 space-y-5"
                >

                    <div>
                        <label className="mb-2 block font-medium">
                            Email Address
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            autoComplete="email"
                            required
                            className="w-full rounded-xl border border-gray-300 p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                            className="w-full rounded-xl border border-gray-300 p-3"
                        />
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] py-3 font-semibold text-white disabled:opacity-50"
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                </form>

            </div>

        </main>
    )
}