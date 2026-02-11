interface EntryRow {
  id: string;
  task_id: string | null;
  person_id: string | null;
  station_id: string | null;
  note: string;
  entry_type: string;
  started_at: string;
  duration_minutes: number | null;
  quantity: number | null;
  source: string;
  created_at: string;
}

type CurrentParams = Record<string, string | undefined>;

interface EntriesListProps {
  entries: EntryRow[];
  tasksMap: Map<string, string>;
  peopleMap: Map<string, string>;
  stationsMap: Map<string, string>;
  currentParams: CurrentParams;
}

function personFilterHref(currentParams: CurrentParams, personId: string): string {
  const p = new URLSearchParams();
  if (currentParams.q) p.set("q", currentParams.q);
  if (currentParams.task) p.set("task", currentParams.task);
  if (currentParams.type) p.set("type", currentParams.type);
  p.set("person", personId);
  if (currentParams.station) p.set("station", currentParams.station);
  if (currentParams.from) p.set("from", currentParams.from);
  if (currentParams.to) p.set("to", currentParams.to);
  return `/dashboard/entries?${p.toString()}`;
}

export function EntriesList({ entries, tasksMap, peopleMap, stationsMap, currentParams }: EntriesListProps) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 dark:bg-gray-900">
          <tr>
            <th className="px-4 py-3 font-medium">Time</th>
            <th className="px-4 py-3 font-medium">Person</th>
            <th className="px-4 py-3 font-medium">Station</th>
            <th className="px-4 py-3 font-medium">Task</th>
            <th className="px-4 py-3 font-medium">Note</th>
            <th className="px-4 py-3 font-medium">Operation type</th>
            <th className="px-4 py-3 font-medium">Qty</th>
            <th className="px-4 py-3 font-medium">Duration</th>
            <th className="px-4 py-3 font-medium">Source</th>
          </tr>
        </thead>
        <tbody>
          {entries.length ? (
            entries.map((e) => (
              <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50/50 dark:hover:bg-gray-900/50">
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  {new Date(e.started_at).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {e.person_id ? (
                    <a
                      href={personFilterHref(currentParams, e.person_id)}
                      className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {peopleMap.get(e.person_id) ?? "—"}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  {e.station_id ? stationsMap.get(e.station_id) ?? "—" : "—"}
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  {e.task_id ? tasksMap.get(e.task_id) ?? "—" : "—"}
                </td>
                <td className="px-4 py-3 max-w-xs truncate">{e.note}</td>
                <td className="px-4 py-3">
                  <span className="rounded bg-gray-200 px-2 py-0.5 text-xs dark:bg-gray-700">
                    {e.entry_type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {e.quantity != null ? e.quantity : "—"}
                </td>
                <td className="px-4 py-3">
                  {e.duration_minutes != null ? `${e.duration_minutes} min` : "—"}
                </td>
                <td className="px-4 py-3 text-gray-500">{e.source}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                No entries yet. Use quick add above or add a slip by person.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
