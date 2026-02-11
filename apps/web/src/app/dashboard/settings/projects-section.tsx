"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface ProjectRow {
  id: string;
  name: string;
  archived_at: string | null;
}

interface ProjectsSectionProps {
  workspaceId: string;
  projects: ProjectRow[];
}

export function ProjectsSection({ workspaceId, projects: initial }: ProjectsSectionProps) {
  const router = useRouter();
  const [projects, setProjects] = useState(initial);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);

  async function addProject() {
    if (!newName.trim()) return;
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("projects")
      .insert({ workspace_id: workspaceId, name: newName.trim() })
      .select("id, name, archived_at")
      .single();
    setLoading(false);
    if (!error && data) {
      setProjects((p) => [...p, data]);
      setNewName("");
      router.refresh();
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <h2 className="mb-3 text-lg font-medium">Projects</h2>
      <div className="mb-3 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Project name"
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
        <button
          type="button"
          onClick={addProject}
          disabled={loading || !newName.trim()}
          className="rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <ul className="space-y-1 text-sm">
        {projects.filter((p) => !p.archived_at).map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <span>{p.name}</span>
          </li>
        ))}
        {projects.filter((p) => !p.archived_at).length === 0 && (
          <li className="text-gray-500">No projects yet.</li>
        )}
      </ul>
    </section>
  );
}
