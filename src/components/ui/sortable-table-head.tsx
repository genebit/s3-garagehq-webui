import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { SortState } from "@/lib/sort";
import { TableHead } from "./table";

type Props<K extends string> = {
  sortKey: K;
  sort: SortState<K>;
  onSort: (key: K) => void;
  children: React.ReactNode;
  className?: string;
  /** Extra hint shown on hover, e.g. when only part of the data is sorted. */
  title?: string;
};

/** A column header that sorts the table when clicked. The sorted column is
 * marked with an arrow and `aria-sort`; clicking it again flips the order. */
const SortableTableHead = <K extends string>({
  sortKey,
  sort,
  onSort,
  children,
  className,
  title,
}: Props<K>) => {
  const direction = sort?.key === sortKey ? sort.direction : null;
  const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <TableHead
      aria-sort={
        direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"
      }
      className={cn("px-1.5", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        title={title}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          direction && "text-foreground"
        )}
      >
        {children}
        <Icon
          size={14}
          aria-hidden
          className={cn("shrink-0", direction ? "opacity-100" : "opacity-40")}
        />
      </button>
    </TableHead>
  );
};

export default SortableTableHead;
