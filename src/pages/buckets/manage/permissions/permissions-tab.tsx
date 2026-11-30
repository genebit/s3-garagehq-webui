import { useDenyKey } from "../hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Checkbox from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Button from "@/components/ui/button";
import { Trash } from "lucide-react";
import AllowKeyDialog from "./allow-key-dialog";
import { useMemo } from "react";
import { toast } from "sonner";
import { handleError } from "@/lib/utils";
import { useBucketContext } from "../context";
import { confirmDialog } from "@/lib/confirm";
import SortableTableHead from "@/components/ui/sortable-table-head";
import { useTableSort } from "@/hooks/useTableSort";

const PermissionsTab = () => {
  const { bucket, refetch } = useBucketContext();

  const denyKey = useDenyKey(bucket.id, {
    onSuccess: () => {
      toast.success("Key removed!");
      refetch();
    },
    onError: handleError,
  });

  const keys = useMemo(() => {
    return bucket?.keys.filter(
      (key) =>
        key.permissions.read !== false ||
        key.permissions.write !== false ||
        key.permissions.owner !== false
    );
  }, [bucket?.keys]);

  const { sort, sorted, toggle } = useTableSort(keys, {
    key: (key) => key.name || key.accessKeyId,
    aliases: (key) => key.bucketLocalAliases?.join(", "),
    // Granted permissions first when ascending.
    read: (key) => !key.permissions?.read,
    write: (key) => !key.permissions?.write,
    owner: (key) => !key.permissions?.owner,
  });

  const onRemove = async (id: string) => {
    const ok = await confirmDialog({
      title: "Remove this key's access?",
      description:
        "The key will lose all read, write and owner access to this bucket.",
      confirmText: "Remove",
      destructive: true,
    });
    if (ok) {
      denyKey.mutate({
        keyId: id,
        permissions: { read: true, write: true, owner: true },
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center space-y-0">
        <CardTitle className="flex-1 truncate">Access Keys</CardTitle>
        <AllowKeyDialog currentKeys={keys?.map((key) => key.accessKeyId)} />
      </CardHeader>

      <CardContent className="overflow-x-auto p-0">
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <SortableTableHead sortKey="key" sort={sort} onSort={toggle}>
                  Key
                </SortableTableHead>
                <SortableTableHead sortKey="aliases" sort={sort} onSort={toggle}>
                  Aliases
                </SortableTableHead>
                <SortableTableHead sortKey="read" sort={sort} onSort={toggle}>
                  Read
                </SortableTableHead>
                <SortableTableHead sortKey="write" sort={sort} onSort={toggle}>
                  Write
                </SortableTableHead>
                <SortableTableHead sortKey="owner" sort={sort} onSort={toggle}>
                  Owner
                </SortableTableHead>
                <TableHead />
              </TableRow>
            </TableHeader>

            <TableBody>
              {sorted.map((key, idx) => (
                <TableRow key={key.accessKeyId}>
                  <TableCell>{idx + 1}</TableCell>
                  <TableCell>
                    {key.name || key.accessKeyId?.substring(0, 8)}
                  </TableCell>
                  <TableCell>
                    {key.bucketLocalAliases?.join(", ") || "-"}
                  </TableCell>
                  <TableCell>
                    <Checkbox
                      checked={key.permissions?.read}
                      tabIndex={-1}
                      className="pointer-events-none"
                    />
                  </TableCell>
                  <TableCell>
                    <Checkbox
                      checked={key.permissions?.write}
                      tabIndex={-1}
                      className="pointer-events-none"
                    />
                  </TableCell>
                  <TableCell>
                    <Checkbox
                      checked={key.permissions?.owner}
                      tabIndex={-1}
                      className="pointer-events-none"
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      icon={Trash}
                      onClick={() => onRemove(key.accessKeyId)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default PermissionsTab;
