import { useRef, useState } from "react";

import {
  useQuery,
  useQueryClient
} from "@tanstack/react-query";

import {
  UploadCloud,
  FileText,
  Download,
  Trash2,
  Camera,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";

import axios from "axios";

import { useAuth } from "../hooks/useAuth";

import {
  prescriptionApi
} from "../api/prescription.api";

import type {
  Prescription,
  PrescriptionStatus
} from "../api/prescription.api";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf"
];

const DISCLAIMER =
  "AI-generated summary. May contain errors. Always check the original prescription.";

function StatusBadge({
  status
}: {
  status: PrescriptionStatus;
}) {
  const styles = {
    PENDING: "bg-yellow-100 text-yellow-800",
    PROCESSING: "bg-blue-100 text-blue-800",
    DONE: "bg-green-100 text-green-800",
    FAILED: "bg-red-100 text-red-800"
  };

  return (
    <span
      className={`inline-flex items-center gap-2
        rounded-full px-3 py-1 text-xs font-semibold
        ${styles[status]}`}
    >
      {status === "PENDING" && <Clock size={14} />}

      {status === "PROCESSING" && (
        <Loader2 size={14} className="animate-spin" />
      )}

      {status === "DONE" && (
        <CheckCircle size={14} />
      )}

      {status === "FAILED" && (
        <AlertCircle size={14} />
      )}

      {status}
    </span>
  );
}

