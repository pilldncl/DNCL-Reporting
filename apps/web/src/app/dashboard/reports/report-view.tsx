"use client";

import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280"];

interface EntryRow {
  id: string;
  task_id: string | null;
  note: string;
  entry_type: string;
  started_at: string;
  duration_minutes: number | null;
}

interface ReportViewProps {
  period: string;
  dateFrom: string;
  dateTo: string;
  entries: EntryRow[];
  taskMap: Map<string, string>;
  totalMinutes: number;
  byType: Record<string, { count: number; minutes: number }>;
}

export function ReportView({
  period,
  dateFrom,
  dateTo,
  entries,
  taskMap,
  totalMinutes,
  byType,
}: ReportViewProps) {
  const chartData = Object.entries(byType).map(([type, v]) => ({
    name: type,
    count: v.count,
    minutes: v.minutes,
  }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-2">
          {(["daily", "weekly", "monthly"] as const).map((p) => (
            <Link
              key={p}
              href={`/dashboard/reports?period=${p}`}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                period === p
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Link>
          ))}
        </div>
        <span className="text-sm text-gray-500">
          {dateFrom} → {dateTo}
        </span>
        <Link
          href={`/dashboard/reports/export?from=${dateFrom}&to=${dateTo}`}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700"
        >
          Export CSV
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
          <h2 className="mb-2 font-medium">Summary</h2>
          <p className="text-2xl font-semibold">{entries.length} entries</p>
          <p className="text-sm text-gray-500">
            {totalMinutes} minutes total
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
          <h2 className="mb-2 font-medium">By type</h2>
          <ul className="space-y-1 text-sm">
            {Object.entries(byType).map(([type, v]) => (
              <li key={type}>
                <span className="font-medium">{type}</span>: {v.count} entries, {v.minutes} min
              </li>
            ))}
            {Object.keys(byType).length === 0 && (
              <li className="text-gray-500">No data in range.</li>
            )}
          </ul>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
          <h2 className="mb-3 font-medium">Time by type (minutes)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="minutes" radius={4}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        <h2 className="border-b bg-gray-50 px-4 py-2 font-medium dark:bg-gray-900">
          Recent entries
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-2 font-medium">Time</th>
              <th className="px-4 py-2 font-medium">Note</th>
              <th className="px-4 py-2 font-medium">Task</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Min</th>
            </tr>
          </thead>
          <tbody>
            {entries.slice(0, 20).map((e) => (
              <tr key={e.id} className="border-b last:border-0">
                <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                  {new Date(e.started_at).toLocaleString()}
                </td>
                <td className="px-4 py-2 max-w-xs truncate">{e.note}</td>
                <td className="px-4 py-2">
                  {e.task_id ? taskMap.get(e.task_id) ?? "—" : "—"}
                </td>
                <td className="px-4 py-2">{e.entry_type}</td>
                <td className="px-4 py-2">{e.duration_minutes ?? "—"}</td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                  No entries in this range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
