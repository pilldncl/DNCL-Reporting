import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { ExtensionTokenSection } from "./extension-token-section";
import { ProjectsSection } from "./projects-section";
import { TagsSection } from "./tags-section";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, archived_at")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  const { data: tags } = await supabase
    .from("tags")
    .select("id, name")
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .order("name");

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <ExtensionTokenSection />

      <section>
        <h2 className="mb-3 text-lg font-medium">Stations & people</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Phase 1 uses one workspace (Default Workspace). Stations = workspaces, People = workspace members. Configure projects and tags below.
        </p>
      </section>

      <ProjectsSection
        workspaceId={DEFAULT_WORKSPACE_ID}
        projects={projects ?? []}
      />

      <TagsSection workspaceId={DEFAULT_WORKSPACE_ID} tags={tags ?? []} />
    </div>
  );
}
