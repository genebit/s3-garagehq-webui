import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import React, { forwardRef } from "react";

type Props = React.ComponentPropsWithoutRef<"div"> & {
  onClick?: () => void;
  onRemove?: () => void;
};

const Chips = forwardRef<HTMLDivElement, Props>(
  ({ className, children, onRemove, ...props }, ref) => {
    const Comp = props.onClick ? "button" : "div";

    return (
      <Comp
        ref={ref as never}
        className={cn(
          "inline-flex h-7 cursor-default flex-row items-center gap-1 rounded-full border border-control-line bg-control px-2.5 text-13 text-fg",
          className
        )}
        {...(props as any)}
      >
        {children}
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove"
            className="-mr-1.5 ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-fg-faint transition-colors hover:bg-error/15 hover:text-error"
          >
            <X size={14} />
          </button>
        ) : null}
      </Comp>
    );
  }
);

export default Chips;
