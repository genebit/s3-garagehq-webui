import { Bucket } from "../types";
import { ArchiveIcon } from "lucide-react";
import { readableBytes } from "@/lib/utils";
import Button from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import SortableTableHead from "@/components/ui/sortable-table-head";
import { SortState } from "@/lib/sort";

type Item = Bucket & { aliases: string[] };

export type BucketSortKey = "name" | "usage" | "objects";

type Props = {
  items: Item[];
  sort: SortState<BucketSortKey>;
  onSort: (key: BucketSortKey) => void;
};

const BucketTable = ({ items, sort, onSort }: Props) => {
  return (
    <Card>
      <CardContent className="overflow-x-auto p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead sortKey="name" sort={sort} onSort={onSort}>
              Name
            </SortableTableHead>
            <SortableTableHead sortKey="usage" sort={sort} onSort={onSort}>
              Usage
            </SortableTableHead>
            <SortableTableHead sortKey="objects" sort={sort} onSort={onSort}>
              Objects
            </SortableTableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((bucket) => (
            <TableRow key={bucket.id}>
              <TableCell>
                <span className="flex items-center gap-3 font-medium">
                  <ArchiveIcon size={18} className="shrink-0" />
                  <span className="truncate">{bucket.aliases?.join(", ")}</span>
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {readableBytes(bucket.bytes)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {bucket.objects}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    href={`/buckets/${bucket.id}`}
                  >
                    Manage
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    href={`/buckets/${bucket.id}?tab=browse`}
                  >
                    Browse
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </CardContent>
    </Card>
  );
};

export default BucketTable;
