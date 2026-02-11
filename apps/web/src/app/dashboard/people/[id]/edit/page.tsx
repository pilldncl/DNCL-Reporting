import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PersonEditForm } from "./person-edit-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPersonPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: person } = await supabase
    .from("workspace_people")
    .select("id, name, email, user_id")
    .eq("id", id)
    .eq("workspace_id", DEFAULT_WORKSPACE_ID)
    .single();

  if (!person) notFound();

  return (
    <div className="max-w-lg space-y-6">
      <Link href="/dashboard/people" className="text-sm text-gray-600 hover:underline dark:text-gray-400">
        ← People
      </Link>
      <h1 className="text-2xl font-semibold">Edit person</h1>
      <PersonEditForm person={person} />
    </div>
  );
}
