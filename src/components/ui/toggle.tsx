import { cn } from "@/lib/utils";
import React, { forwardRef, InputHTMLAttributes } from "react";
import FormControl from "./form-control";
import { FieldValues } from "react-hook-form";

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "form"> & {
  label?: string;
};

// A shadcn-style switch built on a native checkbox for form compatibility.
const Toggle = forwardRef<HTMLInputElement, ToggleProps>(
  ({ label, className, ...props }, ref) => {
    return (
      <label
        className={cn(
          "inline-flex cursor-pointer items-center justify-start gap-2 py-1 text-13 font-medium text-fg-dim",
          className
        )}
      >
        <span className="relative inline-flex">
          <input ref={ref} type="checkbox" className="peer sr-only" {...props} />
          <span className="h-5 w-9 rounded-full border border-control-line bg-control transition-colors peer-checked:border-[var(--ui-accent-border)] peer-checked:bg-[linear-gradient(180deg,var(--ui-accent-top),var(--ui-accent-bottom))] peer-focus-visible:ring-1 peer-focus-visible:ring-[var(--ui-focus)]" />
          <span className="absolute left-[3px] top-[3px] h-3.5 w-3.5 rounded-full bg-fg-faint shadow-sm transition-transform peer-checked:translate-x-4 peer-checked:bg-[var(--ui-accent-fg)]" />
        </span>
        {label}
      </label>
    );
  }
);

type ToggleFieldProps<T extends FieldValues> = Omit<
  React.ComponentPropsWithoutRef<typeof FormControl<T>>,
  "render"
> &
  ToggleProps & {
    inputClassName?: string;
  };

export const ToggleField = <T extends FieldValues>({
  form,
  name,
  title,
  className,
  inputClassName,
  ...props
}: ToggleFieldProps<T>) => {
  return (
    <FormControl
      form={form}
      name={name}
      title={title}
      className={className}
      render={(field) => (
        <Toggle
          {...props}
          {...field}
          className={inputClassName}
          checked={field.value || false}
          onChange={(e) => field.onChange(e.target.checked)}
        />
      )}
    />
  );
};

export default Toggle;
