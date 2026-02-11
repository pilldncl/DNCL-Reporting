"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface TagRow {
  id: string;
  name: string;
}

interface TagsSectionProps {
  workspaceId: string;
  tags: TagRow[];
}

export function TagsSection({ workspaceId, tags: initial }: TagsSectionProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initial);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);

  async function addTag() {
    if (!newName.trim()) return;
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("tags")
      .insert({ workspace_id: workspaceId, name: newName.trim() })
      .select("id, name")
      .single();
    setLoading(false);
    if (!error && data) {
      setTags((t) => [...t, data]);
      setNewName("");
      router.refresh();
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <h2 className="mb-3 text-lg font-medium">Tags</h2>
      <div className="mb-3 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Tag name"
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
        <button
          type="button"
          onClick={addTag}
          disabled={loading || !newName.trim()}
          className="rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <ul className="flex flex-wrap gap-2 text-sm">
        {tags.map((t) => (
          <li
            key={t.id}
            className="rounded bg-gray-200 px-2 py-1 dark:bg-gray-700"
          >
            {t.name}
          </li>
        ))}
        {tags.length === 0 && (
          <li className="text-gray-500">No tags yet.</li>
        )}
      </ul>
    </section>
  );
}
