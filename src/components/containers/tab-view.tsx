import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

export type Tab = {
  name: string;
  title?: string;
  icon?: LucideIcon;
  Component?: () => JSX.Element | null;
  /** Irreversible actions: shown last, in the error color. */
  danger?: boolean;
};

type Props = {
  tabs: Tab[];
  name?: string;
  className?: string;
  contentClassName?: string;
};

const TabView = ({
  tabs,
  name = "tab",
  className,
  contentClassName,
}: Props) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const curTab = searchParams.get(name) || tabs[0].name;

  const content = useMemo(() => {
    const Comp = tabs.find((tab) => tab.name === curTab)?.Component;
    return Comp ? <Comp /> : null;
  }, [curTab, tabs]);

  return (
    <>
      <div
        className={cn(
          "inline-flex h-9 max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-chrome bg-panel p-0.5 text-fg-faint",
          className
        )}
      >
        {tabs.map(({ icon: Icon, ...tab }) => (
          <button
            key={tab.name}
            type="button"
            onClick={() => {
              setSearchParams((params) => {
                params.set(name, tab.name);
                return params;
              });
            }}
            className={cn(
              "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-13 font-medium transition-colors",
              curTab === tab.name
                ? "bg-black/[0.06] text-fg dark:bg-white/[0.08]"
                : "hover:text-fg",
              tab.danger && "text-error hover:text-error"
            )}
          >
            {Icon ? <Icon size={14} strokeWidth={1.75} /> : null}
            <span>{tab.title || tab.name}</span>
          </button>
        ))}
      </div>

      <div className={cn("mt-4", contentClassName)}>{content}</div>
    </>
  );
};

export default TabView;
