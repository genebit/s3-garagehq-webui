// Pure helpers for the recycle bin, kept free of React so they can be unit
// tested.

const UNITS: [number, string][] = [
  [86400, "day"],
  [3600, "hour"],
  [60, "minute"],
  [1, "second"],
];

/** How long items are kept, e.g. 2592000 → "30 days", 7200 → "2 hours". */
export const formatRetention = (seconds: number) => {
  const [size, unit] = UNITS.find(([size]) => seconds >= size) ?? UNITS[3];
  const n = Math.round(seconds / size);
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
};

/** Folder an item was deleted from, for display: "/docs/2024/". */
export const originalFolder = (key: string) => {
  const trimmed = key.endsWith("/") ? key.slice(0, -1) : key;
  return "/" + trimmed.slice(0, trimmed.lastIndexOf("/") + 1);
};

/** Key of an item across buckets: ids are unique per bucket. */
export const trashKey = (item: { bucket: string; id: string }) => `${item.bucket}/${item.id}`;

const items = (n: number) => `${n.toLocaleString()} item${n === 1 ? "" : "s"}`;

/** The message after a bulk restore or delete: what worked, what didn't and
 * why (each distinct reason once). `kind` is "success" when nothing failed. */
export const bulkOutcome = (
  action: "restore" | "delete",
  results: { ok: boolean; error?: string }[]
) => {
  const done = results.filter((r) => r.ok).length;
  const failed = results.length - done;
  const verb = action === "restore" ? "Restored" : "Permanently deleted";
  const failVerb = action === "restore" ? "restored" : "deleted";
  const reasons = [...new Set(results.filter((r) => !r.ok).map((r) => r.error))].join("; ");

  if (!failed) return { kind: "success" as const, title: `${verb} ${items(done)}` };
  return {
    kind: "error" as const,
    title: done
      ? `${verb} ${items(done)}, but ${items(failed)} couldn't be ${failVerb}`
      : `Couldn't ${action === "restore" ? "restore" : "delete"} ${items(failed)}`,
    description: reasons,
  };
};
