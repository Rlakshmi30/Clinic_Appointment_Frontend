import { useState } from "react"

function Appointments() {
    const [message, setMessage] = useState('')
    function handleSubmit(event: React.FormEvent<HTMLFormElement>){
        event.preventDefault()
        setMessage ('Appointment details submitted successfully!')
    }
    return (
        <main className = "mx-auto max-w-7xl px-6 py-16">
            <h2 className = "text-4xl font-bold text-gray-900">
                My Appointments
                </h2>

                <form
                onSubmit={handleSubmit}
                className="mt-8 max-w-xl space-y-5 rounded-xl bg-white p-8 shadow-sm"
                >
                    <div>
                        <label className="mb-2 block font-medium">Patient Name</label>
                        <input
                            type="text"
                            placeholder="Enter your name"
                            required
                            className="w-full rounded-lg border p-3"
                            />
                    </div>
                    <div>
                        <label className="mb-2 block font-medium">Select Doctor</label>
                        <select required className="w-full rounded-lg boreder p-3">
                            <option value="">Choose a doctor</option>
                            <option>General Physician</option>
                            <option>Dentist</option>
                            <option>Cardiologist</option>
                            <option>Dermatologist</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-2 block font-medium">Appointment Date</label>
                        <input
                        type="date"
                        required
                        className="w-full rounded-lg border p-3"
                        />
                    </div>
                       <div>
                        <label className="mb-2 block font-medium">Appointment Time</label>
                        <input
                        type="date"
                        required
                        className="w-full rounded-lg border p-3"
                        />
                    </div>
                    <button
                    type="submit"
                    className="w-full rounded-lg bg-[#ee9ca7] px-6 py-3 font-semibold text-white hover:opacity-90"
                    >
                        Book Appointment
                    </button>
                    {message && (
                        <p className="text-green-600">(message)</p>
                    )
                    }
                    </form>
                    </main>

    )
}
export default Appointments