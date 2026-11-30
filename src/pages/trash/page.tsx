import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleXIcon, Folder, Loader2, RotateCcw, Trash, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Page from "@/context/page-context";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import SortableTableHead from "@/components/ui/sortable-table-head";
import { useTableSort } from "@/hooks/useTableSort";
import { confirmDialog } from "@/lib/confirm";
import { cn, dayjs, handleError, readableBytes } from "@/lib/utils";
import FileTypeIcon from "@/pages/buckets/manage/browse/file-type-icon";
import { keyName } from "@/pages/buckets/manage/browse/browse-utils";
import { useDeleteTrashItem, useEmptyTrash, useRestoreTrashItem, useTrash } from "./hooks";
import { formatRetention, originalFolder } from "./trash-utils";
import { TrashItem } from "./types";

const ALL_BUCKETS = "";
/** Items this close to permanent deletion are highlighted. */
const SOON_MS = 3 * 86400 * 1000;

const TrashPage = () => {
  const { data, error, isLoading } = useTrash();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [bucket, setBucket] = useState(ALL_BUCKETS);
  const restore = useRestoreTrashItem();
  const remove = useDeleteTrashItem();
  const empty = useEmptyTrash();

  const items = data?.items;
  const buckets = useMemo(() => [...(data?.buckets || [])].sort(), [data?.buckets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter(
      (i) =>
        (bucket === ALL_BUCKETS || i.bucket === bucket) &&
        (!q || i.key.toLowerCase().includes(q))
    );
  }, [items, search, bucket]);

  const { sort, sorted, toggle } = useTableSort(filtered, {
    name: (i) => keyName(i.key),
    location: (i) => `${i.bucket}${originalFolder(i.key)}`,
    size: (i) => i.size,
    deleted: (i) => new Date(i.deletedAt),
    expires: (i) => new Date(i.expiresAt),
  });

  const retention = formatRetention(data?.retentionSeconds ?? 30 * 86400);

  const onRestore = async (item: TrashItem) => {
    try {
      await restore.mutateAsync({ bucket: item.bucket, id: item.id });
    } catch (err) {
      toast.error(`Couldn't restore "${keyName(item.key)}"`, {
        description: (err as Error)?.message,
        duration: 10000,
      });
      return;
    }
    const folder = originalFolder(item.key);
    toast.success(`Restored "${keyName(item.key)}" to ${item.bucket}${folder}`, {
      action: {
        label: "Open folder",
        onClick: () =>
          navigate(
            `/buckets/${item.bucketId}?tab=browse&prefix=${encodeURIComponent(folder.slice(1))}`
          ),
      },
    });
  };

  const onDelete = async (item: TrashItem) => {
    const ok = await confirmDialog({
      title: `Delete "${keyName(item.key)}" permanently?`,
      description: item.isDir
        ? `The folder and the ${item.count.toLocaleString()} file(s) in it will be deleted for good. This can't be undone.`
        : "The file will be deleted for good. This can't be undone.",
      confirmText: "Delete permanently",
      destructive: true,
    });
    if (!ok) return;
    try {
      await remove.mutateAsync({ bucket: item.bucket, id: item.id });
      toast.success(`Permanently deleted "${keyName(item.key)}"`);
    } catch (err) {
      handleError(err);
    }
  };

  const emptyBuckets = bucket === ALL_BUCKETS ? buckets : [bucket];
  const emptyCount = (items || []).filter((i) => emptyBuckets.includes(i.bucket)).length;

  const onEmpty = async () => {
    const ok = await confirmDialog({
      title: "Empty the recycle bin?",
      description: `All ${emptyCount.toLocaleString()} item(s) in the recycle bin${
        emptyBuckets.length === 1 ? ` of ${emptyBuckets[0]}` : ""
      } will be deleted for good. This can't be undone.`,
      confirmText: "Empty recycle bin",
      destructive: true,
    });
    if (!ok) return;
    try {
      await empty.mutateAsync(emptyBuckets);
      toast.success("Recycle bin emptied");
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="container">
      <Page title="Recycle Bin" />

      <p className="text-sm text-muted-foreground">
        Deleted files and folders stay here for {retention}, then they are deleted
        permanently.
      </p>

      <div className="mt-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <Input
          placeholder="Search deleted items..."
          aria-label="Search deleted items"
          className="sm:max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {buckets.length > 1 ? (
          <select
            aria-label="Bucket"
            value={bucket}
            onChange={(e) => setBucket(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value={ALL_BUCKETS}>All buckets</option>
            {buckets.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        ) : null}
        <div className="flex-1" />
        <Button
          variant="destructive"
          icon={Trash2}
          disabled={!emptyCount}
          loading={empty.isPending}
          onClick={onEmpty}
        >
          Empty recycle bin
        </Button>
      </div>

      <Card className="mt-5">
        <CardContent className="overflow-x-auto p-0">
          {error ? (
            <Alert variant="destructive">
              <CircleXIcon />
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableTableHead sortKey="name" sort={sort} onSort={toggle}>
                      Name
                    </SortableTableHead>
                    <SortableTableHead sortKey="location" sort={sort} onSort={toggle}>
                      Original location
                    </SortableTableHead>
                    <SortableTableHead sortKey="size" sort={sort} onSort={toggle}>
                      Size
                    </SortableTableHead>
                    <SortableTableHead sortKey="deleted" sort={sort} onSort={toggle}>
                      Deleted
                    </SortableTableHead>
                    <SortableTableHead sortKey="expires" sort={sort} onSort={toggle}>
                      Deleted permanently
                    </SortableTableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <div className="flex h-40 items-center justify-center">
                          <Loader2 size={24} className="animate-spin text-muted-foreground" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : !sorted.length ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-16 text-center text-muted-foreground">
                        {items?.length ? "No deleted items match." : "The recycle bin is empty."}
                      </TableCell>
                    </TableRow>
                  ) : null}

                  {sorted.map((item) => (
                    <TrashRow
                      key={`${item.bucket}/${item.id}`}
                      item={item}
                      busy={
                        (restore.isPending && restore.variables?.id === item.id) ||
                        (remove.isPending && remove.variables?.id === item.id)
                      }
                      onRestore={() => onRestore(item)}
                      onDelete={() => onDelete(item)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

type TrashRowProps = {
  item: TrashItem;
  busy: boolean;
  onRestore: () => void;
  onDelete: () => void;
};

const TrashRow = ({ item, busy, onRestore, onDelete }: TrashRowProps) => {
  const name = keyName(item.key);
  const expires = dayjs(item.expiresAt);
  const soon = expires.diff(dayjs()) < SOON_MS;

  return (
    <TableRow aria-label={name}>
      <TableCell>
        <span className="flex items-center gap-2 font-medium">
          {item.isDir ? (
            <Folder size={18} className="shrink-0 text-muted-foreground" />
          ) : (
            <FileTypeIcon name={name} size={18} className="shrink-0 text-muted-foreground" />
          )}
          <span className="max-w-[28ch] truncate" title={item.key}>
            {name}
          </span>
        </span>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        <span className="max-w-[32ch] truncate" title={`${item.bucket}${originalFolder(item.key)}`}>
          {item.bucket}
          {originalFolder(item.key)}
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap tabular-nums">
        {readableBytes(item.size)}
        {item.isDir ? (
          <span className="text-muted-foreground"> · {item.count.toLocaleString()} files</span>
        ) : null}
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm">
        <span title={dayjs(item.deletedAt).format("YYYY-MM-DD HH:mm")}>
          {dayjs(item.deletedAt).fromNow()}
        </span>
        {item.deletedBy ? (
          <span className="text-muted-foreground"> by {item.deletedBy}</span>
        ) : null}
      </TableCell>
      <TableCell
        className={cn("whitespace-nowrap text-sm", soon && "font-medium text-destructive")}
        title={expires.format("YYYY-MM-DD HH:mm")}
      >
        {expires.fromNow()}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          <Button
            variant="outline"
            size="sm"
            icon={RotateCcw}
            disabled={busy}
            onClick={onRestore}
          >
            Restore
          </Button>
          <Button
            variant="ghost"
            size="icon"
            icon={Trash}
            aria-label={`Delete ${name} permanently`}
            title="Delete permanently"
            disabled={busy}
            onClick={onDelete}
          />
        </div>
      </TableCell>
    </TableRow>
  );
};

export default TrashPage;
