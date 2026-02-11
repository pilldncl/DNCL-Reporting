import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { notFound } from "next/navigation";
import Link from "next/link";
import { TaskGroupDetail } from "./task-group-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TaskGroupDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: group } = await supabase
    .from("task_groups")
    .select("id, name, created_at")
    .eq("id", id)
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .single();

  if (!group) notFound();

  const { data: members } = await supabase
    .from("task_group_members")
    .select("task_id, sort_order")
    .eq("task_group_id", id)
    .order("sort_order", { ascending: true, nullsFirst: true });

  const memberTaskIds = (members ?? []).map((m) => m.task_id);

  const { data: memberTasks } =
    memberTaskIds.length > 0
      ? await supabase.from("tasks").select("id, title").in("id", memberTaskIds)
      : { data: [] as { id: string; title: string }[] };

  const { data: allTasks } = await supabase
    .from("tasks")
    .select("id, title")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .is("archived_at", null)
    .order("title");

  const tasksInGroup = (memberTasks ?? []).sort(
    (a, b) => {
      const orderA = members?.find((m) => m.task_id === a.id)?.sort_order ?? 999;
      const orderB = members?.find((m) => m.task_id === b.id)?.sort_order ?? 999;
      return orderA - orderB;
    }
  );
  const availableTasks = (allTasks ?? []).filter((t) => !memberTaskIds.includes(t.id));

  return (
    <div className="space-y-6">
      <Link href="/dashboard/task-groups" className="text-sm text-gray-600 hover:underline dark:text-gray-400">
        ← Task groups
      </Link>
      <TaskGroupDetail
        group={group}
        tasksInGroup={tasksInGroup}
        availableTasks={availableTasks}
      />
    </div>
  );
}
