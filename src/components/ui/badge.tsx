import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { HTMLAttributes } from "react";

// Labels (roles, tags) are small pills. Statuses follow Coolify's design
// language: a bare 6px dot in the status color and plain text, no fill.
const badgeVariants = cva("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap", {
  variants: {
    variant: {
      default:
        "h-5 rounded-full border border-[var(--ui-accent-border)] bg-[linear-gradient(180deg,var(--ui-accent-top),var(--ui-accent-bottom))] px-2 text-xs font-medium text-[var(--ui-accent-fg)]",
      secondary:
        "h-5 rounded-full border border-control-line bg-control px-2 text-xs font-medium text-fg-dim",
      outline:
        "h-5 rounded-full border border-control-line px-2 text-xs font-medium text-fg-dim",
      destructive:
        "h-5 rounded-full border border-error/30 bg-error/10 px-2 text-xs font-medium text-error",
      success: "h-6 text-13 text-fg-dim dark:text-fg [&>.status-dot]:text-success",
      warning: "h-6 text-13 text-fg-dim dark:text-fg [&>.status-dot]:text-warning",
      error: "h-6 text-13 text-fg-dim dark:text-fg [&>.status-dot]:text-error",
    },
  },
  defaultVariants: {
    variant: "secondary",
  },
});

type BadgeProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof badgeVariants>;

const STATUS = ["success", "warning", "error"];

const Badge = ({ className, variant, children, ...props }: BadgeProps) => (
  <div className={cn(badgeVariants({ variant }), className)} {...props}>
    {variant && STATUS.includes(variant) ? <span className="status-dot" aria-hidden /> : null}
    {children}
  </div>
);

export { Badge, badgeVariants };
