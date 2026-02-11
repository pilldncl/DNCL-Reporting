"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

interface Station {
  id: string;
  name: string;
  sort_order: number | null;
}

interface PersonOption {
  id: string;
  name: string;
}

interface AssignmentFormProps {
  stations: Station[];
  people: PersonOption[];
}

export function AssignmentForm({ stations, people }: AssignmentFormProps) {
  const router = useRouter();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadAssignments = useCallback(async () => {
    if (!date) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("station_assignments")
      .select("station_id, person_id")
      .eq("date", date);
    const map: Record<string, string> = {};
    data?.forEach((r) => {
      if (r.person_id) map[r.station_id] = r.person_id;
    });
    setAssignments(map);
    setLoading(false);
  }, [date]);

  useEffect(() => {
    setLoading(true);
    loadAssignments();
  }, [loadAssignments]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    const supabase = createClient();
    for (const station of stations) {
      const personId = assignments[station.id]?.trim() || null;
      if (personId) {
        await supabase.from("station_assignments").upsert(
          { date, station_id: station.id, person_id: personId },
          { onConflict: "date,station_id" }
        );
      } else {
        await supabase
          .from("station_assignments")
          .delete()
          .eq("date", date)
          .eq("station_id", station.id);
      }
    }
    setSaving(false);
    setMessage({ type: "success", text: "Saved." });
    router.refresh();
  }

  if (!stations.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
        <p className="text-gray-500 dark:text-gray-400">No stations defined. Add stations first.</p>
        <Link
          href="/dashboard/stations"
          className="mt-2 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Go to Stations
        </Link>
      </div>
    );
  }

  if (!people.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
        <p className="text-gray-500 dark:text-gray-400">No people yet. Add people (no account needed) first.</p>
        <Link
          href="/dashboard/people"
          className="mt-2 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Go to People
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <label className="mb-1 block text-xs text-gray-500">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
      </div>
      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 font-medium">Station</th>
                <th className="px-4 py-3 font-medium">Person</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="px-4 py-3">{s.name}</td>
                  <td className="px-4 py-3">
                    <select
                      value={assignments[s.id] ?? ""}
                      onChange={(e) =>
                        setAssignments((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      className="w-full max-w-xs rounded-md border border-gray-300 bg-white px-2 py-1.5 dark:border-gray-700 dark:bg-gray-900"
                    >
                      <option value="">—</option>
                      {people.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {message && (
          <span
            className={
              message.type === "success"
                ? "text-sm text-green-600 dark:text-green-400"
                : "text-sm text-red-600 dark:text-red-400"
            }
          >
            {message.text}
          </span>
        )}
        <Link href="/dashboard/people" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
          People
        </Link>
        <Link
          href="/dashboard/counts"
          className="text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Go to Daily counts
        </Link>
      </div>
    </div>
  );
}
