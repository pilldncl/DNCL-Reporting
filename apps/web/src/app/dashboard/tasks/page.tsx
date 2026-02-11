import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Suspense } from "react";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { TasksFilter } from "./tasks-filter";

function truncate(s: string | null, max: number) {
  if (!s) return "—";
  return s.length <= max ? s : s.slice(0, max) + "…";
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select("id, title, description, due_date, task_time, created_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .is("archived_at", null);

  if (params.q?.trim()) {
    query = query.or(`title.ilike.%${params.q.trim()}%,description.ilike.%${params.q.trim()}%`);
  }
  if (params.from) query = query.gte("created_at", `${params.from}T00:00:00.000Z`);
  if (params.to) query = query.lte("created_at", `${params.to}T23:59:59.999Z`);

  const { data: tasks } = await query.order("updated_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <Link
          href="/dashboard/tasks/new"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          New task
        </Link>
      </div>
      <Suspense fallback={null}>
        <TasksFilter />
      </Suspense>
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Due</th>
              <th className="px-4 py-3 font-medium">Task time</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {tasks?.length ? (
              tasks.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/tasks/${t.id}`} className="hover:underline">
                      {t.title}
                    </Link>
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-gray-600 dark:text-gray-400" title={t.description ?? undefined}>
                    {truncate(t.description, 40)}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                    {t.due_date ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                    {t.task_time ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                    {new Date(t.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/tasks/${t.id}`}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No tasks yet. Create one to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
