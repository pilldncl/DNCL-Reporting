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
  email: z.string().email("Invalid email").optional().or(z.literal("")),
});

type FormData = z.infer<typeof schema>;

export default function NewPersonPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    const supabase = createClient();
    const { error } = await supabase.from("workspace_people").insert({
      workspace_id: DEFAULT_WORKSPACE_ID,
      name: data.name.trim(),
      email: data.email?.trim() || null,
    });
    if (error) {
      setError("root", { message: error.message });
      return;
    }
    router.push("/dashboard/people");
    router.refresh();
  }

  return (
    <div className="max-w-lg space-y-6">
      <Link href="/dashboard/people" className="text-sm text-gray-600 hover:underline dark:text-gray-400">
        ← People
      </Link>
      <h1 className="text-2xl font-semibold">Add person</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        No account needed. Add by name; optional email for reference.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            {...register("name")}
            placeholder="e.g. John Doe"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email <span className="text-gray-400">(optional)</span>
          </label>
          <input
            id="email"
            type="email"
            {...register("email")}
            placeholder="e.g. john@example.com"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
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
            {isSubmitting ? "Adding…" : "Add person"}
          </button>
          <Link
            href="/dashboard/people"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
