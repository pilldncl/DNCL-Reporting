import { createClient } from "@/lib/supabase/server";
import { Suspense } from "react";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { EntriesList } from "./entries-list";
import { EntriesFilter } from "./entries-filter";
import { QuickAddForm } from "./quick-add-form";

export default async function EntriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; task?: string; type?: string; person?: string; station?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  let entriesQuery = supabase
    .from("work_entries")
    .select("id, task_id, person_id, station_id, note, entry_type, started_at, duration_minutes, quantity, source, created_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID);

  if (params.q?.trim()) {
    entriesQuery = entriesQuery.ilike("note", `%${params.q.trim()}%`);
  }
  if (params.task) entriesQuery = entriesQuery.eq("task_id", params.task);
  if (params.type) entriesQuery = entriesQuery.eq("entry_type", params.type);
  if (params.person) entriesQuery = entriesQuery.eq("person_id", params.person);
  if (params.station) entriesQuery = entriesQuery.eq("station_id", params.station);
  if (params.from) entriesQuery = entriesQuery.gte("started_at", `${params.from}T00:00:00.000Z`);
  if (params.to) entriesQuery = entriesQuery.lte("started_at", `${params.to}T23:59:59.999Z`);

  const { data: entries } = await entriesQuery
    .order("started_at", { ascending: false })
    .limit(100);

  const { data: people } = await supabase
    .from("workspace_people")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  let totalQuantityLabel: string | null = null;
  if (params.person && entries) {
    const personName = (people ?? []).find((p) => p.id === params.person)?.name ?? "Person";
    const totalQty = entries
      .filter((e) => e.person_id === params.person)
      .reduce((sum, e) => sum + (e.quantity ?? 0), 0);
    totalQuantityLabel = totalQty > 0
      ? `${personName} — total quantity in this list: ${totalQty}`
      : `${personName} — no entries in this range`;
  }

  const { data: stations } = await supabase
    .from("stations")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("name");

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .is("archived_at", null)
    .order("title");

  const { data: groups } = await supabase
    .from("task_groups")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  const groupIds = (groups ?? []).map((g) => g.id);
  const { data: groupMembers } =
    groupIds.length > 0
      ? await supabase
          .from("task_group_members")
          .select("task_group_id, task_id, sort_order")
          .in("task_group_id", groupIds)
      : { data: [] as { task_group_id: string; task_id: string; sort_order: number | null }[] };

  const tasksMap = new Map((tasks ?? []).map((t) => [t.id, t]));
  const groupsWithTasks = (groups ?? []).map((g) => {
    const memberRows = (groupMembers ?? []).filter((m) => m.task_group_id === g.id);
    const sorted = memberRows.sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99));
    const groupTasks = sorted.map((m) => tasksMap.get(m.task_id)).filter(Boolean) as { id: string; title: string }[];
    return { id: g.id, name: g.name, tasks: groupTasks };
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Work entries</h1>
      <QuickAddForm
        workspaceId={DEFAULT_WORKSPACE_ID}
        tasks={tasks ?? []}
        groupsWithTasks={groupsWithTasks}
        people={people ?? []}
        stations={stations ?? []}
      />
      <Suspense fallback={null}>
        <EntriesFilter tasks={tasks ?? []} people={people ?? []} stations={stations ?? []} />
      </Suspense>
      {totalQuantityLabel && (
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{totalQuantityLabel}</p>
      )}
      <EntriesList
        entries={entries ?? []}
        tasksMap={new Map((tasks ?? []).map((t) => [t.id, t.title]))}
        peopleMap={new Map((people ?? []).map((p) => [p.id, p.name]))}
        stationsMap={new Map((stations ?? []).map((s) => [s.id, s.name]))}
        currentParams={params}
      />
    </div>
  );
}
