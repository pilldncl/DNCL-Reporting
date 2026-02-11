import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";

export default async function DashboardPage() {
  const today = new Date().toISOString().slice(0, 10);
  const supabase = await createClient();

  const { count: assignmentCount } = await supabase
    .from("station_assignments")
    .select("station_id", { count: "exact", head: true })
    .eq("date", today);

  const { data: stations } = await supabase
    .from("stations")
    .select("id")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID);

  const { data: groups } = await supabase
    .from("task_groups")
    .select("id")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID);

  const stationCount = stations?.length ?? 0;
  const groupCount = groups?.length ?? 0;
  const assignedToday = assignmentCount ?? 0;
  const needsAssignment = stationCount > 0 && assignedToday < stationCount;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
        <h2 className="mb-2 text-sm font-medium">Today — {today}</h2>
        {needsAssignment && (
          <p className="mb-3 text-sm text-amber-600 dark:text-amber-400">
            Set who&apos;s at each station for today.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/assignment"
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Who&apos;s where today
          </Link>
          <Link
            href="/dashboard/counts"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
          >
            Enter today&apos;s counts
          </Link>
        </div>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {stationCount > 0
            ? `${assignedToday} of ${stationCount} stations assigned. ${groupCount} task group(s).`
            : "Add stations, then set assignment and enter counts."}
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-medium">Quick links</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/dashboard/counts"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Daily counts</h3>
            <p className="text-sm text-gray-500">Enter counts per task and station</p>
          </Link>
          <Link
            href="/dashboard/assignment"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Assignment</h3>
            <p className="text-sm text-gray-500">Who&apos;s at each station per day</p>
          </Link>
          <Link
            href="/dashboard/people"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">People</h3>
            <p className="text-sm text-gray-500">Add people (no account needed) for assignment</p>
          </Link>
          <Link
            href="/dashboard/tasks"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Tasks</h3>
            <p className="text-sm text-gray-500">Create and manage task templates</p>
          </Link>
          <Link
            href="/dashboard/task-groups"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Task groups</h3>
            <p className="text-sm text-gray-500">Group tasks for counts and entries</p>
          </Link>
          <Link
            href="/dashboard/stations"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Stations</h3>
            <p className="text-sm text-gray-500">Define stations (Station 1, 2, …)</p>
          </Link>
          <Link
            href="/dashboard/entries"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Entries</h3>
            <p className="text-sm text-gray-500">Log and view work entries</p>
          </Link>
          <Link
            href="/dashboard/reports"
            className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
          >
            <h3 className="font-medium">Reports</h3>
            <p className="text-sm text-gray-500">Daily, weekly, monthly reports</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
