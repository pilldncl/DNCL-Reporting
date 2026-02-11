import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { AssignmentForm } from "./assignment-form";

export default async function AssignmentPage() {
  const supabase = await createClient();
  const { data: stations } = await supabase
    .from("stations")
    .select("id, name, sort_order")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("name");

  const { data: people } = await supabase
    .from("workspace_people")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Who&apos;s where</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Set which person is at each station for a given day. Add people (no account needed) from the People page.
      </p>
      <AssignmentForm
        stations={stations ?? []}
        people={people ?? []}
      />
    </div>
  );
}
