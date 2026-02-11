import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import Link from "next/link";
import { TaskGroupsList } from "./task-groups-list";

export default async function TaskGroupsPage() {
  const supabase = await createClient();
  const { data: groups } = await supabase
    .from("task_groups")
    .select("id, name, created_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Task groups</h1>
        <Link
          href="/dashboard/task-groups/new"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add group
        </Link>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Group tasks together (e.g. Line A, Screen + Assembly). Use groups on Daily counts to enter numbers for all tasks in a group at once.
      </p>
      <TaskGroupsList groups={groups ?? []} />
    </div>
  );
}
