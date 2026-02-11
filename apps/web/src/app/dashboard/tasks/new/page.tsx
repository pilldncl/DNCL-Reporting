"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_WORKSPACE_ID } from "@/lib/types";

const schema = z.object({
  title: z.string().min(1, "Task name required"),
  description: z.string().optional(),
  due_date: z.string().optional(),
  task_time: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewTaskPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { error } = await supabase.from("tasks").insert({
      workspace_id: DEFAULT_WORKSPACE_ID,
      title: data.title,
      description: data.description || null,
      due_date: data.due_date || null,
      task_time: data.task_time || null,
      created_by: user.id,
    });
    if (error) {
      setError("root", { message: error.message });
      return;
    }
    router.push("/dashboard/tasks");
    router.refresh();
  }

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">New task</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium">
            Task name
          </label>
          <input
            id="title"
            {...register("title")}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Task description
          </label>
          <textarea
            id="description"
            {...register("description")}
            rows={3}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
        <div>
          <label htmlFor="due_date" className="mb-1 block text-sm font-medium">
            Task due date (optional)
          </label>
          <input
            id="due_date"
            type="date"
            {...register("due_date")}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
        <div>
          <label htmlFor="task_time" className="mb-1 block text-sm font-medium">
            Task time (optional)
          </label>
          <input
            id="task_time"
            type="text"
            {...register("task_time")}
            placeholder="e.g. 09:00 or N/A"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
          />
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
            {isSubmitting ? "Creating…" : "Create task"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
