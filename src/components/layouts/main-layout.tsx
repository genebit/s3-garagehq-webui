import { PageContext } from "@/context/page-context";
import { Fragment, Suspense, useContext, useEffect } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useStore } from "zustand";
import { MenuIcon, X } from "lucide-react";
import Sidebar from "../containers/sidebar";
import { useDisclosure } from "@/hooks/useDisclosure";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/consts";
import appStore from "@/stores/app-store";
import garageLogo from "@/assets/garage-logo.svg";
import UserMenu from "../containers/user-menu";
import ThemeToggle from "../containers/theme-toggle";
import UploadPanel from "../containers/upload-panel";
import WhatsNew from "../containers/whats-new";

/*
 * The app shell follows Coolify's "floating" navigation: the top bar groups
 * and the sidebar are framed panels floating over a dotted canvas, and the
 * page content scrolls on that canvas between them. Below lg a sticky top
 * bar and a drawer replace them.
 */
const MainLayout = () => {
  const sidebar = useDisclosure();
  const { pathname } = useLocation();
  const auth = useAuth();
  const collapsed = useStore(appStore, (s) => s.sidebarCollapsed);

  useEffect(() => {
    if (sidebar.isOpen) {
      sidebar.onClose();
    }
  }, [pathname]);

  if (auth.isLoading) {
    return null;
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/auth/login" />;
  }

  // Developers may only reach their dashboard, the buckets area, their keys
  // and the recycle bin; send them to the dashboard from anywhere else.
  if (auth.isDeveloper) {
    const allowed =
      pathname === "/" ||
      pathname === "/buckets" ||
      pathname.startsWith("/buckets/") ||
      pathname === "/keys" ||
      pathname === "/recycle-bin";
    if (!allowed) {
      return <Navigate to="/" replace />;
    }
  }

  return (
    <div
      data-app-shell
      className="dot-canvas relative flex h-screen max-h-dvh flex-col overflow-hidden text-fg"
      style={{ "--sidebar-w": collapsed ? "3.25rem" : "14rem" } as React.CSSProperties}
    >
      {/* Desktop top bar and sidebar */}
      <DesktopTopBar collapsed={collapsed} />
      <aside
        data-sidebar
        aria-label="Sidebar"
        className="float-panel fixed bottom-2 left-2 top-16 z-30 hidden w-[var(--sidebar-w)] overflow-hidden bg-sidebar transition-[width] duration-200 ease-ui-out lg:block"
      >
        <Sidebar collapsed={collapsed} />
      </aside>

      {/* Mobile top bar and drawer */}
      <MobileTopBar onMenu={sidebar.onOpen} />
      {sidebar.isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 animate-in fade-in-0" onClick={sidebar.onClose} />
          <div className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col border-r border-chrome bg-sidebar animate-in slide-in-from-left-8">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-divider pl-4 pr-2">
              <Brand />
              <button
                type="button"
                aria-label="Close menu"
                onClick={sidebar.onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-faint hover:text-fg"
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Sidebar />
            </div>
          </div>
        </div>
      ) : null}

      <main data-page-content className="min-h-0 flex-1 overflow-y-auto lg:ml-[calc(var(--sidebar-w)+1rem)] lg:pt-16 lg:transition-[margin] lg:duration-200">
        <div className="px-4 pb-10 pt-5 sm:px-6 lg:pl-2 lg:pr-4 lg:pt-1">
          <PageTitle />
          <Suspense>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <UploadPanel />
      <WhatsNew />
    </div>
  );
};

const Brand = ({ compact = false }: { compact?: boolean }) => (
  <Link to="/" className="flex min-w-0 items-center gap-2" aria-label="Garage Web UI home">
    <img src={garageLogo} alt="" className="h-6 w-6 shrink-0" />
    {!compact ? (
      <span className="flex min-w-0 items-baseline gap-1.5">
        <span className="truncate text-[15px] font-semibold tracking-tight text-fg">Garage</span>
        <span className="text-[10.5px] font-medium text-fg-faint">v{APP_VERSION}</span>
      </span>
    ) : null}
  </Link>
);

/** Where the current page sits: its section, and whether it is nested (a
 * page with a "prev", like a bucket, whose name is then the heading). */
const useCrumbs = () => {
  const page = useContext(PageContext);
  const { pathname } = useLocation();
  const section = pathname.split("/").filter(Boolean)[0];
  const sectionTitle = section
    ? section.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Dashboard";
  return { page, section, sectionTitle, nested: !!page?.prev };
};

const Crumbs = () => {
  const { page, section, sectionTitle, nested } = useCrumbs();

  return (
    <div className="flex min-w-0 items-center gap-2 text-13">
      {nested ? (
        <Fragment>
          <Link
            to={page?.prev || `/${section}`}
            className="shrink-0 font-medium text-fg-faint transition-colors hover:text-fg"
          >
            {sectionTitle}
          </Link>
          <span className="text-fg-faint/60" aria-hidden>
            /
          </span>
          <h1 className="truncate font-semibold text-fg">{page?.title}</h1>
        </Fragment>
      ) : (
        <span className="truncate font-medium text-fg">{page?.title || sectionTitle}</span>
      )}
    </div>
  );
};

/** Top-level pages show their title as the page heading (nested pages show
 * it in the top bar instead). */
const PageTitle = () => {
  const { page, nested } = useCrumbs();
  if (nested || !page?.title) return null;
  return <h1 className="mb-5 text-2xl font-semibold tracking-tight text-fg">{page.title}</h1>;
};

const DesktopTopBar = ({ collapsed }: { collapsed: boolean }) => {
  const page = useContext(PageContext);
  const { nested } = useCrumbs();

  return (
    <header data-topbar className="pointer-events-none fixed inset-x-2 top-2 z-40 hidden h-12 items-stretch gap-2 lg:flex">
      <div className="float-panel pointer-events-auto flex min-w-0 max-w-[calc(100%-12rem)] items-stretch">
        <div
          className={cn(
            "flex w-[calc(var(--sidebar-w)-1px)] shrink-0 items-center transition-[width] duration-200 ease-ui-out",
            collapsed ? "justify-center" : "px-4"
          )}
        >
          <Brand compact={collapsed} />
        </div>
        {nested ? (
          <div className="flex min-w-0 items-center border-l border-chrome px-4">
            <Crumbs />
          </div>
        ) : null}
      </div>

      <div className="flex-1" />

      <div className="float-panel pointer-events-auto flex shrink-0 items-center gap-1 px-1.5">
        {page?.actions}
        <ThemeToggle />
      </div>
    </header>
  );
};

const MobileTopBar = ({ onMenu }: { onMenu: () => void }) => {
  const page = useContext(PageContext);

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-1 border-b border-chrome bg-panel/95 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
      <Link
        to="/"
        aria-label="Garage Web UI home"
        className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.04] dark:bg-white/[0.06]"
      >
        <img src={garageLogo} alt="" className="h-[18px] w-[18px]" />
      </Link>
      <div className="min-w-0 flex-1">
        <Crumbs />
      </div>
      {page?.actions}
      <ThemeToggle />
      <UserMenu variant="avatar" />
      <button
        type="button"
        aria-label="Open menu"
        onClick={onMenu}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-fg-dim hover:text-fg"
      >
        <MenuIcon size={18} />
      </button>
    </header>
  );
};

export default MainLayout;
