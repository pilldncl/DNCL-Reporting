"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const schema = z.object({
  name: z.string().min(1, "Name required"),
});

type FormData = z.infer<typeof schema>;

export default function EditStationPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("stations")
      .select("id, name")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        setLoading(false);
        if (error || !data) {
          setNotFound(true);
          return;
        }
        setValue("name", data.name);
      });
  }, [id, setValue]);

  async function onSubmit(data: FormData) {
    const supabase = createClient();
    const { error } = await supabase
      .from("stations")
      .update({ name: data.name.trim() })
      .eq("id", id);
    if (error) {
      setError("root", { message: error.message });
      return;
    }
    router.push("/dashboard/stations");
    router.refresh();
  }

  if (loading) return <p className="text-gray-500">Loading…</p>;
  if (notFound) return <p className="text-red-600">Station not found.</p>;

  return (
    <div className="max-w-lg space-y-6">
      <Link href="/dashboard/stations" className="text-sm text-gray-600 hover:underline dark:text-gray-400">
        ← Stations
      </Link>
      <h1 className="text-2xl font-semibold">Edit station</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Station name
          </label>
          <input
            id="name"
            {...register("name")}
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
            {isSubmitting ? "Saving…" : "Save"}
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
