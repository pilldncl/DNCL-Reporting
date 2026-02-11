import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { ReportView } from "./report-view";

function getDateRange(period: "daily" | "weekly" | "monthly") {
  const to = new Date();
  const from = new Date(to);
  if (period === "daily") {
    from.setHours(0, 0, 0, 0);
  } else if (period === "weekly") {
    from.setDate(from.getDate() - 7);
  } else {
    from.setMonth(from.getMonth() - 1);
  }
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const period = (params.period as "daily" | "weekly" | "monthly") || "weekly";
  const range = params.from && params.to
    ? { from: params.from, to: params.to }
    : getDateRange(period);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const fromFull = `${range.from}T00:00:00.000Z`;
  const toFull = `${range.to}T23:59:59.999Z`;

  const { data: entries } = await supabase
    .from("work_entries")
    .select("id, task_id, note, entry_type, started_at, duration_minutes")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .eq("user_id", user.id)
    .gte("started_at", fromFull)
    .lte("started_at", toFull)
    .order("started_at", { ascending: false });

  const taskIds = [...new Set((entries ?? []).map((e) => e.task_id).filter(Boolean))] as string[];
  const { data: tasks } = taskIds.length
    ? await supabase.from("tasks").select("id, title").in("id", taskIds)
    : { data: [] };
  const taskMap = new Map((tasks ?? []).map((t) => [t.id, t.title]));

  const totalMinutes = (entries ?? []).reduce((s, e) => s + (e.duration_minutes ?? 0), 0);
  const byType: Record<string, { count: number; minutes: number }> = {};
  for (const e of entries ?? []) {
    const t = e.entry_type || "other";
    if (!byType[t]) byType[t] = { count: 0, minutes: 0 };
    byType[t].count += 1;
    byType[t].minutes += e.duration_minutes ?? 0;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Reports</h1>
      <ReportView
        period={period}
        dateFrom={range.from}
        dateTo={range.to}
        entries={entries ?? []}
        taskMap={taskMap}
        totalMinutes={totalMinutes}
        byType={byType}
      />
    </div>
  );
}