export default function Prescriptions() {
  const { user, accessToken } = useAuth();
  const queryClient = useQueryClient();

  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");

  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState("");
  const [expandedId, setExpandedId] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useQuery({
    queryKey: ["prescriptions", user?.id],

    queryFn: () =>
      prescriptionApi.getAll(accessToken!),

    enabled: Boolean(accessToken && user),

    refetchInterval: query => {
      const records = query.state.data ?? [];

      return records.some(
        p =>
          p.status === "PENDING" ||
          p.status === "PROCESSING"
      )
        ? 5000
        : false;
    }
  });

  const prescriptions = query.data ?? [];

  function selectFile(selected?: File) {
    setError("");
    setMessage("");

    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFile(null);
      setError("Only JPG, PNG and PDF files are allowed.");
      return;
    }

    if (
      selected.size === 0 ||
      selected.size > MAX_FILE_SIZE
    ) {
      setFile(null);
      setError("File must be non-empty and at most 5 MB.");
      return;
    }

    setFile(selected);
  }

  async function uploadPrescription() {
    setError("");
    setMessage("");

    if (!file || !accessToken) {
      setError("Please select a prescription file.");
      return;
    }

    if (prescriptions.length >= 10) {
      setError("Maximum 10 prescriptions are allowed.");
      return;
    }

    setBusy(true);

    try {
      await prescriptionApi.upload(
        {
          file,
          title,
          prescriptionDate: date
        },
        accessToken
      );

      setMessage("Prescription uploaded successfully.");

      setFile(null);
      setTitle("");
      setDate("");

      if (fileRef.current) {
        fileRef.current.value = "";
      }

      if (cameraRef.current) {
        cameraRef.current.value = "";
      }

      await queryClient.invalidateQueries({
        queryKey: ["prescriptions", user?.id]
      });

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to upload prescription."
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  async function downloadPrescription(
    prescription: Prescription
  ) {
    if (!accessToken) return;

    setActionId(prescription.id);
    setError("");

    try {
      await prescriptionApi.download(
        prescription.id,
        prescription.original_filename,
        accessToken
      );
    } catch {
      setError("Unable to download prescription.");
    } finally {
      setActionId("");
    }
  }

  async function deletePrescription(
    prescription: Prescription
  ) {
    if (!accessToken) return;

    const confirmed = window.confirm(
      "Permanently delete this prescription? This may also remove it from linked appointments."
    );

    if (!confirmed) return;

    setActionId(prescription.id);
    setError("");
    setMessage("");

    try {
      await prescriptionApi.remove(
        prescription.id,
        accessToken
      );

      setMessage("Prescription deleted successfully.");

      if (expandedId === prescription.id) {
        setExpandedId("");
      }

      await queryClient.invalidateQueries({
        queryKey: ["prescriptions", user?.id]
      });

    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to delete prescription."
          : "Something went wrong."
      );
    } finally {
      setActionId("");
    }
  }

  const inputClass =
    "min-h-12 w-full rounded-xl border border-gray-300 p-3 text-base";

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      <section className="rounded-3xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] p-8 text-white">

        <h1 className="text-3xl font-bold">
          My Prescriptions
        </h1>

        <p className="mt-2">
          Upload and manage your medical prescriptions
          securely.
        </p>

        <div className="mt-5 inline-block rounded-xl bg-white/20 px-4 py-3">
          {prescriptions.length} / 10 prescriptions
        </div>

      </section>

      {message && (
        <p
          role="status"
          className="mt-5 rounded-xl bg-green-50 p-4 text-green-800"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 p-4 text-red-700"
        >
          {error}
        </p>
      )}

      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">

        <h2 className="mb-5 text-2xl font-bold text-[#3c1053]">
          Upload Prescription
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">

          <label>
            <span className="mb-2 block font-medium">
              Prescription Title (Optional)
            </span>

            <input
              value={title}
              maxLength={200}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Demo consultation"
              className={inputClass}
            />
          </label>

          <label>
            <span className="mb-2 block font-medium">
              Prescription Date (Optional)
            </span>

            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className={inputClass}
            />
          </label>

        </div>

        <div className="mt-5 rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50 p-6 text-center">

          <UploadCloud
            size={40}
            className="mx-auto mb-3 text-[#ad5389]"
          />

          <h3 className="font-semibold text-[#3c1053]">
            Select a prescription file
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            JPG, PNG or PDF — Maximum 5 MB
          </p>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            className="hidden"
            onChange={e =>
              selectFile(e.target.files?.[0])
            }
          />

          <input
            ref={cameraRef}
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            className="hidden"
            onChange={e =>
              selectFile(e.target.files?.[0])
            }
          />

          <div className="mt-5 flex flex-wrap justify-center gap-3">

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.value = "";
                  fileRef.current.click();
                }
              }}
              className="flex min-h-12 items-center gap-2 rounded-xl bg-[#3c1053] px-5 text-white"
            >
              <FileText size={18} />
              Choose File
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (cameraRef.current) {
                  cameraRef.current.value = "";
                  cameraRef.current.click();
                }
              }}
              className="flex min-h-12 items-center gap-2 rounded-xl border border-purple-300 bg-white px-5 text-purple-800"
            >
              <Camera size={18} />
              Take Photo
            </button>

          </div>

          {file && (
            <div className="mt-5 rounded-xl bg-white p-4">

              <p className="break-all font-semibold text-green-700">
                {file.name}
              </p>

              <p className="text-sm text-gray-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>

              <button
                disabled={busy}
                onClick={() => setFile(null)}
                className="mt-2 min-h-12 text-red-600"
              >
                Remove selected file
              </button>

            </div>
          )}

        </div>

        <button
          disabled={
            busy ||
            !file ||
            !query.isSuccess ||
            prescriptions.length >= 10
          }
          onClick={uploadPrescription}
          className="mt-5 min-h-12 w-full rounded-xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Uploading..." : "Upload Prescription"}
        </button>

      </section>

      <section className="mt-8">

        <h2 className="mb-5 text-2xl font-bold text-[#3c1053]">
          Uploaded Prescriptions
        </h2>

        {query.isLoading && (
          <p>Loading prescriptions...</p>
        )}

        {query.isError && (
          <button
            onClick={() => query.refetch()}
            className="min-h-12 text-red-600"
          >
            Unable to load prescriptions. Retry
          </button>
        )}

        {query.isSuccess && prescriptions.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center">

            <FileText
              size={40}
              className="mx-auto mb-4 text-gray-400"
            />

            <p className="font-semibold text-gray-600">
              No prescriptions uploaded yet.
            </p>

          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2">

          {prescriptions.map(prescription => (
            <article
              key={prescription.id}
              className="rounded-2xl bg-white p-6 shadow-sm"
            >

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div className="min-w-0">

                  <FileText
                    size={28}
                    className="mb-3 text-[#ad5389]"
                  />

                  <h3 className="break-words text-xl font-bold text-[#3c1053]">
                    {prescription.title ||
                      "Untitled Prescription"}
                  </h3>

                </div>

                <StatusBadge status={prescription.status} />

              </div>

              <p className="mt-3 break-all text-sm text-gray-500">
                {prescription.original_filename}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Size:{" "}
                {(prescription.file_size / 1024).toFixed(1)}
                {" KB"}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Prescription date:{" "}
                {prescription.prescription_date?.slice(0, 10)
                  || "Not provided"}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Uploaded:{" "}
                {new Date(
                  prescription.created_at
                ).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata"
                })}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">

                <button
                  disabled={Boolean(actionId)}
                  onClick={() =>
                    downloadPrescription(prescription)
                  }
                  className="flex min-h-12 items-center gap-2 rounded-xl bg-[#3c1053] px-4 text-white"
                >
                  <Download size={17} />
                  Original
                </button>

                <button
                  disabled={Boolean(actionId)}
                  onClick={() =>
                    deletePrescription(prescription)
                  }
                  className="flex min-h-12 items-center gap-2 rounded-xl border border-red-200 px-4 text-red-600"
                >
                  <Trash2 size={17} />
                  Delete
                </button>

              </div>

              <button
                onClick={() =>
                  setExpandedId(
                    expandedId === prescription.id
                      ? ""
                      : prescription.id
                  )
                }
                aria-expanded={
                  expandedId === prescription.id
                }
                className="mt-4 min-h-12 w-full rounded-xl bg-purple-50 font-semibold text-purple-800"
              >
                {expandedId === prescription.id
                  ? "Hide AI Summary"
                  : "View AI Summary"}
              </button>

              {expandedId === prescription.id && (
                <div className="mt-4 space-y-4 rounded-xl border border-purple-100 p-4">

                  <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                    {DISCLAIMER}
                  </p>

                  {prescription.status === "PENDING" && (
                    <p className="text-gray-600">
                      Waiting for AI processing.
                    </p>
                  )}

                  {prescription.status === "PROCESSING" && (
                    <p className="text-blue-700">
                      AI is extracting prescription information.
                    </p>
                  )}

                  {prescription.status === "FAILED" && (
                    <p className="text-red-600">
                      AI processing failed. The original
                      prescription is still available.
                    </p>
                  )}

                  {prescription.status === "DONE" &&
                    !prescription.ai_summary && (
                      <p>No summary available.</p>
                    )}

                  {prescription.status === "DONE" &&
                    prescription.ai_summary && (
                      <>

                        <p className="text-sm">
                          <strong>Recorded diagnosis:</strong>{" "}
                          {prescription.ai_summary.diagnosis ||
                            "Not readable"}
                        </p>

                        <p className="text-sm">
                          <strong>Doctor:</strong>{" "}
                          {prescription.ai_summary.doctorName ||
                            "Not readable"}
                        </p>

                        <p className="text-sm">
                          <strong>Recorded date:</strong>{" "}
                          {prescription.ai_summary.date ||
                            "Not readable"}
                        </p>

                        <h4 className="font-bold text-[#3c1053]">
                          Extracted Medicines
                        </h4>

                        <div className="space-y-3">

                          {(prescription.ai_summary.medicines || [])
                            .map((medicine, index) => (
                              <div
                                key={index}
                                className="rounded-xl bg-gray-50 p-3 text-sm"
                              >

                                <p className="font-semibold">
                                  {medicine.name || "Not readable"}
                                </p>

                                <p>
                                  Recorded dosage:{" "}
                                  {medicine.dosage || "Not readable"}
                                </p>

                                <p>
                                  Recorded frequency:{" "}
                                  {medicine.frequency || "Not readable"}
                                </p>

                                <p>
                                  Recorded duration:{" "}
                                  {medicine.duration || "Not readable"}
                                </p>

                              </div>
                            ))}

                        </div>

                        <p className="text-sm">
                          <strong>Recorded advice:</strong>{" "}
                          {prescription.ai_summary.advice ||
                            "Not readable"}
                        </p>

                      </>
                    )}

                </div>
              )}

            </article>
          ))}

        </div>

      </section>

    </main>
  );
}