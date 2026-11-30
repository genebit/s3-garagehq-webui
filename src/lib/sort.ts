// Pure helpers for sorting table rows by a column, kept free of React so they
// can be unit tested.

export type SortDirection = "asc" | "desc";

export type SortState<K extends string = string> = {
  key: K;
  direction: SortDirection;
} | null;

/** A column's value for sorting. Empty values (null, undefined, "") always
 * sort last, whatever the direction. */
export type SortValue = string | number | boolean | Date | null | undefined;

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

const isEmpty = (v: SortValue) => v === null || v === undefined || v === "";

const toComparable = (v: Exclude<SortValue, null | undefined>) =>
  v instanceof Date ? v.getTime() : typeof v === "boolean" ? Number(v) : v;

/** Compares two column values in ascending order: numbers and dates
 * numerically, strings naturally ("file2" before "file10") and ignoring case. */
export const compareValues = (a: SortValue, b: SortValue): number => {
  const ca = isEmpty(a) ? null : toComparable(a!);
  const cb = isEmpty(b) ? null : toComparable(b!);
  if (ca === null || cb === null) return ca === cb ? 0 : ca === null ? 1 : -1;
  if (typeof ca === "number" && typeof cb === "number") return ca - cb;
  return collator.compare(String(ca), String(cb));
};

/** Returns a sorted copy of `rows`. Ties keep their original order. */
export const sortRows = <T>(
  rows: readonly T[],
  value: (row: T) => SortValue,
  direction: SortDirection
): T[] => {
  const sign = direction === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, v: value(row) }))
    .sort((a, b) => {
      // Empty values stay last in both directions.
      if (isEmpty(a.v) !== isEmpty(b.v)) return isEmpty(a.v) ? 1 : -1;
      return sign * compareValues(a.v, b.v) || a.index - b.index;
    })
    .map((x) => x.row);
};

/** The sort after clicking `key`'s header: a new column starts ascending,
 * the sorted column flips direction. */
export const nextSort = <K extends string>(
  current: SortState<K>,
  key: K
): SortState<K> =>
  current?.key === key
    ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
    : { key, direction: "asc" };
