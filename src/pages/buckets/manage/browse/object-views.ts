import { SortState } from "@/lib/sort";
import { MenuTarget } from "./use-object-menu-items";
import { ObjectDnd } from "./use-object-dnd";

export type ObjectSortKey = "name" | "size" | "modified";

/** One file or folder shown in the browser. */
export type ObjectRow = {
  key: string;
  isDir: boolean;
  size?: number;
  lastModified?: Date;
};

/** What the list and grid layouts need to render the same entries. Both get
 * the rows in display order; selection, menus and opening work the same. */
export type ObjectViewProps = {
  rows: ObjectRow[];
  bucketName: string;
  /** Shown instead of the rows while loading, on error, or when empty. */
  status: React.ReactNode;
  selected: string[];
  /** true, false, or "indeterminate" when only some rows are selected. */
  allSelected: boolean | "indeterminate";
  onToggleAll: () => void;
  onCheckboxClick: (key: string, e: React.MouseEvent) => void;
  /** Rows whose selection was just changed by a range select, in order. */
  flash: { id: number; keys: string[] };
  previewKey: string | null;
  onOpen: (row: ObjectRow) => void;
  menuTarget: (key: string) => MenuTarget;
  sort: SortState<ObjectSortKey>;
  onSortChange: (sort: SortState<ObjectSortKey>) => void;
  dnd: ObjectDnd;
};

/** Drag-and-drop props and state attributes for one entry: every entry can
 * be dragged, folders also accept drops. */
export const dndProps = (dnd: ObjectDnd, row: ObjectRow) => ({
  ...dnd.sourceProps(row.key),
  ...(row.isDir ? dnd.targetProps(row.key) : {}),
  "data-dragging": dnd.dragging?.includes(row.key) || undefined,
  "data-droppable": (row.isDir && dnd.canDrop(row.key)) || undefined,
  "data-drop-target": dnd.dropTarget === row.key || undefined,
});

export const SORT_HINT = "Sorts the items on this page";

export const SORT_LABELS: Record<ObjectSortKey, string> = {
  name: "Name",
  size: "Size",
  modified: "Last Modified",
};

/** Image types the backend can make thumbnails of. */
export const THUMBNAIL_EXTS = ["jpg", "jpeg", "png", "gif"];
