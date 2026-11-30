import { createStore } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark";
export type BucketsView = "grid" | "list";
export type BrowseView = "grid" | "list";

type AppState = {
  mode: ThemeMode;
  bucketsView: BucketsView;
  /** Layout of the object browser, kept across folders and reloads. */
  browseView: BrowseView;
  browsePaneCollapsed: boolean;
  /** Desktop sidebar shows icons only. */
  sidebarCollapsed: boolean;
};

const store = createStore(
  persist<AppState>(
    () => ({
      mode: "dark",
      bucketsView: "grid",
      browseView: "list",
      browsePaneCollapsed: false,
      sidebarCollapsed: false,
    }),
    {
      name: "appdata",
    }
  )
);

const appStore = {
  ...store,
  setMode: (mode: ThemeMode) => store.setState({ mode }),
  toggleMode: () =>
    store.setState((s) => ({ mode: s.mode === "dark" ? "light" : "dark" })),
  setBucketsView: (bucketsView: BucketsView) => store.setState({ bucketsView }),
  setBrowseView: (browseView: BrowseView) => store.setState({ browseView }),
  setBrowsePaneCollapsed: (browsePaneCollapsed: boolean) =>
    store.setState({ browsePaneCollapsed }),
  toggleSidebar: () =>
    store.setState((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
};

export default appStore;
