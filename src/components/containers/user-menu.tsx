import { ChevronsUpDown, Github, KeyRound, LogOut, Moon, Sparkles, Sun } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useStore } from "zustand";
import api from "@/lib/api";
import * as utils from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { APP_VERSION } from "@/lib/consts";
import appStore from "@/stores/app-store";
import { openChangelog } from "@/stores/changelog-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ChangePasswordDialog from "./change-password-dialog";

type Props = {
  /** "sidebar": a full-width account row; "avatar": just the initials. */
  variant?: "sidebar" | "avatar";
  /** Sidebar collapsed to icons: the row shows only the initials tile. */
  collapsed?: boolean;
};

const UserMenu = ({ variant = "avatar", collapsed }: Props) => {
  const auth = useAuth();
  const mode = useStore(appStore, (s) => s.mode);
  const [pwOpen, setPwOpen] = useState(false);

  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      window.location.href = utils.url("/auth/login");
    },
    onError: (err) => {
      toast.error(err?.message || "Unknown error");
    },
  });

  if (!auth.user) {
    return null;
  }

  const initial = auth.user.username.slice(0, 1).toUpperCase();
  const canChangePassword = auth.user.id !== "__legacy__";

  const tile = (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--ui-accent-border)] bg-[linear-gradient(180deg,var(--ui-accent-top),var(--ui-accent-bottom))] text-[11px] font-semibold text-[var(--ui-accent-fg)]">
      {initial}
    </span>
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {variant === "sidebar" ? (
            <button
              type="button"
              aria-label="Account menu"
              title={collapsed ? auth.user.username : undefined}
              className={cn(
                "flex h-9 min-w-0 items-center gap-2 rounded-lg text-left text-13 font-medium text-fg-dim transition-colors hover:bg-black/[0.04] hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)] dark:hover:bg-white/[0.05]",
                collapsed ? "w-9 justify-center" : "flex-1 px-1.5"
              )}
            >
              {tile}
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate">{auth.user.username}</span>
                  <ChevronsUpDown size={14} className="shrink-0 text-fg-faint" />
                </>
              ) : null}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Account menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-black/[0.05] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)] dark:hover:bg-white/[0.06]"
            >
              {tile}
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={variant === "sidebar" ? "start" : "end"}
          side={variant === "sidebar" ? "top" : "bottom"}
          className="w-60"
        >
          <DropdownMenuLabel>
            <p className="truncate">{auth.user.username}</p>
            <p className="truncate text-xs font-normal capitalize text-fg-faint">
              {auth.user.role}
              {auth.user.email ? ` · ${auth.user.email}` : ""}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => appStore.toggleMode()}>
            {mode === "dark" ? <Sun /> : <Moon />}
            {mode === "dark" ? "Light mode" : "Dark mode"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={openChangelog}>
            <Sparkles />
            What's new
            <span className="ml-auto text-xs text-fg-faint">v{APP_VERSION}</span>
          </DropdownMenuItem>
          {canChangePassword ? (
            <DropdownMenuItem onSelect={() => setPwOpen(true)}>
              <KeyRound />
              Change password
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <a href="https://github.com/khairul169/garage-webui" target="_blank" rel="noreferrer">
              <Github />
              <span className="min-w-0">
                <span className="block truncate">A fork of khairul169/garage-webui</span>
                <span className="block text-xs text-fg-faint">by Gene T. Bitara</span>
              </span>
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-error focus:text-error [&_svg]:text-error"
            onSelect={() => logout.mutate()}
          >
            <LogOut />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </>
  );
};

export default UserMenu;
