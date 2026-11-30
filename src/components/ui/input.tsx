import { cn } from "@/lib/utils";
import React, { forwardRef, InputHTMLAttributes } from "react";
import FormControl from "./form-control";
import { FieldValues } from "react-hook-form";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "form">;

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-8 w-full rounded-lg border border-control-line bg-control text-fg px-3 py-1 text-sm transition-[border-color,box-shadow] duration-150 ease-ui-out placeholder:text-fg-faint hover:border-fg-faint/40 focus-visible:border-fg-faint focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);

type InputFieldProps<T extends FieldValues> = Omit<
  React.ComponentPropsWithoutRef<typeof FormControl<T>>,
  "render"
> &
  InputProps & {
    inputClassName?: string;
  };

export const InputField = <T extends FieldValues>({
  form,
  name,
  title,
  className,
  inputClassName,
  ...props
}: InputFieldProps<T>) => {
  return (
    <FormControl
      form={form}
      name={name}
      title={title}
      className={className}
      render={(field) => (
        <Input {...props} {...field} className={inputClassName} />
      )}
    />
  );
};

export default Input;
