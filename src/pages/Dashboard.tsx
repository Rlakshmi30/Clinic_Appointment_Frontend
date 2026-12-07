import { useQuery } from '@tanstack/react-query'
import {
    CalendarDays,
    Clock,
    CheckCircle,
    CalendarCheck,
    XCircle,
    Users,
    Stethoscope,
} from 'lucide-react'

import { useAuth } from '../hooks/useAuth'
import { dashboardApi } from '../api/dashboard.api'

export default function Dashboard() {

    const { user, accessToken } = useAuth()

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['dashboard', user?.id, user?.role],
        queryFn: () => dashboardApi.getDashboard(accessToken!),
        enabled: Boolean(accessToken),
    })

    if (isLoading) {
        return (
            <div className="p-16 text-center text-gray-500">
                Loading dashboard...
            </div>
        )
    }

    if (isError || !data) {
        return (
            <div className="p-16 text-center">
                <p className="text-red-600">
                    Unable to load dashboard.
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

    const cards = [
        {
            title: 'Total Appointments',
            value: data.total_appointments,
            icon: CalendarDays,
            color: 'text-purple-600 bg-purple-100',
        },
        {
            title: 'Pending Appointments',
            value: data.pending_appointments,
            icon: Clock,
            color: 'text-orange-600 bg-orange-100',
        },
        {
            title: 'Confirmed Appointments',
            value: data.confirmed_appointments,
            icon: CalendarCheck,
            color: 'text-blue-600 bg-blue-100',
        },
        {
            title: 'Completed Appointments',
            value: data.completed_appointments,
            icon: CheckCircle,
            color: 'text-green-600 bg-green-100',
        },
        {
            title: 'Cancelled Appointments',
            value: data.cancelled_appointments,
            icon: XCircle,
            color: 'text-red-600 bg-red-100',
        },
    ]

    if (user?.role === 'admin') {
        cards.unshift(
            {
                title: 'Total Patients',
                value: data.total_patients ?? 0,
                icon: Users,
                color: 'text-pink-600 bg-pink-100',
            },
            {
                title: 'Total Doctors',
                value: data.total_doctors ?? 0,
                icon: Stethoscope,
                color: 'text-indigo-600 bg-indigo-100',
            }
        )
    }

    if (user?.role === 'doctor') {
        cards.unshift({
            title: "Today's Appointments",
            value: data.today_appointments ?? 0,
            icon: CalendarDays,
            color: 'text-pink-600 bg-pink-100',
        })
    }

    if (user?.role === 'patient') {
        cards.unshift({
            title: 'Upcoming Appointments',
            value: data.upcoming_appointments ?? 0,
            icon: CalendarDays,
            color: 'text-pink-600 bg-pink-100',
        })
    }

    return (
        <main className="mx-auto max-w-7xl px-6 py-10">

            <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-8 text-white shadow-lg">

                <p className="text-sm font-medium capitalize text-pink-100">
                    {user?.role} Dashboard
                </p>

                <h1 className="mt-3 text-3xl font-bold md:text-4xl">
                    Welcome, {user?.name || user?.email}
                </h1>

                <p className="mt-3 text-pink-100">
                    Here is your clinic activity overview.
                </p>

            </section>

            <h2 className="mb-6 mt-10 text-2xl font-bold text-gray-800">
                Dashboard Overview
            </h2>

            <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

                {cards.map((card) => {

                    const Icon = card.icon

                    return (
                        <div
                            key={card.title}
                            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md"
                        >

                            <div className={`inline-flex rounded-xl p-3 ${card.color}`}>
                                <Icon size={26} />
                            </div>

                            <p className="mt-5 font-medium text-gray-500">
                                {card.title}
                            </p>

                            <h3 className="mt-2 text-4xl font-bold text-gray-900">
                                {card.value}
                            </h3>

                        </div>
                    )
                })}

            </section>

        </main>
    )
}