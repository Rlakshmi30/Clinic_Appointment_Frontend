import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
    Search,
    Stethoscope,
    BriefcaseMedical,
    IndianRupee,
    CalendarDays,
} from 'lucide-react'

import { useAuth } from '../hooks/useAuth'
import { doctorApi } from '../api/doctor.api'

export default function Doctors() {

    const { user, accessToken } = useAuth()
    const navigate = useNavigate()
    const [search, setSearch] = useState('')

    const { data: doctors = [], isLoading, isError, refetch } =
        useQuery({
            queryKey: ['doctors', user?.id],
            queryFn: () => doctorApi.getDoctors(accessToken!),
            enabled: Boolean(accessToken && user),
        })

    const filteredDoctors = doctors.filter((doctor) => {

        const query = search.toLowerCase().trim()

        return (
            doctor.name.toLowerCase().includes(query) ||
            doctor.specialization.toLowerCase().includes(query)
        )
    })

    if (!user || !accessToken) {
        return (
            <main className="p-16 text-center">

                <h1 className="text-3xl font-bold text-[#3c1053]">
                    Find Your Doctor
                </h1>

                <p className="mt-4 text-gray-600">
                    Please sign in to view our doctors.
                </p>

                <Link
                    to="/login"
                    className="mt-6 inline-block rounded-xl bg-[#ad5389] px-6 py-3 text-white"
                >
                    Sign In
                </Link>

            </main>
        )
    }

    if (isLoading) {
        return (
            <p className="p-16 text-center text-gray-500">
                Loading doctors...
            </p>
        )
    }

    if (isError) {
        return (
            <div className="p-16 text-center">

                <p className="text-red-600">
                    Unable to fetch doctors.
                </p>

                <button
                    onClick={() => refetch()}
                    className="mt-4 rounded-lg bg-[#ad5389] px-5 py-2 text-white"
                >
                    Try Again
                </button>

            </div>
        )
    }

    return (
        <main className="mx-auto max-w-7xl px-6 py-10">

            <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-10 text-white">

                <h1 className="text-4xl font-bold">
                    Find Your Doctor
                </h1>

                <p className="mt-3 text-pink-100">
                    Connect with our experienced medical specialists.
                </p>

            </section>

            <div className="my-8 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4">

                <Search className="text-gray-400" size={22} />

                <input
                    type="text"
                    placeholder="Search by name or specialization..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full outline-none"
                />

            </div>

            <p className="mb-6 text-gray-500">
                {filteredDoctors.length} doctor(s) found
            </p>

            <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">

                {filteredDoctors.map((doctor) => (

                    <article
                        key={doctor.id}
                        className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-lg"
                    >

                        <div className="mb-5 inline-flex rounded-full bg-pink-100 p-5">

                            <Stethoscope
                                size={32}
                                className="text-[#ad5389]"
                            />

                        </div>

                        <h2 className="text-xl font-bold text-[#3c1053]">
                            {doctor.name}
                        </h2>

                        <p className="mt-1 font-medium text-[#ad5389]">
                            {doctor.specialization}
                        </p>

                        <p className="mt-4 text-sm text-gray-500">
                            {doctor.bio || 'Medical specialist'}
                        </p>

                        <div className="mt-5 space-y-3">

                            <div className="flex items-center gap-2 text-gray-600">

                                <BriefcaseMedical size={18} />

                                {doctor.experience_years} years experience

                            </div>

                            <div className="flex items-center gap-2 font-semibold text-gray-800">

                                <IndianRupee size={18} />

                                {Number(doctor.consultation_fee).toFixed(2)}

                                <span className="text-sm font-normal text-gray-500">
                                    / consultation
                                </span>

                            </div>

                        </div>

                        {user.role === 'patient' && (

                            <button
                                onClick={() =>
                                    navigate(`/appointments?doctorId=${doctor.id}`)
                                }
                                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ad5389] py-3 font-medium text-white transition hover:bg-[#3c1053]"
                            >

                                <CalendarDays size={18} />

                                Book Appointment

                            </button>

                        )}

                    </article>

                ))}

            </section>

            {filteredDoctors.length === 0 && (
                <p className="py-12 text-center text-gray-500">
                    No doctors found.
                </p>
            )}

        </main>
    )
}