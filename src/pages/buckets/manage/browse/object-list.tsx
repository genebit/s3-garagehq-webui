import { useEffect, useRef, useState } from "react";
import { CircleXIcon, Loader2 } from "lucide-react";
import Pagination from "@/components/ui/pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SortState, sortRows } from "@/lib/sort";
import { BrowseView } from "@/stores/app-store";
import { useBucketContext } from "../context";
import { useBrowseContext } from "./browse-context";
import { keyName, selectRange } from "./browse-utils";
import { useBrowseObjects } from "./hooks";
import ObjectGrid from "./object-grid";
import ObjectTable from "./object-table";
import { ObjectRow, ObjectSortKey, ObjectViewProps } from "./object-views";
import { MenuTarget } from "./use-object-menu-items";

const PAGE_SIZE = 50;

type Props = {
  view: BrowseView;
  search: string;
  selected: string[];
  onSelectedChange: (keys: string[]) => void;
  sort: SortState<ObjectSortKey>;
  onSortChange: (sort: SortState<ObjectSortKey>) => void;
};

/** Folders stay above files. Folders only have a name, so they follow the
 * name sort and otherwise keep the listing's order. */
const sortObjectRows = (rows: ObjectRow[], sort: SortState<ObjectSortKey>) => {
  if (!sort) return rows;
  const dirs = rows.filter((r) => r.isDir);
  const files = rows.filter((r) => !r.isDir);
  const { key, direction } = sort;
  return [
    ...(key === "name" ? sortRows(dirs, (r) => keyName(r.key), direction) : dirs),
    ...sortRows(
      files,
      key === "name"
        ? (r) => keyName(r.key)
        : key === "size"
          ? (r) => r.size
          : (r) => (r.lastModified ? new Date(r.lastModified) : null),
      direction
    ),
  ];
};

/** Loads one page of the current folder (or search) and shows it as a list
 * or a grid; selection, range selection and paging work the same in both. */
const ObjectList = ({
  view,
  search,
  selected,
  onSelectedChange,
  sort,
  onSortChange,
}: Props) => {
  const { bucketName } = useBucketContext();
  const browse = useBrowseContext();
  // S3 listing is cursor-based: cursors[i] is the token that loads page
  // i + 2, recorded as the user pages forward so Prev works.
  const [page, setPage] = useState(1);
  const [cursors, setCursors] = useState<string[]>([]);
  // Last checkbox clicked; shift-clicking another selects the rows between.
  const anchorRef = useRef<string | null>(null);
  const [flash, setFlash] = useState<{ id: number; keys: string[] }>({
    id: 0,
    keys: [],
  });

  const { data, error, isLoading } = useBrowseObjects(bucketName, {
    prefix: browse.prefix,
    limit: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(page > 1 ? { next: cursors[page - 2] } : {}),
  });

  const rows: ObjectRow[] = sortObjectRows(
    [
      ...(data?.prefixes || []).map((key) => ({ key, isDir: true })),
      ...(data?.objects || []).map((o) => ({
        key: (data?.prefix || "") + o.objectKey,
        isDir: false,
        size: o.size,
        lastModified: o.lastModified,
      })),
    ],
    sort
  );
  const allKeys = rows.map((r) => r.key);

  // Step back if the current page was emptied (e.g. after a bulk delete).
  useEffect(() => {
    if (data && page > 1 && rows.length === 0) {
      setPage((p) => p - 1);
    }
  }, [data, page, rows.length]);

  const onPageChange = (value: number) => {
    if (value > page) {
      if (!data?.nextToken) return;
      const token = data.nextToken;
      setCursors((prev) => [...prev.slice(0, page - 1), token]);
    }
    setPage(value);
    anchorRef.current = null;
    onSelectedChange([]);
  };

  const selectedOnPage = allKeys.filter((k) => selected.includes(k)).length;
  const allSelected = allKeys.length > 0 && selectedOnPage === allKeys.length;

  const onToggleAll = () => {
    anchorRef.current = null;
    onSelectedChange(allSelected ? [] : allKeys);
  };

  const onCheckboxClick = (key: string, e: React.MouseEvent) => {
    const checked = !selected.includes(key);
    const anchor = anchorRef.current;
    anchorRef.current = key;

    if (e.shiftKey && anchor && anchor !== key) {
      const res = selectRange(allKeys, selected, anchor, key, checked);
      onSelectedChange(res.selected);
      setFlash((f) => ({ id: f.id + 1, keys: res.changed }));
      return;
    }
    onSelectedChange(
      checked ? [...selected, key] : selected.filter((k) => k !== key)
    );
  };

  // Right-clicking an entry that's part of a multi-selection acts on all of it.
  const menuTarget = (key: string): MenuTarget =>
    selected.length > 1 && selected.includes(key)
      ? { kind: "selection", keys: selected }
      : { kind: "entry", key };

  const status = isLoading ? (
    <div className="flex h-[320px] items-center justify-center">
      <Loader2 size={28} className="animate-spin text-muted-foreground" />
    </div>
  ) : error ? (
    <div className="p-4">
      <Alert variant="destructive">
        <CircleXIcon />
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    </div>
  ) : !rows.length ? (
    <p className="py-16 text-center text-sm text-muted-foreground">
      {search ? `No matches for "${search}"` : "No objects"}
    </p>
  ) : null;

  const viewProps: ObjectViewProps = {
    rows,
    bucketName,
    status,
    selected,
    allSelected: allSelected ? true : selectedOnPage > 0 ? "indeterminate" : false,
    onToggleAll,
    onCheckboxClick,
    flash,
    previewKey: browse.previewKey,
    onOpen: (row) =>
      row.isDir ? browse.openFolder(row.key) : browse.openPreview(row.key),
    menuTarget,
    sort,
    onSortChange,
    dnd: browse.dnd,
  };

  const firstItem = (page - 1) * PAGE_SIZE + 1;
  const range = rows.length
    ? `Items ${firstItem}–${firstItem + rows.length - 1}`
    : "No items";
  const summary = search ? `Results for "${search}" · ${range}` : range;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {data?.truncated ? (
        <p className="shrink-0 border-b bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          Results may be incomplete — narrow your search.
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto">
        {view === "grid" ? <ObjectGrid {...viewProps} /> : <ObjectTable {...viewProps} />}
      </div>

      {data ? (
        <Pagination
          className="shrink-0 border-t px-3 py-2"
          page={page}
          hasNext={!!data.nextToken}
          onPageChange={onPageChange}
          summary={summary}
        />
      ) : null}
    </div>
  );
};

export default ObjectList;
