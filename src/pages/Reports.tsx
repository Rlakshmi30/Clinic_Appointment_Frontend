
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../api/axios";
import { useAuth } from "../hooks/useAuth";

type ReportRow = Record<string, string | number | null>;

interface Report {
  summary: ReportRow;
  doctors: ReportRow[];
  topSpecializations: ReportRow[];
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ").replace(
    /\b\w/g,
    letter => letter.toUpperCase()
  );
}

function ReportTable({
  rows
}: {
  rows: ReportRow[];
}) {
  if (!rows.length) {
    return <p className="p-5 text-gray-500">No records found.</p>;
  }

  const columns = Object.keys(rows[0]).filter(
    key => key !== "id" && key !== "doctor_id"
  );

  const maxTotal = Math.max(1, ...rows.map(row => Number(row.total_appointments) || 0));
  const statuses = ["completed", "booked", "cancelled", "no_show"] as const;

  return (
    <div className="overflow-x-auto">
      <table className="clinic-report-table w-full text-left text-sm">
        <thead className="bg-purple-50 text-purple-900">
          <tr>
            {columns.map(column => (
              <th key={column} className="whitespace-nowrap p-4">
                {formatLabel(column)}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-gray-100">
              {columns.map(column => (
                <td key={column} data-label={formatLabel(column)} className="whitespace-nowrap p-4">
                  {column === "total_appointments" ? (
                    <div className="clinic-report-total">
                      <span>{row[column] ?? "—"}</span>
                      <span className="clinic-report-bar" aria-hidden="true">
                        {statuses.some(status => row[status] != null)
                          ? statuses.map(status => <span key={status} className={"clinic-report-bar-" + status} style={{ width: (Number(row[status]) || 0) * 100 / maxTotal + "%" }} />)
                          : <span className="clinic-report-bar-booked" style={{ width: (Number(row[column]) || 0) * 100 / maxTotal + "%" }} />}
                      </span>
                    </div>
                  ) : row[column] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Reports() {
  const { accessToken } = useAuth();

  const [month, setMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const query = useQuery({
    queryKey: ["monthly-report", month],
    queryFn: async () => {
      const response = await api.get<{ data: Report }>(
        "/reports/monthly",
        {
          params: { month },
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      return response.data.data;
    },
    enabled: Boolean(accessToken && month)
  });

  const report = query.data;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">

      <header className="clinic-heading clinic-heading-actions">
        <div><h1>Reports</h1><p>Clinic activity and appointment statistics.</p></div>
        <label>
          <span className="sr-only">Report month</span>
          <input type="month" value={month} onChange={event => setMonth(event.target.value)}
            className="min-h-11 rounded-xl border bg-white px-3" />
        </label>
      </header>

      {query.isLoading && <p>Loading report...</p>}

      {query.isError && (
        <button
          onClick={() => query.refetch()}
          className="text-red-600"
        >
          Unable to load report. Retry
        </button>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Object.entries(report.summary).map(([key, value]) => (
              <article
                key={key}
                className="rounded-2xl bg-white p-5 shadow-sm"
              >
                <p className="text-sm text-gray-500">
                  {formatLabel(key)}
                </p>

                <p className="mt-2 text-2xl font-bold text-[#3c1053]">
                  {key.includes("revenue") ? "₹" : ""}
                  {value ?? 0}
                  {key.includes("rate") ? "%" : ""}
                </p>
              </article>
            ))}
          </div>

          <section className="mt-8 rounded-2xl bg-white shadow-sm">
            <h2 className="p-5 text-xl font-bold text-[#3c1053]">
              Doctor Performance
            </h2>

            <ReportTable rows={report.doctors ?? []} />
          </section>

          <section className="mt-8 rounded-2xl bg-white shadow-sm">
            <h2 className="p-5 text-xl font-bold text-[#3c1053]">
              Top Specializations
            </h2>

            <ReportTable rows={report.topSpecializations ?? []} />
          </section>
        </>
      )}

    </main>
  );
}
