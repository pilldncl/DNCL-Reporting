"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

interface Station {
  id: string;
  name: string;
  sort_order: number | null;
}

interface CountsFormProps {
  date: string;
  mode: "task" | "group";
  taskId: string | null;
  groupId: string | null;
  stations: Station[];
  groups: { id: string; name: string }[];
  tasks: { id: string; title: string }[];
  tasksInView: { id: string; title: string }[];
  stationPerson: Record<string, string>;
  countByKey: Record<string, number>;
}

export function CountsForm({
  date,
  mode,
  taskId,
  groupId,
  stations,
  groups,
  tasks,
  tasksInView,
  stationPerson,
  countByKey,
}: CountsFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [counts, setCounts] = useState<Record<string, number>>(() => ({ ...countByKey }));

  useEffect(() => {
    setCounts({ ...countByKey });
  }, [date, taskId, groupId, mode]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const setQuery = useCallback(
    (updates: { date?: string; mode?: string; task_id?: string; group_id?: string }) => {
      const p = new URLSearchParams(searchParams.toString());
      if (updates.date !== undefined) p.set("date", updates.date);
      if (updates.mode !== undefined) p.set("mode", updates.mode);
      if (updates.task_id !== undefined) {
        if (updates.task_id) p.set("task_id", updates.task_id);
        else p.delete("task_id");
      }
      if (updates.group_id !== undefined) {
        if (updates.group_id) p.set("group_id", updates.group_id);
        else p.delete("group_id");
      }
      router.push(`/dashboard/counts?${p.toString()}`);
    },
    [router, searchParams]
  );

  const getCount = (taskId: string, stationId: string) =>
    counts[`${taskId}:${stationId}`] ?? countByKey[`${taskId}:${stationId}`] ?? 0;

  const setCount = (taskId: string, stationId: string, value: number) => {
    const key = `${taskId}:${stationId}`;
    setCounts((prev) => ({ ...prev, [key]: value }));
  };

  const saveAll = async () => {
    setSaving(true);
    setMessage(null);
    const supabase = createClient();
    const entries = Object.entries(counts).filter(([, v]) => v !== undefined && Number.isFinite(v));
    for (const [key, value] of entries) {
      const [tId, sId] = key.split(":");
      if (!tId || !sId) continue;
      const count = Math.max(0, Math.floor(Number(value)));
      await supabase.from("task_daily_counts").upsert(
        { task_id: tId, date, station_id: sId, count, updated_at: new Date().toISOString() },
        { onConflict: "task_id,date,station_id" }
      );
    }
    setSaving(false);
    setMessage({ type: "success", text: "Saved." });
    router.refresh();
  };

  const saveRow = async (taskIdRow: string) => {
    setMessage(null);
    const supabase = createClient();
    for (const s of stations) {
      const value = getCount(taskIdRow, s.id);
      const count = Math.max(0, Math.floor(Number(value)));
      await supabase.from("task_daily_counts").upsert(
        {
          task_id: taskIdRow,
          date,
          station_id: s.id,
          count,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "task_id,date,station_id" }
      );
    }
    setMessage({ type: "success", text: "Row saved." });
    router.refresh();
  };

  const assignmentIncomplete = stations.length > 0 && stations.some((s) => !stationPerson[s.id]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <label className="mb-1 block text-xs text-gray-500">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setQuery({ date: e.target.value })}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">View by</label>
          <select
            value={mode}
            onChange={(e) => {
              const m = e.target.value as "task" | "group";
              setQuery({
                mode: m,
                task_id: m === "task" ? undefined : undefined,
                group_id: m === "group" ? undefined : undefined,
              });
            }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="task">By task</option>
            <option value="group">By group</option>
          </select>
        </div>
        {mode === "task" && (
          <div>
            <label className="mb-1 block text-xs text-gray-500">Task</label>
            <select
              value={taskId ?? ""}
              onChange={(e) => setQuery({ task_id: e.target.value || undefined })}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">Select task</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )}
        {mode === "group" && (
          <div>
            <label className="mb-1 block text-xs text-gray-500">Group</label>
            <select
              value={groupId ?? ""}
              onChange={(e) => setQuery({ group_id: e.target.value || undefined })}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">Select group</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {assignmentIncomplete && (
        <p className="text-sm text-amber-600 dark:text-amber-400">
          Some stations have no person assigned for this date.{" "}
          <Link href="/dashboard/assignment" className="underline">
            Set who&apos;s where
          </Link>
        </p>
      )}

      {stations.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
          <p className="text-gray-500 dark:text-gray-400">No stations defined. Add stations first.</p>
          <Link href="/dashboard/stations" className="mt-2 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400">
            Go to Stations
          </Link>
        </div>
      )}

      {stations.length > 0 && (mode === "group" ? !groupId : mode === "task" ? !taskId : true) && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {mode === "group" ? "Select a group to enter counts." : "Select a task to enter counts."}
        </p>
      )}

      {stations.length > 0 && tasksInView.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 font-medium">Task</th>
                  {stations.map((s) => (
                    <th key={s.id} className="px-4 py-3 font-medium">
                      {s.name}
                      {stationPerson[s.id] && (
                        <span className="ml-1 font-normal text-gray-500">
                          ({stationPerson[s.id]})
                        </span>
                      )}
                    </th>
                  ))}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {tasksInView.map((t) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{t.title}</td>
                    {stations.map((s) => (
                      <td key={s.id} className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          value={getCount(t.id, s.id)}
                          onChange={(e) =>
                            setCount(t.id, s.id, Math.max(0, parseInt(e.target.value, 10) || 0))
                          }
                          className="w-20 rounded border border-gray-300 bg-white px-2 py-1 text-right dark:border-gray-700 dark:bg-gray-900"
                        />
                      </td>
                    ))}
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => saveRow(t.id)}
                        className="text-sm text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Save row
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={saveAll}
              disabled={saving}
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save all"}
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
            <Link href="/dashboard/assignment" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
              Who&apos;s where
            </Link>
          </div>
        </>
      )}

      {stations.length > 0 && mode === "group" && !groups.length && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No task groups yet. <Link href="/dashboard/task-groups" className="text-blue-600 hover:underline dark:text-blue-400">Create a group</Link> to enter counts by group.
        </p>
      )}
    </div>
  );
}
