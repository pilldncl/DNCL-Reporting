"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Station } from "@/lib/types";

interface StationsListProps {
  stations: Pick<Station, "id" | "name" | "sort_order" | "created_at">[];
}

export function StationsList({ stations }: StationsListProps) {
  const router = useRouter();

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete station "${name}"? This will remove all assignments and daily counts for this station.`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("stations").delete().eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    router.refresh();
  }

  if (!stations.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950">
        <p className="text-gray-500 dark:text-gray-400">No stations yet. Add one to get started.</p>
        <Link
          href="/dashboard/stations/new"
          className="mt-3 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Add station
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 dark:bg-gray-900">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {stations.map((s) => (
            <tr key={s.id} className="border-b last:border-0">
              <td className="px-4 py-3 font-medium">{s.name}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                {new Date(s.created_at).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/dashboard/stations/${s.id}/edit`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  Edit
                </Link>
                {" · "}
                <button
                  type="button"
                  onClick={() => handleDelete(s.id, s.name)}
                  className="text-red-600 hover:underline dark:text-red-400"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
