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
