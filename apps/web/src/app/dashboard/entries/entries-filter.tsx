"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

interface EntriesFilterProps {
  tasks: { id: string; title: string }[];
  people: { id: string; name: string }[];
  stations: { id: string; name: string }[];
}

export function EntriesFilter({ tasks, people, stations }: EntriesFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [taskId, setTaskId] = useState(searchParams.get("task") ?? "");
  const [entryType, setEntryType] = useState(searchParams.get("type") ?? "");
  const [personId, setPersonId] = useState(searchParams.get("person") ?? "");
  const [stationId, setStationId] = useState(searchParams.get("station") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");

  const apply = useCallback(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (taskId) params.set("task", taskId);
    if (entryType) params.set("type", entryType);
    if (personId) params.set("person", personId);
    if (stationId) params.set("station", stationId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    router.push(`/dashboard/entries?${params.toString()}`);
  }, [q, taskId, entryType, personId, stationId, from, to, router]);

  const clear = useCallback(() => {
    setQ("");
    setTaskId("");
    setEntryType("");
    setPersonId("");
    setStationId("");
    setFrom("");
    setTo("");
    router.push("/dashboard/entries");
  }, [router]);

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
      <div className="min-w-[140px] flex-1">
        <label className="mb-1 block text-xs text-gray-500">Search note</label>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Note text"
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        />
      </div>
      <div className="w-40">
        <label className="mb-1 block text-xs text-gray-500">Task</label>
        <select
          value={taskId}
          onChange={(e) => setTaskId(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>{t.title}</option>
          ))}
        </select>
      </div>
      <div className="w-32">
        <label className="mb-1 block text-xs text-gray-500">Operation type</label>
        <select
          value={entryType}
          onChange={(e) => setEntryType(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All</option>
          <option value="meeting">Meeting</option>
          <option value="coding">Coding</option>
          <option value="review">Review</option>
          <option value="admin">Admin</option>
          <option value="support">Support</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="w-40">
        <label className="mb-1 block text-xs text-gray-500">Person</label>
        <select
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <div className="w-36">
        <label className="mb-1 block text-xs text-gray-500">Station</label>
        <select
          value={stationId}
          onChange={(e) => setStationId(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All</option>
          {stations.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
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
