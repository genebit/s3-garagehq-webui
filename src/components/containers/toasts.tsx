import { Toaster } from "sonner";
import { useStore } from "zustand";
import appStore from "@/stores/app-store";

/** Toasts as compact neutral cards: only the status icon carries color. */
const Toasts = () => {
  const mode = useStore(appStore, (s) => s.mode);

  return (
    <Toaster
      theme={mode}
      gap={8}
      toastOptions={{
        style: {
          background: "var(--ui-panel)",
          border: "1px solid var(--ui-card-border)",
          color: "var(--ui-fg)",
          borderRadius: "12px",
          boxShadow: "var(--ui-menu-shadow)",
          fontFamily: "inherit",
          fontSize: "13px",
          maxWidth: "26rem",
        },
        classNames: {
          title: "!font-medium",
          description: "!text-fg-faint",
          success: "[&_[data-icon]]:!text-success",
          error: "[&_[data-icon]]:!text-error",
          warning: "[&_[data-icon]]:!text-warning",
          info: "[&_[data-icon]]:!text-fg-faint",
          actionButton:
            "!h-7 !rounded-md !border !border-[var(--ui-accent-border)] !bg-[linear-gradient(180deg,var(--ui-accent-top),var(--ui-accent-bottom))] !px-2.5 !text-xs !font-medium !text-[var(--ui-accent-fg)] !shadow-[0_2px_0_var(--ui-accent-edge)]",
          cancelButton: "!h-7 !rounded-md !text-xs",
          closeButton: "!border-card-line !bg-panel !text-fg-faint",
        },
      }}
    />
  );
};

export default Toasts;
