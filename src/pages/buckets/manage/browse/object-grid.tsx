import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Folder } from "lucide-react";
import { API_URL } from "@/lib/api";
import { cn, dayjs, readableBytes } from "@/lib/utils";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SortDirection } from "@/lib/sort";
import { keyName, objectPath, splitExtension } from "./browse-utils";
import FileTypeIcon from "./file-type-icon";
import { ObjectContextMenu, ObjectRowMenu } from "./object-menu";
import {
  dndProps,
  ObjectRow,
  ObjectSortKey,
  ObjectViewProps,
  SORT_HINT,
  SORT_LABELS,
  THUMBNAIL_EXTS,
} from "./object-views";

/** The grid layout: a tile with a large icon or thumbnail per file or folder. */
const ObjectGrid = ({
  rows,
  bucketName,
  status,
  selected,
  allSelected,
  onToggleAll,
  onCheckboxClick,
  flash,
  previewKey,
  onOpen,
  menuTarget,
  sort,
  onSortChange,
  dnd,
}: ObjectViewProps) => {
  const selecting = selected.length > 0;

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex h-10 shrink-0 items-center gap-3 border-b bg-card px-3">
        <Checkbox
          aria-label="Select all"
          checked={allSelected}
          onCheckedChange={onToggleAll}
        />
        <span className="flex-1 text-sm font-medium text-muted-foreground">
          Select all
        </span>
        <SortMenu sort={sort} onSortChange={onSortChange} />
      </div>

      {status ?? (
        <ul
          aria-label="Files and folders"
          className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3 p-3"
        >
          {rows.map((row) => {
            const flashIndex = flash.keys.indexOf(row.key);
            return (
              <ObjectContextMenu
                // A new key restarts the highlight animation.
                key={flashIndex >= 0 ? `${row.key}:${flash.id}` : row.key}
                target={menuTarget(row.key)}
              >
                <Tile
                  {...dndProps(dnd, row)}
                  row={row}
                  bucketName={bucketName}
                  selected={selected.includes(row.key)}
                  selecting={selecting}
                  active={previewKey === row.key}
                  flashIndex={flashIndex}
                  onOpen={onOpen}
                  onCheckboxClick={onCheckboxClick}
                />
              </ObjectContextMenu>
            );
          })}
        </ul>
      )}
    </div>
  );
};

type TileProps = {
  row: ObjectRow;
  bucketName: string;
  selected: boolean;
  /** Something is selected, so every tile shows its checkbox. */
  selecting: boolean;
  active: boolean;
  flashIndex: number;
  onOpen: (row: ObjectRow) => void;
  onCheckboxClick: (key: string, e: React.MouseEvent) => void;
} & React.HTMLAttributes<HTMLLIElement>;

const Tile = ({
  row,
  bucketName,
  selected,
  selecting,
  active,
  flashIndex,
  onOpen,
  onCheckboxClick,
  className,
  style,
  ...props // Context-menu trigger handlers.
}: TileProps) => {
  const name = keyName(row.key);
  const [base, ext] = row.isDir ? [name, ""] : splitExtension(name);
  const url = API_URL + objectPath(bucketName, row.key);

  return (
    <li
      {...props}
      data-state={selected ? "selected" : undefined}
      data-active={active || undefined}
      className={cn(
        "group relative rounded-lg border bg-card transition-colors hover:bg-muted/50",
        "data-[state=selected]:border-primary/60 data-[state=selected]:bg-muted",
        "data-[active]:border-primary data-[active]:ring-1 data-[active]:ring-primary",
        "data-[dragging]:opacity-50 data-[droppable]:border-dashed data-[droppable]:border-primary/60",
        "data-[drop-target]:border-solid data-[drop-target]:border-primary data-[drop-target]:bg-primary/10 data-[drop-target]:ring-2 data-[drop-target]:ring-primary",
        flashIndex >= 0 && "animate-row-flash",
        className
      )}
      style={flashIndex >= 0 ? { ...style, animationDelay: `${flashIndex * 15}ms` } : style}
    >
      <button
        type="button"
        aria-label={name}
        title={name}
        onClick={() => onOpen(row)}
        className="flex w-full flex-col rounded-lg p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted/60">
          <TileIcon row={row} name={name} url={url} />
        </span>
        <span className="mt-2 flex w-full min-w-0 px-0.5 text-sm">
          <span className="truncate">{base}</span>
          {ext ? <span className="shrink-0 text-muted-foreground">{ext}</span> : null}
        </span>
        <span className="mt-0.5 px-0.5 text-xs text-muted-foreground">
          {row.isDir
            ? "Folder"
            : [readableBytes(row.size), row.lastModified ? dayjs(row.lastModified).fromNow() : null]
                .filter(Boolean)
                .join(" · ")}
        </span>
      </button>

      <Checkbox
        aria-label={`Select ${name}`}
        checked={selected}
        className={cn(
          "absolute left-3 top-3 bg-background shadow-sm transition-opacity",
          selected || selecting
            ? "opacity-100"
            : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        )}
        // Shift-click would otherwise select text across tiles.
        onMouseDown={(e) => e.shiftKey && e.preventDefault()}
        onClick={(e) => onCheckboxClick(row.key, e)}
      />

      <div className="absolute right-1.5 top-1.5 rounded-md bg-background/80 opacity-0 shadow-sm backdrop-blur transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <ObjectRowMenu target={{ kind: "entry", key: row.key }} />
      </div>
    </li>
  );
};

const TileIcon = ({ row, name, url }: { row: ObjectRow; name: string; url: string }) => {
  const [failed, setFailed] = useState(false);
  if (row.isDir) {
    return <Folder size={44} strokeWidth={1.25} className="text-muted-foreground" />;
  }
  const ext = splitExtension(name)[1].slice(1).toLowerCase();
  if (THUMBNAIL_EXTS.includes(ext) && !failed) {
    return (
      <img
        src={url + "?thumb=1&size=256"}
        alt=""
        loading="lazy"
        draggable={false}
        className="h-full w-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <FileTypeIcon name={name} size={44} strokeWidth={1.25} className="text-muted-foreground" />
  );
};

/** The grid has no column headers, so sorting lives in a menu. */
const SortMenu = ({
  sort,
  onSortChange,
}: Pick<ObjectViewProps, "sort" | "onSortChange">) => {
  const Icon = !sort ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
  const keys = Object.keys(SORT_LABELS) as ObjectSortKey[];
  const directions: [SortDirection, string][] = [
    ["asc", "Ascending"],
    ["desc", "Descending"],
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" title={SORT_HINT} className="h-8 gap-1.5 px-2">
          <Icon size={14} aria-hidden />
          {sort ? `Sort: ${SORT_LABELS[sort.key]}` : "Sort"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        {keys.map((key) => (
          <DropdownMenuItem
            key={key}
            onSelect={() => onSortChange({ key, direction: sort?.direction ?? "asc" })}
          >
            <Check className={cn(sort?.key !== key && "invisible")} /> {SORT_LABELS[key]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {directions.map(([direction, label]) => (
          <DropdownMenuItem
            key={direction}
            onSelect={() => onSortChange({ key: sort?.key ?? "name", direction })}
          >
            <Check className={cn(sort?.direction !== direction && "invisible")} /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ObjectGrid;
