
import { useState } from "react";
import type { FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Search } from "lucide-react";
import ClinicConfirm from "../components/ClinicConfirm";
import { initials } from "../utils/name";
import api from "../api/axios";
import { useAuth } from "../hooks/useAuth";

interface Doctor {
  id: string;
  name: string;
  email: string;
  specialization: string;
  consultation_fee: string;
  experience_years: number;
  slot_duration: number;
}

interface Specialization {
  id: string;
  name: string;
}

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  specialization: "",
  licenseNumber: "",
  consultationFee: 500,
  experienceYears: 0,
  slotDuration: 30,
  bio: ""
};

export default function DoctorManagement() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  const [deactivateTarget, setDeactivateTarget] = useState<Doctor | null>(null);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const headers = {
    Authorization: `Bearer ${accessToken}`
  };

  const doctorsQuery = useQuery({
    queryKey: ["admin-doctors", search, specialization, page],
    queryFn: async () => {
      const response = await api.get<{
        data: Doctor[];
        pagination: { totalPages: number };
      }>("/doctors", {
        headers,
        params: { search, specialization: specialization || undefined, page, limit: 20 }
      });

      return response.data;
    },
    enabled: Boolean(accessToken)
  });

  const specializationQuery = useQuery({
    queryKey: ["specializations"],
    queryFn: async () => {
      const response = await api.get<{
        data: Specialization[];
      }>("/doctors/specializations", { headers });

      return response.data.data;
    },
    enabled: Boolean(accessToken)
  });

  const doctors = doctorsQuery.data?.data ?? [];

  async function refreshDoctors() {
    await queryClient.invalidateQueries({
      queryKey: ["admin-doctors"]
    });

    await queryClient.invalidateQueries({
      queryKey: ["doctors"]
    });

    await queryClient.invalidateQueries({
      queryKey: ["slots"]
    });
  }

  async function createDoctor(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.post("/doctors", form, { headers });

      setMessage("Doctor created successfully.");
      setForm(initialForm);
      setShowForm(false);

      await refreshDoctors();

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to create doctor."
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(id: string) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.patch(
        `/doctors/${id}/deactivate`,
        {},
        { headers }
      );

      setMessage("Doctor deactivated successfully.");
      await refreshDoctors();

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to deactivate doctor."
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    { key: "name", label: "Full Name", type: "text" },
    { key: "email", label: "Email", type: "email" },
    { key: "password", label: "Temporary Password", type: "password" },
    { key: "phone", label: "Phone", type: "tel" },
    { key: "licenseNumber", label: "License Number", type: "text" },
    { key: "consultationFee", label: "Consultation Fee (₹)", type: "number" },
    { key: "experienceYears", label: "Experience (Years)", type: "number" }
  ] as const;

  const inputClass =
    "w-full min-h-12 rounded-xl border border-gray-300 p-3 text-base";

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      <header className="clinic-heading clinic-heading-actions">
        <div><h1>{showForm ? "Add a doctor" : "Doctors"}</h1><p>{showForm ? "Set up a doctor account for your clinic." : "Create and manage active doctor accounts."}</p></div>
        <button type="button" onClick={() => setShowForm(!showForm)} className={showForm ? "clinic-secondary" : "clinic-primary"}>
          {showForm ? "Back to doctors" : "+ Add doctor"}
        </button>
      </header>

      {message && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={createDoctor}
          className="clinic-admin-doctor-form mt-6 grid max-w-3xl gap-4 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2"
        >
          {fields.map(field => (
            <label key={field.key} className="block">
              <span className="mb-2 block font-medium">
                {field.label}
              </span>

              <input
                required
                type={field.type}
                value={form[field.key]}
                min={field.type === "number" ? 0 : undefined}
                minLength={field.key === "password" ? 8 : undefined}
                onChange={e => setForm(previous => ({
                  ...previous,
                  [field.key]:
                    field.type === "number"
                      ? Number(e.target.value)
                      : e.target.value
                }))}
                className={inputClass}
              />
            </label>
          ))}

          <label>
            <span className="mb-2 block font-medium">
              Specialization
            </span>

            <select
              required
              value={form.specialization}
              onChange={e => setForm({
                ...form,
                specialization: e.target.value
              })}
              className={inputClass}
            >
              <option value="">Select specialization</option>

              {specializationQuery.data?.map(spec => (
                <option key={spec.id} value={spec.name}>
                  {spec.name}
                </option>
              ))}
            </select>
          </label>

          {specializationQuery.isError && (
            <button
              type="button"
              onClick={() => specializationQuery.refetch()}
              className="text-red-600"
            >
              Retry loading specializations
            </button>
          )}

          <label>
            <span className="mb-2 block font-medium">
              Slot Duration
            </span>

            <select
              value={form.slotDuration}
              onChange={e => setForm({
                ...form,
                slotDuration: Number(e.target.value)
              })}
              className={inputClass}
            >
              {[15, 20, 30].map(duration => (
                <option key={duration} value={duration}>
                  {duration} minutes
                </option>
              ))}
            </select>
          </label>

          <label className="sm:col-span-2">
            <span className="mb-2 block font-medium">
              Biography
            </span>

            <textarea
              value={form.bio}
              maxLength={1000}
              onChange={e => setForm({
                ...form,
                bio: e.target.value
              })}
              className={inputClass}
            />
          </label>

          <div className="clinic-admin-form-actions sm:col-span-2">
            <button type="button" className="clinic-secondary" disabled={busy} onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="clinic-primary" disabled={busy}>{busy ? "Saving..." : "Create doctor"}</button>
          </div>
        </form>
      )}

      {!showForm && (
        <div className="clinic-admin-filters">
          <label><span>Search doctors</span>
            <span className="clinic-search">
              <Search size={16} />
              <input type="search" value={search} maxLength={100} placeholder="Search by name"
                onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </span>
          </label>
          <label><span>Specialization</span>
            <select value={specialization} onChange={e => { setSpecialization(e.target.value); setPage(1); }}>
              <option value="">All specializations</option>
              {specializationQuery.data?.map(spec => <option value={spec.name} key={spec.id}>{spec.name}</option>)}
            </select>
          </label>
          {(search || specialization) && (
            <button type="button" className="clinic-secondary" onClick={() => {
              setSearch(""); setSpecialization(""); setPage(1);
            }}>Clear filters</button>
          )}
        </div>
      )}

      {doctorsQuery.isLoading && <p>Loading doctors...</p>}

      {doctorsQuery.isError && (
        <button
          onClick={() => doctorsQuery.refetch()}
          className="text-red-600"
        >
          Unable to load doctors. Retry
        </button>
      )}

      {doctorsQuery.isSuccess && doctors.length === 0 && (
        <p>No active doctors found.</p>
      )}

      {!showForm && doctors.length > 0 && (
        <div className="clinic-table-card">
          <table className="clinic-admin-table">
            <thead><tr>
              <th scope="col">Doctor</th><th scope="col">Specialization</th><th scope="col">Experience</th>
              <th scope="col">Fee</th><th scope="col">Slot</th><th scope="col">Status</th><th scope="col">Actions</th>
            </tr></thead>
            <tbody>
              {doctors.map(doctor => (
                <tr key={doctor.id}>
                  <td><div className="clinic-doctor-identity">
                    <span className="clinic-avatar">{initials(doctor.name)}</span>
                    <div><strong>{doctor.name}</strong><p>{doctor.email}</p></div>
                  </div></td>
                  <td>{doctor.specialization}</td>
                  <td>{doctor.experience_years} yrs</td>
                  <td>₹{doctor.consultation_fee}</td>
                  <td>{doctor.slot_duration} min</td>
                  <td><span className="clinic-status clinic-status--active">Active</span></td>
                  <td><button onClick={() => setDeactivateTarget(doctor)} disabled={busy} className="clinic-danger">Deactivate</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!showForm && (page > 1 || (doctorsQuery.data?.pagination.totalPages ?? 0) > 1) && <div className="mt-6 flex items-center justify-center gap-4">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Previous
        </button>

        <span>Page {page}</span>

        <button
          disabled={page >= (doctorsQuery.data?.pagination.totalPages ?? 1)}
          onClick={() => setPage(p => p + 1)}
          className="min-h-12 rounded-xl border px-4 disabled:opacity-40"
        >
          Next
        </button>
      </div>}

      {deactivateTarget && (
        <ClinicConfirm title={"Deactivate " + deactivateTarget.name + "?"} confirmLabel="Deactivate doctor"
          cancelLabel="Keep active" onDismiss={() => setDeactivateTarget(null)}
          onConfirm={() => { setDeactivateTarget(null); void deactivate(deactivateTarget.id); }}>
          <p>Patients will no longer be able to book this doctor.</p>
        </ClinicConfirm>
      )}
    </main>
  );
}
