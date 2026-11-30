import { DownloadIcon, Folder } from "lucide-react";
import { API_URL } from "@/lib/api";
import { cn, dayjs, readableBytes } from "@/lib/utils";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import SortableTableHead from "@/components/ui/sortable-table-head";
import { keyName, objectPath, splitExtension } from "./browse-utils";
import FileTypeIcon from "./file-type-icon";
import { ObjectContextMenu, ObjectRowMenu } from "./object-menu";
import { nextSort } from "@/lib/sort";
import {
  dndProps,
  ObjectSortKey,
  ObjectViewProps,
  SORT_HINT,
  THUMBNAIL_EXTS,
} from "./object-views";

/** The list layout: one table row per file or folder. */
const ObjectTable = ({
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
  const onSort = (key: ObjectSortKey) => onSortChange(nextSort(sort, key));

  return (
  <Table>
    <TableHeader className="sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_hsl(var(--border))] [&_tr]:border-0">
      <TableRow className="hover:bg-transparent">
        <TableHead className="w-10">
          <Checkbox
            aria-label="Select all"
            className="align-middle"
            checked={allSelected}
            onCheckedChange={onToggleAll}
          />
        </TableHead>
        <SortableTableHead sortKey="name" sort={sort} onSort={onSort} title={SORT_HINT}>
          Name
        </SortableTableHead>
        <SortableTableHead sortKey="size" sort={sort} onSort={onSort} title={SORT_HINT}>
          Size
        </SortableTableHead>
        <SortableTableHead sortKey="modified" sort={sort} onSort={onSort} title={SORT_HINT}>
          Last Modified
        </SortableTableHead>
        <TableHead />
      </TableRow>
    </TableHeader>

    <TableBody>
      {status ? (
        <tr>
          <td colSpan={5}>{status}</td>
        </tr>
      ) : null}

      {rows.map((row) => {
        const name = keyName(row.key);
        const [base, ext] = row.isDir ? [name, ""] : splitExtension(name);
        const url = API_URL + objectPath(bucketName, row.key);
        const isSelected = selected.includes(row.key);
        const flashIndex = flash.keys.indexOf(row.key);

        return (
          <ObjectContextMenu
            // A new key restarts the highlight animation.
            key={flashIndex >= 0 ? `${row.key}:${flash.id}` : row.key}
            target={menuTarget(row.key)}
          >
            <TableRow
              {...dndProps(dnd, row)}
              data-state={isSelected ? "selected" : undefined}
              data-active={previewKey === row.key || undefined}
              className={cn(
                "group data-[active]:bg-accent data-[active]:shadow-[inset_2px_0_0_hsl(var(--primary))]",
                "data-[dragging]:opacity-50 data-[droppable]:shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.35)]",
                "data-[drop-target]:bg-primary/10 data-[drop-target]:shadow-[inset_0_0_0_2px_hsl(var(--primary))]",
                flashIndex >= 0 && "animate-row-flash"
              )}
              style={
                flashIndex >= 0 ? { animationDelay: `${flashIndex * 15}ms` } : undefined
              }
            >
              <td className="w-10 p-3">
                <Checkbox
                  aria-label={`Select ${name}`}
                  className="align-middle"
                  checked={isSelected}
                  // Shift-click would otherwise select text across rows.
                  onMouseDown={(e) => e.shiftKey && e.preventDefault()}
                  onClick={(e) => onCheckboxClick(row.key, e)}
                />
              </td>
              <td
                className="cursor-pointer p-3"
                role="button"
                aria-label={name}
                onClick={() => onOpen(row)}
              >
                <span className="flex w-full items-center font-normal">
                  {row.isDir ? (
                    <Folder size={20} className="mr-2 shrink-0 text-muted-foreground" />
                  ) : (
                    <RowIcon name={name} url={url} />
                  )}
                  <span className="max-w-[40vw] truncate">{base}</span>
                  {ext ? <span className="text-muted-foreground">{ext}</span> : null}
                </span>
              </td>
              <td className="whitespace-nowrap p-3">
                {row.isDir ? null : readableBytes(row.size)}
              </td>
              <td className="whitespace-nowrap p-3">
                {row.lastModified ? dayjs(row.lastModified).fromNow() : null}
              </td>
              <td className="w-auto !p-0">
                <span className="flex w-full flex-row justify-end gap-1 pr-2">
                  {!row.isDir ? (
                    <Button
                      icon={DownloadIcon}
                      variant="ghost"
                      size="icon"
                      aria-label={`Download ${name}`}
                      onClick={() => window.open(url + "?dl=1", "_blank")}
                    />
                  ) : null}
                  <ObjectRowMenu target={{ kind: "entry", key: row.key }} />
                </span>
              </td>
            </TableRow>
          </ObjectContextMenu>
        );
      })}
    </TableBody>
  </Table>
  );
};

const RowIcon = ({ name, url }: { name: string; url: string }) => {
  const ext = splitExtension(name)[1].slice(1).toLowerCase();
  if (THUMBNAIL_EXTS.includes(ext)) {
    return (
      <img
        src={url + "?thumb=1"}
        alt=""
        loading="lazy"
        draggable={false}
        className="mr-2 size-5 shrink-0 overflow-hidden object-cover"
      />
    );
  }
  return <FileTypeIcon name={name} size={20} className="mr-2 shrink-0 text-muted-foreground" />;
};

export default ObjectTable;
