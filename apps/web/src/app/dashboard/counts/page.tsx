import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { CountsForm } from "./counts-form";

export default async function CountsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; mode?: string; task_id?: string; group_id?: string }>;
}) {
  const params = await searchParams;
  const date = params.date ?? new Date().toISOString().slice(0, 10);
  const mode = (params.mode === "task" || params.mode === "group") ? params.mode : "group";
  const taskId = params.task_id ?? null;
  const groupId = params.group_id ?? null;

  const supabase = await createClient();

  const { data: stations } = await supabase
    .from("stations")
    .select("id, name, sort_order")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("name");

  const { data: assignments } = await supabase
    .from("station_assignments")
    .select("station_id, person_id")
    .eq("date", date);

  const personIds = [...new Set((assignments ?? []).map((a) => a.person_id).filter(Boolean))] as string[];
  const { data: peopleRows } =
    personIds.length > 0
      ? await supabase.from("workspace_people").select("id, name").in("id", personIds)
      : { data: [] as { id: string; name: string }[] };
  const personNameById = new Map((peopleRows ?? []).map((p) => [p.id, p.name]));

  const stationPerson: Record<string, string> = {};
  assignments?.forEach((a) => {
    if (a.person_id) stationPerson[a.station_id] = personNameById.get(a.person_id) ?? "—";
  });

  const { data: groups } = await supabase
    .from("task_groups")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  const { data: allTasks } = await supabase
    .from("tasks")
    .select("id, title")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .is("archived_at", null)
    .order("title");

  let tasks: { id: string; title: string }[] = [];
  let counts: { task_id: string; station_id: string; count: number }[] = [];

  if (mode === "task" && taskId) {
    const { data: t } = await supabase.from("tasks").select("id, title").eq("id", taskId).single();
    if (t) tasks = [t];
    const { data: c } = await supabase
      .from("task_daily_counts")
      .select("task_id, station_id, count")
      .eq("task_id", taskId)
      .eq("date", date);
    counts = (c ?? []).map((r) => ({ task_id: r.task_id, station_id: r.station_id, count: r.count }));
  } else if (mode === "group" && groupId) {
    const { data: memberRows } = await supabase
      .from("task_group_members")
      .select("task_id, sort_order")
      .eq("task_group_id", groupId)
      .order("sort_order", { ascending: true, nullsFirst: true });
    const taskIds = (memberRows ?? []).map((m) => m.task_id);
    if (taskIds.length > 0) {
      const { data: groupTasks } = await supabase
        .from("tasks")
        .select("id, title")
        .in("id", taskIds);
      const orderMap = new Map((memberRows ?? []).map((m, i) => [m.task_id, i]));
      tasks = (groupTasks ?? []).sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
    }
    if (taskIds.length > 0) {
      const { data: c } = await supabase
        .from("task_daily_counts")
        .select("task_id, station_id, count")
        .in("task_id", taskIds)
        .eq("date", date);
      counts = (c ?? []).map((r) => ({ task_id: r.task_id, station_id: r.station_id, count: r.count }));
    }
  }

  const countByKey: Record<string, number> = {};
  counts.forEach((c) => {
    countByKey[`${c.task_id}:${c.station_id}`] = c.count;
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Daily counts</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Enter counts per task and station for a date. Choose by task or by group. Person at each station comes from Assignment for that day.
      </p>
      <CountsForm
        date={date}
        mode={mode}
        taskId={taskId}
        groupId={groupId}
        stations={stations ?? []}
        groups={groups ?? []}
        tasks={allTasks ?? []}
        tasksInView={tasks}
        stationPerson={stationPerson}
        countByKey={countByKey}
      />
    </div>
  );
}
