import "jsr:@supabase/functions-js/edge_runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEFAULT_WORKSPACE_ID = "a0000000-0000-0000-0000-000000000001";

interface GenerateReportBody {
  workspace_id?: string;
  user_id?: string | null;
  date_from: string;
  date_to: string;
  group_by?: "project" | "task" | "type" | "tag";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const requestId = crypto.randomUUID();
  try {
    if (req.headers.get("authorization")?.startsWith("Bearer ") === false) {
      return new Response(
        JSON.stringify({ error: "Missing authorization" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("authorization")!;
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await authClient.auth.getUser(token);
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    let body: GenerateReportBody = { date_from: "", date_to: "" };
    if (contentType.includes("application/json")) {
      body = (await req.json()) as GenerateReportBody;
    }
    const workspaceId = body.workspace_id || DEFAULT_WORKSPACE_ID;
    const userId = body.user_id ?? user.id;
    const dateFrom = body.date_from;
    const dateTo = body.date_to;
    const groupBy = body.group_by || "type";

    if (!dateFrom || !dateTo) {
      return new Response(
        JSON.stringify({ error: "date_from and date_to required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const from = new Date(dateFrom).toISOString();
    const to = new Date(dateTo).toISOString();

    const { data: entries, error: entriesError } = await supabase
      .from("work_entries")
      .select("id, task_id, entry_type, started_at, duration_minutes, note")
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId)
      .gte("started_at", from)
      .lte("started_at", to)
      .order("started_at", { ascending: false });

    if (entriesError) {
      console.error(`[${requestId}]`, entriesError);
      return new Response(
        JSON.stringify({ error: entriesError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const list = entries || [];
    const totalDuration = list.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0);
    const totals = { count: list.length, total_duration_minutes: totalDuration };

    const byType: Record<string, { count: number; duration: number }> = {};
    for (const e of list) {
      const t = e.entry_type || "other";
      if (!byType[t]) byType[t] = { count: 0, duration: 0 };
      byType[t].count += 1;
      byType[t].duration += e.duration_minutes ?? 0;
    }

    const taskIds = [...new Set(list.map((e) => e.task_id).filter(Boolean))] as string[];
    let byTask: Record<string, { count: number; duration: number; title?: string }> = {};
    if (taskIds.length > 0) {
      const { data: tasks } = await supabase.from("tasks").select("id, title").in("id", taskIds);
      const taskMap = new Map((tasks || []).map((t) => [t.id, t.title]));
      for (const e of list) {
        const id = e.task_id || "none";
        const key = id === "none" ? "none" : id;
        if (!byTask[key]) byTask[key] = { count: 0, duration: 0, title: id === "none" ? undefined : taskMap.get(id) };
        byTask[key].count += 1;
        byTask[key].duration += e.duration_minutes ?? 0;
      }
    }

    const breakdowns = {
      by_type: byType,
      by_task: byTask,
    };

    const highlights = {
      recent: list.slice(0, 10),
      most_time_type: Object.entries(byType).sort((a, b) => b[1].duration - a[1].duration)[0]?.[0] || null,
    };

    return new Response(
      JSON.stringify({ totals, breakdowns, highlights, request_id: requestId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error(`[${requestId}]`, e);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
