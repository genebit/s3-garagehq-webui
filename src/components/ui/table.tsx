import { cn } from "@/lib/utils";
import { forwardRef, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

const Table = forwardRef<HTMLTableElement, HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-13", className)}
      {...props}
    />
  )
);

const TableHeader = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("bg-black/[0.02] dark:bg-card-outer [&_tr]:border-b [&_tr]:border-divider", className)} {...props} />
));

const TableBody = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
));

const TableRow = forwardRef<
  HTMLTableRowElement,
  HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b border-divider transition-colors duration-150 hover:bg-row-hover data-[state=selected]:bg-black/[0.04] dark:data-[state=selected]:bg-white/[0.045]",
      className
    )}
    {...props}
  />
));

const TableHead = forwardRef<
  HTMLTableCellElement,
  ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-10 px-4 text-left align-middle text-13 font-medium text-fg-faint",
      className
    )}
    {...props}
  />
));

const TableCell = forwardRef<
  HTMLTableCellElement,
  TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn("h-12 px-4 py-2.5 align-middle", className)}
    {...props}
  />
));

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
