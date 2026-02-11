import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { StationsList } from "./stations-list";

export default async function StationsPage() {
  const supabase = await createClient();
  const { data: stations } = await supabase
    .from("stations")
    .select("id, name, sort_order, created_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Stations</h1>
        <Link
          href="/dashboard/stations/new"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add station
        </Link>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Define stations (e.g. Station 1, Station 2). Use Assignment to set who is at each station per day.
      </p>
      <StationsList stations={stations ?? []} />
    </div>
  );
}
