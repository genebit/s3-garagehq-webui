import { useMemo, useState } from "react";
import { nextSort, SortState, SortValue, sortRows } from "@/lib/sort";

export type SortColumns<T, K extends string> = Record<K, (row: T) => SortValue>;

/**
 * Sort state for a table: `sorted` is `rows` in the chosen order, and
 * `toggle(key)` is what a column header calls when clicked. Pass `state` and
 * `onChange` to keep the sort somewhere else (to survive a remount).
 */
export const useTableSort = <T, K extends string>(
  rows: readonly T[] | undefined,
  columns: SortColumns<T, K>,
  options: {
    initial?: SortState<NoInfer<K>>;
    state?: SortState<NoInfer<K>>;
    onChange?: (sort: SortState<NoInfer<K>>) => void;
  } = {}
) => {
  const [local, setLocal] = useState<SortState<K>>(options.initial ?? null);
  const sort = options.onChange ? (options.state ?? null) : local;
  const setSort = options.onChange ?? setLocal;

  const sorted = useMemo(() => {
    if (!rows) return [];
    if (!sort) return [...rows];
    return sortRows(rows, columns[sort.key], sort.direction);
    // `columns` is usually an inline object; it only matters through `sort`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort]);

  return {
    sort,
    sorted,
    toggle: (key: K) => setSort(nextSort(sort, key)),
  };
};
