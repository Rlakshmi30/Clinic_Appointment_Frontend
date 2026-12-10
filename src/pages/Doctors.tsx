import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search } from "lucide-react"
import { initials } from "../utils/name"

import { useAuth } from '../hooks/useAuth'
import { doctorApi } from '../api/doctor.api'

export default function Doctors() {

    const { user, accessToken } = useAuth()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const search = (searchParams.get('search') ?? '').slice(0, 100)
    const specialization = (searchParams.get('specialization') ?? '').slice(0, 100)

    const allowedSorts = [
        'name', 'fee_asc', 'fee_desc',
        'experience_asc', 'experience_desc'
    ]

    const requestedSort = searchParams.get('sort') ?? 'name'
    const sort = allowedSorts.includes(requestedSort)
        ? requestedSort : 'name'

    const requestedPage = Number(searchParams.get('page') ?? '1')
    const page = Number.isSafeInteger(requestedPage)
        && requestedPage > 0
        && requestedPage <= 100000
        ? requestedPage : 1

    function updateFilter(key: string, value: string) {
        const params = new URLSearchParams(searchParams)

        if (value) {
            params.set(key, value)
        } else {
            params.delete(key)
        }

        params.delete('page')
        setSearchParams(params, { replace: true })
    }

    function changePage(nextPage: number) {
        const params = new URLSearchParams(searchParams)
        params.set('page', String(Math.max(1, nextPage)))
        setSearchParams(params)
    }

    function clearFilters() {
        const params = new URLSearchParams(searchParams)
        for (const key of ['search', 'specialization', 'sort', 'page']) {
            params.delete(key)
        }
        setSearchParams(params)
    }

    const { data, isLoading, isError, refetch } =
        useQuery({
            queryKey: [
                'doctors', user?.id, search,
                specialization, sort, page
            ],
            queryFn: () => doctorApi.getFilteredDoctors(
                accessToken!,
                {
                    search: search.trim() || undefined,
                    specialization: specialization.trim() || undefined,
                    sort,
                    page,
                    limit: 9,
                }
            ),
            enabled: Boolean(accessToken && user),
        })


    const specializationsQuery = useQuery({
        queryKey: ['specializations', user?.id],
        queryFn: () => doctorApi.getSpecializations(accessToken!),
        enabled: Boolean(accessToken && user),
    })

    const specializations = specializationsQuery.data ?? []

    const filteredDoctors = data?.data ?? []
    const totalPages = data?.pagination.totalPages ?? 0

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

    return (
        <main className="mx-auto max-w-7xl px-6 py-10">

            <header className="clinic-heading">
                <h1>Find a doctor</h1>
                <p>Pick a doctor to see their free slots.</p>
            </header>

            <div className="clinic-doctor-filters">
                <label>
                    Search by name
                    <span className="clinic-search">
                        <Search size={16} />
                        <input type="search" placeholder="Search doctors" value={search} maxLength={100}
                            onChange={event => { updateFilter('search', event.target.value) }} />
                    </span>
                </label>
                <label>
                    Specialization
                    <select
                        value={specialization}
                        disabled={specializationsQuery.isLoading || specializationsQuery.isError}
                        onChange={event => updateFilter('specialization', event.target.value)}
                    >
                        <option value="">
                            {specializationsQuery.isLoading
                                ? "Loading specializations..."
                                : "All specializations"}
                        </option>
                        {specialization && !specializations.some(spec => spec.name === specialization) && (
                            <option value={specialization}>{specialization}</option>
                        )}
                        {specializations.map(spec => (
                            <option key={spec.id} value={spec.name}>
                                {spec.name}
                            </option>
                        ))}
                    </select>
                    {specializationsQuery.isError && (
                        <button type="button" onClick={() => specializationsQuery.refetch()}
                            className="text-sm text-red-600">
                            Unable to load specializations. Retry
                        </button>
                    )}
                </label>
                <label>
                    Sort by
                    <select value={sort} onChange={event => { updateFilter('sort', event.target.value) }}>
                        <option value="name">Name (A–Z)</option>
                        <option value="fee_asc">Fee (low to high)</option>
                        <option value="fee_desc">Fee (high to low)</option>
                        <option value="experience_desc">Most experienced</option>
                        <option value="experience_asc">Least experienced</option>
                    </select>
                </label>
                {(search || specialization || sort !== "name") && (
                    <button type="button" className="clinic-secondary" onClick={() => {
                        clearFilters()
                    }}>Clear filters</button>
                )}
            </div>

            {isLoading && (
                <p className="py-8 text-center text-gray-500">
                    Loading doctors...
                </p>
            )}

            {isError && (
                <div className="py-8 text-center text-red-600">
                    Unable to fetch doctors.
                    <button
                        onClick={() => refetch()}
                        className="ml-3 underline"
                    >
                        Try Again
                    </button>
                </div>
            )}

            <p className="clinic-results">Showing {filteredDoctors.length} of {data?.pagination.total ?? 0} doctors</p>
            <section className="clinic-doctor-grid">
                {filteredDoctors.map(doctor => (
                    <article className="clinic-doctor-card" key={doctor.id}>
                        <div className="clinic-doctor-identity">
                            <span className="clinic-avatar">{initials(doctor.name)}</span>
                            <div>
                                <h2>{doctor.name}</h2>
                                <p>{doctor.specialization} · {doctor.experience_years} years experience</p>
                            </div>
                        </div>
                        {doctor.bio && <p className="clinic-doctor-bio">{doctor.bio}</p>}
                        <div className="clinic-doctor-fee">
                            <strong>₹{Number(doctor.consultation_fee).toLocaleString("en-IN")}</strong><span> / visit</span>
                        </div>
                        {user.role === "patient" && (
                            <button className="clinic-primary" onClick={() => navigate("/appointments?doctorId=" + doctor.id)}>
                                See free slots
                            </button>
                        )}
                    </article>
                ))}
            </section>

            {!isLoading && !isError && filteredDoctors.length === 0 && (
                <p className="py-12 text-center text-gray-500">
                    No doctors found.
                </p>
            )}

            {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-4">
                    <button
                        disabled={page <= 1 || isLoading}
                        onClick={() => changePage(page - 1)}
                        className="rounded-xl bg-[#ad5389] px-5 py-3 text-white disabled:opacity-40"
                    >
                        Previous
                    </button>

                    <span>Page {page} of {totalPages}</span>

                    <button
                        disabled={page >= totalPages || isLoading}
                        onClick={() => changePage(page + 1)}
                        className="rounded-xl bg-[#ad5389] px-5 py-3 text-white disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            )}

        </main>
    )
}
