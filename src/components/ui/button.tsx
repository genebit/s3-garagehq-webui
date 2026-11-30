import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, LucideIcon } from "lucide-react";
import { ButtonHTMLAttributes, forwardRef } from "react";
import { Link } from "react-router-dom";

// Tactile buttons (Coolify's design language): a 2px bottom depth edge, a
// 1px lift on hover, pressed into the edge on click. Ghost and link buttons
// stay flat.
const raised =
  "shadow-[0_2px_0_var(--ui-depth)] hover:-translate-y-px hover:shadow-[0_3px_0_var(--ui-depth)] active:translate-y-0.5 active:shadow-none disabled:translate-y-0 disabled:shadow-none";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent text-13 font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-100 ease-ui-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: cn(
          raised,
          "border-[var(--ui-accent-border)] bg-[linear-gradient(180deg,var(--ui-accent-top),var(--ui-accent-bottom))] text-[var(--ui-accent-fg)] [--ui-depth:var(--ui-accent-edge)]"
        ),
        secondary: cn(
          raised,
          "border-black/[0.09] bg-white text-fg dark:border-white/[0.08] dark:bg-white/[0.06]"
        ),
        outline: cn(
          raised,
          "border-black/[0.09] bg-white text-fg dark:border-white/[0.08] dark:bg-white/[0.06]"
        ),
        destructive: cn(
          raised,
          "border-black/[0.09] bg-white text-error focus-visible:ring-error dark:border-white/[0.08] dark:bg-white/[0.06]"
        ),
        ghost: "text-fg-dim hover:bg-black/[0.05] hover:text-fg dark:hover:bg-white/[0.06]",
        link: "text-fg underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 px-2.5",
        sm: "h-7 px-2 text-xs",
        lg: "h-9 px-4 text-sm",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    href?: string;
    target?: "_blank" | "_self" | "_parent" | "_top";
    icon?: LucideIcon;
    loading?: boolean;
    /** @deprecated compat with the old daisyui API; prefer `variant`. */
    color?: "primary" | "ghost" | string;
    /** @deprecated compat with the old daisyui API; prefer `size="icon"`. */
    shape?: "circle" | string;
  };

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      href,
      target,
      icon: Icon,
      loading,
      color,
      shape,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    // Map legacy daisyui-style props onto shadcn variants.
    const resolvedVariant =
      variant ??
      (color === "primary" ? "default" : color === "ghost" ? "ghost" : "outline");

    const isIconOnly = (Icon || shape === "circle") && !children;
    const resolvedSize = size ?? (isIconOnly ? "icon" : "default");

    const classes = cn(
      buttonVariants({ variant: resolvedVariant, size: resolvedSize }),
      shape === "circle" && "rounded-full",
      className
    );

    const content = (
      <>
        {loading ? (
          <Loader2 size={15} className="animate-spin" />
        ) : Icon ? (
          <Icon size={15} strokeWidth={1.75} />
        ) : null}
        {children}
      </>
    );

    if (href) {
      if (href.startsWith("http")) {
        return (
          <a href={href} target={target} className={classes}>
            {content}
          </a>
        );
      }
      return (
        <Link to={href} target={target} className={classes}>
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        {...props}
      >
        {content}
      </button>
    );
  }
);

export { buttonVariants };
export default Button;
