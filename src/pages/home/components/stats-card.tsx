import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

type Props = {
  title: string;
  value?: string | number | null;
  icon: LucideIcon;
  valueClassName?: string;
  children?: React.ReactNode;
};

/** A compact collection tile: an icon tile, the value, and an 11px label. */
const StatsCard = ({
  title,
  value,
  icon: Icon,
  valueClassName,
  children,
}: Props) => {
  return (
    <div className="rounded-xl border border-card-line bg-card-outer p-1.5 shadow-card">
      <div className="flex min-h-[72px] flex-row items-center gap-3 rounded-lg border border-well-line bg-well px-3.5 py-3 shadow-well">
        <span className="nav-tile">
          <Icon size={16} strokeWidth={1.5} />
        </span>

        <div className="min-w-0 flex-1">
          {children != null ? (
            children
          ) : (
            <p className={cn("truncate text-xl font-semibold tracking-tight text-fg", valueClassName)}>
              {typeof value === "undefined" ? "..." : value}
            </p>
          )}
          <p className="truncate text-2xs font-medium text-fg-faint">{title}</p>
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
