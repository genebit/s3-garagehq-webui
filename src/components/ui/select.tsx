import { cn } from "@/lib/utils";
import { ComponentPropsWithoutRef, forwardRef } from "react";
import BaseSelect from "react-select";
import Creatable from "react-select/creatable";

type Props = ComponentPropsWithoutRef<typeof BaseSelect> & {
  creatable?: boolean;
  onCreateOption?: (inputValue: string) => void;
};

const Select = forwardRef<any, Props>(({ creatable, ...props }, ref) => {
  const Comp = creatable ? Creatable : BaseSelect;

  return (
    <Comp
      ref={ref}
      unstyled
      classNames={{
        // Marks the portaled menu so ancestor Radix layers (e.g. Dialog) can
        // recognize clicks on it as "inside" and not dismiss on selection.
        menuPortal: () => "select-menu-portal",
        control: (p) =>
          cn(
            "flex min-h-8 w-full rounded-lg border border-control-line bg-control px-3 text-sm text-fg transition-colors",
            p.isFocused && "border-fg-faint ring-1 ring-[var(--ui-focus)]",
            p.isMulti && "py-1.5 flex flex-row gap-2 items-center flex-wrap",
            p.isMulti && p.hasValue ? "h-auto px-2 py-1" : null
          ),
        placeholder: () => "text-fg-faint",
        input: () => "text-fg",
        menuList: () =>
          "z-50 mt-1 overflow-hidden rounded-[10px] border border-menu-line bg-menu p-1 text-fg shadow-menu",
        noOptionsMessage: () => "py-4 text-13 text-fg-faint",
        option: (p) =>
          cn(
            "!cursor-pointer rounded-md px-2 py-1.5 text-13 text-fg",
            p.isSelected || p.isFocused ? "bg-black/[0.06] dark:bg-white/[0.07]" : null
          ),
        singleValue: () => "text-fg",
        multiValue: () =>
          "mr-1 mt-0.5 flex flex-row items-center rounded-full border border-control-line bg-control pl-2 text-xs text-fg",
        multiValueRemove: () =>
          "px-1.5 py-1 rounded-r-full text-fg-faint hover:text-error",
      }}
      noOptionsMessage={() =>
        creatable ? "Type something to add..." : undefined
      }
      menuPortalTarget={
        typeof document !== "undefined" ? document.body : undefined
      }
      styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
      {...props}
    />
  );
});

export default Select;
