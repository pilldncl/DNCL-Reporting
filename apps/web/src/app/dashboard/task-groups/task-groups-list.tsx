"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface TaskGroupRow {
  id: string;
  name: string;
  created_at: string;
}

interface TaskGroupsListProps {
  groups: TaskGroupRow[];
}

export function TaskGroupsList({ groups }: TaskGroupsListProps) {
  const router = useRouter();

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete group "${name}"? Tasks are not deleted; only the group and its member links are removed.`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("task_groups").delete().eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    router.refresh();
  }

  if (!groups.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950">
        <p className="text-gray-500 dark:text-gray-400">No task groups yet. Add one to get started.</p>
        <Link
          href="/dashboard/task-groups/new"
          className="mt-3 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Add group
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 dark:bg-gray-900">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g.id} className="border-b last:border-0">
              <td className="px-4 py-3 font-medium">
                <Link href={`/dashboard/task-groups/${g.id}`} className="text-blue-600 hover:underline dark:text-blue-400">
                  {g.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                {new Date(g.created_at).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/dashboard/task-groups/${g.id}`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  Manage
                </Link>
                {" · "}
                <button
                  type="button"
                  onClick={() => handleDelete(g.id, g.name)}
                  className="text-red-600 hover:underline dark:text-red-400"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
