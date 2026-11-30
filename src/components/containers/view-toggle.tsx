import { LayoutGrid, List } from "lucide-react";
import Button from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewMode = "grid" | "list";

type Props = {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
  className?: string;
};

/**
 * Switches a collection between list and grid. Following Coolify's design
 * language it shows only the view that is not current, as one icon button:
 * the grid icon in list view, the list icon in grid view.
 */
const ViewToggle = ({ value, onChange, className }: Props) => {
  const next = value === "grid" ? "list" : "grid";
  const label = next === "grid" ? "Grid view" : "List view";
  const Icon = next === "grid" ? LayoutGrid : List;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={cn("shrink-0", className)}
      onClick={() => onChange(next)}
    >
      <Icon size={16} strokeWidth={1.75} />
    </Button>
  );
};

export default ViewToggle;
