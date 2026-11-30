import { LayoutGrid, List } from "lucide-react";
import Button from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewMode = "grid" | "list";

type Props = {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
  className?: string;
};

const options = [
  { value: "grid", label: "Grid view", icon: LayoutGrid },
  { value: "list", label: "List view", icon: List },
] as const;

/** Two pressed-state buttons switching between a grid and a list layout. */
const ViewToggle = ({ value, onChange, className }: Props) => (
  <div
    role="group"
    aria-label="Layout"
    className={cn("inline-flex shrink-0 rounded-md border p-0.5", className)}
  >
    {options.map((opt) => (
      <Button
        key={opt.value}
        variant="ghost"
        size="icon"
        aria-label={opt.label}
        aria-pressed={value === opt.value}
        title={opt.label}
        className={cn(
          "h-8 w-8",
          value === opt.value && "bg-accent text-accent-foreground"
        )}
        onClick={() => onChange(opt.value)}
      >
        <opt.icon size={16} />
      </Button>
    ))}
  </div>
);

export default ViewToggle;
