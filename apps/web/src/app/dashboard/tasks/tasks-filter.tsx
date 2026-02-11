"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

export function TasksFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");

  const apply = useCallback(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    router.push(`/dashboard/tasks?${params.toString()}`);
  }, [q, from, to, router]);

  const clear = useCallback(() => {
    setQ("");
    setFrom("");
    setTo("");
    router.push("/dashboard/tasks");
  }, [router]);

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
      <div className="min-w-[140px] flex-1">
        <label className="mb-1 block text-xs text-gray-500">Search</label>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Title or description"
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
      </div>
      <div className="w-36">
        <label className="mb-1 block text-xs text-gray-500">From</label>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
      </div>
      <div className="w-36">
        <label className="mb-1 block text-xs text-gray-500">To</label>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
      </div>
      <button
        type="button"
        onClick={apply}
        className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
      >
        Apply
      </button>
      <button
        type="button"
        onClick={clear}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700"
      >
        Clear
      </button>
    </div>
  );
}
