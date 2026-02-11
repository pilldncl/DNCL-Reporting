"use client";

import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { EntryType } from "@/lib/types";

const schema = z.object({
  note: z.string().min(1, "Note required"),
  task_id: z.string().optional(),
  entry_type: z.enum(["meeting", "coding", "review", "admin", "support", "other"]),
  duration_minutes: z.preprocess(
    (v) => (v === "" || v == null ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
});

type FormData = z.infer<typeof schema>;

interface GroupWithTasks {
  id: string;
  name: string;
  tasks: { id: string; title: string }[];
}

interface QuickAddFormProps {
  workspaceId: string;
  tasks: { id: string; title: string }[];
  groupsWithTasks: GroupWithTasks[];
  people: { id: string; name: string }[];
  stations: { id: string; name: string }[];
}

export function QuickAddForm({ workspaceId, tasks, groupsWithTasks, people, stations }: QuickAddFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"task" | "group" | "slip">("task");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [slipPersonId, setSlipPersonId] = useState<string>("");
  const [slipStationId, setSlipStationId] = useState<string>("");
  const [slipGroupId, setSlipGroupId] = useState<string>("");
  const [slipDate, setSlipDate] = useState(() => new Date().toISOString().slice(0, 10));
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { entry_type: "coding" },
  });

  const selectedGroup = groupsWithTasks.find((g) => g.id === selectedGroupId);

  async function onSubmit(data: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("work_entries").insert({
      workspace_id: workspaceId,
      task_id: data.task_id || null,
      user_id: user.id,
      note: data.note,
      entry_type: data.entry_type as EntryType,
      duration_minutes: data.duration_minutes ?? null,
      source: "web",
    });
    if (error) {
      setError("root", { message: error.message });
      return;
    }
    reset({ note: "", task_id: undefined, duration_minutes: undefined });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
        <h2 className="mb-3 text-sm font-medium">Quick add</h2>
        <div className="mb-3 flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="quick-add-mode"
              checked={mode === "task"}
              onChange={() => setMode("task")}
              className="rounded"
            />
            <span className="text-sm">By task</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="quick-add-mode"
              checked={mode === "group"}
              onChange={() => setMode("group")}
              className="rounded"
            />
            <span className="text-sm">By group</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="quick-add-mode"
              checked={mode === "slip"}
              onChange={() => setMode("slip")}
              className="rounded"
            />
            <span className="text-sm">Slip by person</span>
          </label>
        </div>
        {mode === "task" && (
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label htmlFor="note" className="mb-1 block text-xs text-gray-500">
                What did you do?
              </label>
              <input
                id="note"
                {...register("note")}
                placeholder="Short note…"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
              {errors.note && (
                <p className="mt-1 text-xs text-red-600">{errors.note.message}</p>
              )}
            </div>
            <div className="w-40">
              <label htmlFor="task_id" className="mb-1 block text-xs text-gray-500">
                Task
              </label>
              <select
                id="task_id"
                {...register("task_id")}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="">— None —</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-32">
              <label htmlFor="entry_type" className="mb-1 block text-xs text-gray-500">
                Operation type
              </label>
              <select
                id="entry_type"
                {...register("entry_type")}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="coding">Coding</option>
                <option value="meeting">Meeting</option>
                <option value="review">Review</option>
                <option value="admin">Admin</option>
                <option value="support">Support</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="w-24">
              <label htmlFor="duration_minutes" className="mb-1 block text-xs text-gray-500">
                Min
              </label>
              <input
                id="duration_minutes"
                type="number"
                min={0}
                {...register("duration_minutes")}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
            {errors.root && (
              <p className="w-full text-sm text-red-600">{errors.root.message}</p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? "Adding…" : "Add"}
            </button>
          </form>
        )}
        {mode === "group" && (
          <div className="space-y-3">
            <div className="w-56">
              <label htmlFor="group_id" className="mb-1 block text-xs text-gray-500">
                Group
              </label>
              <select
                id="group_id"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="">Select group</option>
                {groupsWithTasks.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            {selectedGroup && selectedGroup.tasks.length > 0 && (
              <QuickAddByGroup
                workspaceId={workspaceId}
                groupName={selectedGroup.name}
                tasks={selectedGroup.tasks}
              />
            )}
            {selectedGroup && selectedGroup.tasks.length === 0 && (
              <p className="text-sm text-gray-500">This group has no tasks. Add tasks from Task groups.</p>
            )}
            {mode === "group" && !selectedGroupId && groupsWithTasks.length === 0 && (
              <p className="text-sm text-gray-500">No task groups. Create one from Task groups to add entries by group.</p>
            )}
          </div>
        )}
        {mode === "slip" && (
          <SlipByPersonForm
            workspaceId={workspaceId}
            people={people}
            stations={stations}
            groupsWithTasks={groupsWithTasks}
            slipPersonId={slipPersonId}
            setSlipPersonId={setSlipPersonId}
            slipStationId={slipStationId}
            setSlipStationId={setSlipStationId}
            slipGroupId={slipGroupId}
            setSlipGroupId={setSlipGroupId}
            slipDate={slipDate}
            setSlipDate={setSlipDate}
          />
        )}
      </div>
    </div>
  );
}

function SlipByPersonForm({
  workspaceId,
  people,
  stations,
  groupsWithTasks,
  slipPersonId,
  setSlipPersonId,
  slipStationId,
  setSlipStationId,
  slipGroupId,
  setSlipGroupId,
  slipDate,
  setSlipDate,
}: {
  workspaceId: string;
  people: { id: string; name: string }[];
  stations: { id: string; name: string }[];
  groupsWithTasks: GroupWithTasks[];
  slipPersonId: string;
  setSlipPersonId: (v: string) => void;
  slipStationId: string;
  setSlipStationId: (v: string) => void;
  slipGroupId: string;
  setSlipGroupId: (v: string) => void;
  slipDate: string;
  setSlipDate: (v: string) => void;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Record<string, { note: string; type: EntryType; qty: string }>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const entryTypes: EntryType[] = ["meeting", "coding", "review", "admin", "support", "other"];
  const selectedGroup = groupsWithTasks.find((g) => g.id === slipGroupId);
  const slipTasks = selectedGroup?.tasks ?? [];

  async function saveSlip() {
    if (!slipPersonId) {
      setMessage({ type: "error", text: "Select a person." });
      return;
    }
    if (!slipTasks.length) {
      setMessage({ type: "error", text: "Select a group with tasks." });
      return;
    }
    const toInsert: { task_id: string; note: string; type: EntryType; qty: number }[] = [];
    for (const t of slipTasks) {
      const row = rows[t.id];
      const qty = row?.qty != null && row.qty !== "" ? Math.max(0, parseInt(String(row.qty), 10) || 0) : 0;
      if (qty > 0) {
        toInsert.push({
          task_id: t.id,
          note: (row?.note ?? "").trim(),
          type: (row?.type ?? "coding") as EntryType,
          qty,
        });
      }
    }
    if (toInsert.length === 0) {
      setMessage({ type: "error", text: "Enter at least one quantity." });
      return;
    }
    setSaving(true);
    setMessage(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }
    const startedAt = `${slipDate}T12:00:00.000Z`;
    for (const row of toInsert) {
      await supabase.from("work_entries").insert({
        workspace_id: workspaceId,
        task_id: row.task_id,
        user_id: user.id,
        person_id: slipPersonId,
        station_id: slipStationId || null,
        note: row.note || "Slip",
        entry_type: row.type,
        started_at: startedAt,
        quantity: row.qty,
        source: "web",
      });
    }
    setSaving(false);
    setMessage({ type: "success", text: `Saved ${toInsert.length} entries for this day.` });
    setRows({});
    router.refresh();
  }

  if (!people.length) {
    return (
      <p className="text-sm text-gray-500">Add people first (People page) to record slips by person.</p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-gray-500">Person</label>
          <select
            value={slipPersonId}
            onChange={(e) => setSlipPersonId(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">Select person</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Station</label>
          <select
            value={slipStationId}
            onChange={(e) => setSlipStationId(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">Select station</option>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Date</label>
          <input
            type="date"
            value={slipDate}
            onChange={(e) => setSlipDate(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Group</label>
          <select
            value={slipGroupId}
            onChange={(e) => setSlipGroupId(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">Select group</option>
            {groupsWithTasks.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>
      </div>
      {message && (
        <p className={message.type === "success" ? "text-sm text-green-600 dark:text-green-400" : "text-sm text-red-600 dark:text-red-400"}>
          {message.text}
        </p>
      )}
      {slipPersonId && slipTasks.length > 0 && (
        <>
          <p className="text-xs text-gray-500">How many of each task for this person on this day. Then click Save slip.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-2 py-2 font-medium">Task</th>
                  <th className="min-w-[140px] px-2 py-2 font-medium">Note</th>
                  <th className="w-28 px-2 py-2 font-medium">Operation type</th>
                  <th className="w-24 px-2 py-2 font-medium">Qty</th>
                </tr>
              </thead>
              <tbody>
                {slipTasks.map((t) => {
                  const row = rows[t.id];
                  const note = row?.note ?? "";
                  const type = row?.type ?? "coding";
                  const qty = row?.qty ?? "";
                  const defaults = { note: "", type: "coding" as EntryType, qty: "" };
                  const update = (patch: Partial<{ note: string; type: EntryType; qty: string }>) =>
                    setRows((prev) => ({ ...prev, [t.id]: { ...defaults, ...prev[t.id], ...patch } }));
                  return (
                    <tr key={t.id} className="border-b last:border-0">
                      <td className="px-2 py-2 font-medium">{t.title}</td>
                      <td className="px-2 py-2">
                        <input
                          type="text"
                          value={note}
                          onChange={(e) => update({ note: e.target.value })}
                          placeholder="Optional note"
                          className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <select
                          value={type}
                          onChange={(e) => update({ type: e.target.value as EntryType })}
                          className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                        >
                          {entryTypes.map((ty) => (
                            <option key={ty} value={ty}>{ty}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          min={0}
                          value={qty}
                          onChange={(e) => update({ qty: e.target.value })}
                          placeholder="0"
                          className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={saveSlip}
            disabled={saving}
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save slip"}
          </button>
        </>
      )}
      {slipPersonId && (!slipGroupId || slipTasks.length === 0) && groupsWithTasks.length > 0 && (
        <p className="text-sm text-gray-500">Select a group to enter quantities per task.</p>
      )}
    </div>
  );
}

function QuickAddByGroup({
  workspaceId,
  groupName,
  tasks,
}: {
  workspaceId: string;
  groupName: string;
  tasks: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Record<string, { note: string; type: EntryType; duration: string }>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const entryTypes: EntryType[] = ["meeting", "coding", "review", "admin", "support", "other"];

  async function addEntry(taskId: string) {
    const row = rows[taskId];
    const note = (row?.note ?? "").trim();
    if (!note) {
      setMessage({ type: "error", text: "Note required." });
      return;
    }
    setSubmitting(taskId);
    setMessage(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSubmitting(null);
      return;
    }
    const { error } = await supabase.from("work_entries").insert({
      workspace_id: workspaceId,
      task_id: taskId,
      user_id: user.id,
      note,
      entry_type: row?.type ?? "coding",
      duration_minutes: row?.duration ? Math.max(0, parseInt(row.duration, 10) || 0) : null,
      source: "web",
    });
    setSubmitting(null);
    if (error) {
      setMessage({ type: "error", text: error.message });
      return;
    }
    setRows((prev) => ({ ...prev, [taskId]: { note: "", type: "coding", duration: "" } }));
    setMessage({ type: "success", text: "Entry added." });
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">Add an entry for any task in &quot;{groupName}&quot;</p>
      {message && (
        <p className={message.type === "success" ? "text-sm text-green-600 dark:text-green-400" : "text-sm text-red-600 dark:text-red-400"}>
          {message.text}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-2 py-2 font-medium">Task</th>
              <th className="min-w-[180px] px-2 py-2 font-medium">Note</th>
              <th className="w-28 px-2 py-2 font-medium">Operation type</th>
              <th className="w-20 px-2 py-2 font-medium">Min</th>
              <th className="w-20 px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => {
              const row = rows[t.id];
              const note = row?.note ?? "";
              const type = row?.type ?? "coding";
              const duration = row?.duration ?? "";
              const rowDefaults = { note: "", type: "coding" as EntryType, duration: "" };
              const updateRow = (patch: Partial<{ note: string; type: EntryType; duration: string }>) =>
                setRows((prev) => ({
                  ...prev,
                  [t.id]: { ...rowDefaults, ...prev[t.id], ...patch },
                }));
              return (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="px-2 py-2 font-medium">{t.title}</td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => updateRow({ note: e.target.value })}
                      placeholder="Short note…"
                      className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={type}
                      onChange={(e) => updateRow({ type: e.target.value as EntryType })}
                      className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                    >
                      {entryTypes.map((ty) => (
                        <option key={ty} value={ty}>{ty}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      value={duration}
                      onChange={(e) => updateRow({ duration: e.target.value })}
                      placeholder="—"
                      className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => addEntry(t.id)}
                      disabled={submitting === t.id}
                      className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {submitting === t.id ? "Adding…" : "Add"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
