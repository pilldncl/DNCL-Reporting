"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface PersonRow {
  id: string;
  name: string;
  email: string | null;
  user_id: string | null;
  created_at: string;
}

interface PeopleListProps {
  people: PersonRow[];
}

export function PeopleList({ people }: PeopleListProps) {
  const router = useRouter();

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Remove "${name}" from people? They will be unassigned from any stations.`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("workspace_people").delete().eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    router.refresh();
  }

  if (!people.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950">
        <p className="text-gray-500 dark:text-gray-400">No people yet. Add someone to use in Assignment.</p>
        <Link
          href="/dashboard/people/new"
          className="mt-3 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Add person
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
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Account</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.id} className="border-b last:border-0">
              <td className="px-4 py-3 font-medium">{p.name}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{p.email ?? "—"}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                {p.user_id ? "Linked" : "No account"}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/dashboard/people/${p.id}/edit`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  Edit
                </Link>
                {" · "}
                <button
                  type="button"
                  onClick={() => handleDelete(p.id, p.name)}
                  className="text-red-600 hover:underline dark:text-red-400"
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
