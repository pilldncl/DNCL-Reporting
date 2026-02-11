"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

interface TaskRow {
  id: string;
  title: string;
}

interface TaskGroupDetailProps {
  group: { id: string; name: string; created_at: string };
  tasksInGroup: TaskRow[];
  availableTasks: TaskRow[];
}

export function TaskGroupDetail({ group, tasksInGroup, availableTasks }: TaskGroupDetailProps) {
  const router = useRouter();
  const [name, setName] = useState(group.name);
  const [savingName, setSavingName] = useState(false);
  const [addingTaskId, setAddingTaskId] = useState<string | null>(null);
  const [removingTaskId, setRemovingTaskId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSaveName() {
    setSavingName(true);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("task_groups")
      .update({ name: name.trim() })
      .eq("id", group.id);
    setSavingName(false);
    if (error) {
      setMessage({ type: "error", text: error.message });
      return;
    }
    setMessage({ type: "success", text: "Name saved." });
    router.refresh();
  }

  async function handleAddTask(taskId: string) {
    setAddingTaskId(taskId);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase.from("task_group_members").insert({
      task_group_id: group.id,
      task_id: taskId,
      sort_order: tasksInGroup.length,
    });
    setAddingTaskId(null);
    if (error) {
      setMessage({ type: "error", text: error.message });
      return;
    }
    router.refresh();
  }

  async function handleRemoveTask(taskId: string) {
    setRemovingTaskId(taskId);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("task_group_members")
      .delete()
      .eq("task_group_id", group.id)
      .eq("task_id", taskId);
    setRemovingTaskId(null);
    if (error) {
      setMessage({ type: "error", text: error.message });
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{group.name}</h1>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
        <h2 className="mb-3 text-sm font-medium">Group name</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          />
          <button
            type="button"
            onClick={handleSaveName}
            disabled={savingName || name.trim() === group.name}
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {savingName ? "Saving…" : "Save name"}
          </button>
        </div>
      </div>

      {message && (
        <p
          className={
            message.type === "success"
              ? "text-sm text-green-600 dark:text-green-400"
              : "text-sm text-red-600 dark:text-red-400"
          }
        >
          {message.text}
        </p>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
        <h2 className="mb-3 text-sm font-medium">Tasks in this group</h2>
        {tasksInGroup.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No tasks in this group yet. Add some below.</p>
        ) : (
          <ul className="space-y-2">
            {tasksInGroup.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded border border-gray-200 py-2 px-3 dark:border-gray-700">
                <Link href={`/dashboard/tasks/${t.id}`} className="text-blue-600 hover:underline dark:text-blue-400">
                  {t.title}
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemoveTask(t.id)}
                  disabled={removingTaskId === t.id}
                  className="text-sm text-red-600 hover:underline dark:text-red-400 disabled:opacity-50"
                >
                  {removingTaskId === t.id ? "Removing…" : "Remove"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
        <h2 className="mb-3 text-sm font-medium">Add task to group</h2>
        {availableTasks.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">All workspace tasks are already in this group, or there are no tasks.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availableTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleAddTask(t.id)}
                disabled={addingTaskId === t.id}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800 disabled:opacity-50"
              >
                {addingTaskId === t.id ? "Adding…" : `+ ${t.title}`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
