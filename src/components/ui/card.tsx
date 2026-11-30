import { cn } from "@/lib/utils";
import { forwardRef, HTMLAttributes } from "react";

// Layer cards (Coolify's design language): a soft outer box with a small
// title row (CardHeader) around an inset well (CardContent) that holds the
// content. Content that should touch the well's edges (tables, lists) uses
// <CardContent className="p-0">.

const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex flex-col rounded-xl border border-card-line bg-card-outer p-1.5 text-fg shadow-card",
        className
      )}
      {...props}
    />
  )
);

const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2 px-2 pb-2.5 pt-1",
        className
      )}
      {...props}
    />
  )
);

const CardTitle = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("text-13 font-semibold text-fg-dim", className)}
      {...props}
    />
  )
);

const CardDescription = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("mt-0.5 text-2xs text-fg-faint", className)}
    {...props}
  />
));

const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "relative min-w-0 rounded-lg border border-well-line bg-well p-4 shadow-well",
        className
      )}
      {...props}
    />
  )
);

const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-center px-2 pb-1 pt-2.5", className)}
      {...props}
    />
  )
);

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
