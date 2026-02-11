import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (!from || !to) {
    return NextResponse.json(
      { error: "Query params from and to required (YYYY-MM-DD)" },
      { status: 400 }
    );
  }

  const fromFull = `${from}T00:00:00.000Z`;
  const toFull = `${to}T23:59:59.999Z`;

  const { data: entries } = await supabase
    .from("work_entries")
    .select("id, task_id, note, entry_type, started_at, duration_minutes, source, created_at")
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

  const headers = [
    "started_at",
    "note",
    "task",
    "entry_type",
    "duration_minutes",
    "source",
    "created_at",
  ];
  const rows = (entries ?? []).map((e) => [
    e.started_at,
    `"${(e.note ?? "").replace(/"/g, '""')}"`,
    e.task_id ? taskMap.get(e.task_id) ?? "" : "",
    e.entry_type,
    e.duration_minutes ?? "",
    e.source,
    e.created_at,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="report-${from}-${to}.csv"`,
    },
  });
}
