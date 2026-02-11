import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import Link from "next/link";
import { PeopleList } from "./people-list";

export default async function PeoplePage() {
  const supabase = await createClient();
  const { data: people } = await supabase
    .from("workspace_people")
    .select("id, name, email, user_id, created_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">People</h1>
        <Link
          href="/dashboard/people/new"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add person
        </Link>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Add people by name (no account required). Use them in Assignment to set who is at each station. You can link a person to an existing user later.
      </p>
      <PeopleList people={people ?? []} />
    </div>
  );
}
