
import { useState } from "react";
import type { FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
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

  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const headers = {
    Authorization: `Bearer ${accessToken}`
  };

  const doctorsQuery = useQuery({
    queryKey: ["admin-doctors", search, page],
    queryFn: async () => {
      const response = await api.get<{
        data: Doctor[];
        pagination: { totalPages: number };
      }>("/doctors", {
        headers,
        params: { search, page, limit: 20 }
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
    if (!window.confirm("Deactivate this doctor?")) return;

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

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-7 text-white">
        <h1 className="text-3xl font-bold">
          Doctor Management
        </h1>

        <button
          onClick={() => setShowForm(!showForm)}
          className="mt-5 min-h-12 rounded-xl bg-white px-5 font-semibold text-purple-900"
        >
          {showForm ? "Close Form" : "+ Add Doctor"}
        </button>
      </section>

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
          className="mt-6 grid gap-4 rounded-2xl bg-white p-6 sm:grid-cols-2"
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

          <button
            disabled={busy}
            className="min-h-12 rounded-xl bg-[#3c1053] font-semibold text-white sm:col-span-2"
          >
            {busy ? "Saving..." : "Create Doctor"}
          </button>
        </form>
      )}

      <input
        aria-label="Search doctors"
        placeholder="Search doctors..."
        value={search}
        onChange={e => {
          setSearch(e.target.value);
          setPage(1);
        }}
        className={`${inputClass} my-6 bg-white`}
      />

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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {doctors.map(doctor => (
          <article
            key={doctor.id}
            className="rounded-2xl bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-bold text-[#3c1053]">
              {doctor.name}
            </h2>

            <p className="mt-2 text-[#ad5389]">
              {doctor.specialization}
            </p>

            <p className="mt-3">
              Experience: {doctor.experience_years} years
            </p>

            <p>Fee: ₹{doctor.consultation_fee}</p>
            <p>Slot: {doctor.slot_duration} minutes</p>

            <button
              disabled={busy}
              onClick={() => deactivate(doctor.id)}
              className="mt-5 min-h-12 w-full rounded-xl border border-red-200 font-medium text-red-600"
            >
              Deactivate Doctor
            </button>
          </article>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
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
      </div>

    </main>
  );
}
