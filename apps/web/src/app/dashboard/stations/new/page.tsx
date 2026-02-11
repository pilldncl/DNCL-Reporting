"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";
import Link from "next/link";

const schema = z.object({
  name: z.string().min(1, "Name required"),
});

type FormData = z.infer<typeof schema>;

export default function NewStationPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    const supabase = createClient();
    const { error } = await supabase.from("stations").insert({
      workspace_id: DEFAULT_WORKSPACE_ID,
      name: data.name.trim(),
    });
    if (error) {
      const msg = error.message.includes("row-level security") || error.message.includes("row level security")
        ? "You don’t have access to this workspace. Ask an admin to add your account to the default workspace (Supabase: run migration 004 or add your user to workspace_members)."
        : error.message;
      setError("root", { message: msg });
      return;
    }
    router.push("/dashboard/stations");
    router.refresh();
  }

  return (
    <div className="max-w-lg space-y-6">
      <Link href="/dashboard/stations" className="text-sm text-gray-600 hover:underline dark:text-gray-400">
        ← Stations
      </Link>
      <h1 className="text-2xl font-semibold">Add station</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Station name
          </label>
          <input
            id="name"
            {...register("name")}
            placeholder="e.g. Station 1"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>
        {errors.root && (
          <p className="text-sm text-red-600">{errors.root.message}</p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? "Adding…" : "Add station"}
          </button>
          <Link
            href="/dashboard/stations"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
