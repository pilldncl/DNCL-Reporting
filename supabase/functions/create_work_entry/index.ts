import "jsr:@supabase/functions-js/edge_runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEFAULT_WORKSPACE_ID = "a0000000-0000-0000-0000-000000000001";

interface CreateWorkEntryBody {
  workspace_id?: string;
  task_id?: string | null;
  task_title?: string | null;
  note?: string;
  started_at?: string;
  duration_minutes?: number | null;
  entry_type?: string;
  source?: "web" | "extension" | "api";
  metadata?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const requestId = crypto.randomUUID();
  try {
    const url = new URL(req.url);
    const contentType = req.headers.get("content-type") || "";
    let body: CreateWorkEntryBody = {};
    if (contentType.includes("application/json")) {
      body = (await req.json()) as CreateWorkEntryBody;
    }

    const source = body.source || "web";
    const workspaceId = body.workspace_id || DEFAULT_WORKSPACE_ID;

    let userId: string;

    if (source === "extension") {
      const authHeader = req.headers.get("authorization");
      const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : (body as Record<string, unknown>).api_key as string | undefined;
      const expectedKey = Deno.env.get("EXTENSION_API_KEY");
      const extensionAdminUid = Deno.env.get("EXTENSION_ADMIN_UID");
      if (!expectedKey || !token || token !== expectedKey) {
        return new Response(
          JSON.stringify({ error: "Invalid or missing extension API key" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (!extensionAdminUid) {
        return new Response(
          JSON.stringify({ error: "EXTENSION_ADMIN_UID not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      userId = extensionAdminUid;
    } else {
      const authHeader = req.headers.get("authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(
          JSON.stringify({ error: "Missing authorization" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
      const authClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user }, error: userError } = await authClient.auth.getUser(
        authHeader.replace("Bearer ", "")
      );
      if (userError || !user) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      userId = user.id;
    }

    const note = body.note ?? "";
    const taskId = body.task_id ?? null;
    const taskTitle = body.task_title ?? null;
    if (!note && !taskId && !taskTitle) {
      return new Response(
        JSON.stringify({ error: "Provide at least note, task_id, or task_title" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let resolvedTaskId = taskId;
    if (!resolvedTaskId && taskTitle) {
      const { data: newTask, error: taskErr } = await supabase
        .from("tasks")
        .insert({
          workspace_id: workspaceId,
          title: taskTitle,
          description: null,
          due_date: null,
          task_time: null,
          created_by: userId,
        })
        .select("id")
        .single();
      if (taskErr) {
        console.error(`[${requestId}] task create error`, taskErr);
        return new Response(
          JSON.stringify({ error: "Failed to create task" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      resolvedTaskId = newTask?.id ?? null;
    }

    if (resolvedTaskId) {
      const { data: task } = await supabase
        .from("tasks")
        .select("id, workspace_id")
        .eq("id", resolvedTaskId)
        .single();
      if (!task || task.workspace_id !== workspaceId) {
        return new Response(
          JSON.stringify({ error: "Task not in workspace" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const entryType = body.entry_type ?? "coding";
    const validTypes = ["meeting", "coding", "review", "admin", "support", "other"];
    const entryTypeFinal = validTypes.includes(entryType) ? entryType : "coding";

    const startedAt = body.started_at ? new Date(body.started_at).toISOString() : new Date().toISOString();

    const { data: entry, error } = await supabase
      .from("work_entries")
      .insert({
        workspace_id: workspaceId,
        task_id: resolvedTaskId,
        user_id: userId,
        note: note || "",
        entry_type: entryTypeFinal,
        started_at: startedAt,
        duration_minutes: body.duration_minutes ?? null,
        source,
        metadata: body.metadata ?? {},
      })
      .select()
      .single();

    if (error) {
      console.error(`[${requestId}] insert error`, error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ work_entry: entry, task_id: resolvedTaskId }),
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
