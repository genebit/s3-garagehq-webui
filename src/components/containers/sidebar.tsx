import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArchiveIcon,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  KeySquare,
  LayoutDashboard,
  LucideIcon,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Sparkles,
  Trash2,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Role, useAuth } from "@/hooks/useAuth";
import { PageContext, PageNav } from "@/context/page-context";
import { APP_VERSION } from "@/lib/consts";
import appStore from "@/stores/app-store";
import { openChangelog } from "@/stores/changelog-dialog";
import UserMenu from "./user-menu";

const managerRoles: Role[] = ["owner", "admin"];

type NavItem = {
  icon: LucideIcon;
  title: string;
  path: string;
  exact?: boolean;
  roles?: Role[];
};

const groups: { label?: string; items: NavItem[] }[] = [
  {
    items: [{ icon: LayoutDashboard, title: "Dashboard", path: "/", exact: true }],
  },
  {
    label: "Storage",
    items: [
      { icon: ArchiveIcon, title: "Buckets", path: "/buckets" },
      { icon: KeySquare, title: "Keys", path: "/keys" },
      { icon: Trash2, title: "Recycle Bin", path: "/recycle-bin" },
    ],
  },
  {
    label: "Administration",
    items: [
      { icon: HardDrive, title: "Cluster", path: "/cluster", roles: managerRoles },
      { icon: UsersRound, title: "Users", path: "/users", roles: managerRoles },
      { icon: ScrollText, title: "Logs", path: "/logs", roles: managerRoles },
    ],
  },
];

type Props = {
  /** Icons only (desktop). */
  collapsed?: boolean;
};

/**
 * The sidebar menu (Coolify's design language): grouped rows with 3D icon
 * tiles; the current page's tile is the accent. A page with its own menu
 * (a bucket) replaces the main menu; its back row shows the main menu again.
 */
const Sidebar = ({ collapsed = false }: Props) => {
  const { pathname } = useLocation();
  const page = useContext(PageContext);
  const auth = useAuth();
  const nav = page?.nav ?? null;
  const [showMain, setShowMain] = useState(false);

  // Opening another page with a menu shows that menu.
  useEffect(() => setShowMain(false), [nav?.title, nav?.parent]);

  const visibleGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (item) => !item.roles || (auth.role && item.roles.includes(auth.role))
      ),
    }))
    .filter((g) => g.items.length);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.path : pathname.startsWith(item.path);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <nav
        aria-label="Main"
        className={cn("min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-2", collapsed ? "px-[5px]" : "px-2")}
      >
        {nav && !showMain ? (
          <PageMenu nav={nav} collapsed={collapsed} onBack={() => setShowMain(true)} />
        ) : (
          <>
            {nav ? (
              <button
                type="button"
                onClick={() => setShowMain(false)}
                title={collapsed ? nav.title : undefined}
                className="mb-1 flex h-8 w-full items-center gap-2 rounded-md px-2 text-13 font-medium text-fg-dim transition-colors hover:bg-black/[0.04] hover:text-fg dark:hover:bg-white/[0.05]"
              >
                {!collapsed ? <span className="min-w-0 flex-1 truncate text-left">{nav.title}</span> : null}
                <ChevronRight size={12} className="shrink-0 text-fg-faint" />
              </button>
            ) : null}
            {visibleGroups.map((group, i) => (
              <div key={group.label ?? i} className={cn(i > 0 && "mt-2 border-t border-divider pt-2")}>
                {group.label && !collapsed ? (
                  <p className="px-2 pb-1 pt-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-fg-faint">
                    {group.label}
                  </p>
                ) : null}
                {group.items.map((item) => (
                  <NavRow
                    key={item.path}
                    to={item.path}
                    icon={item.icon}
                    title={item.title}
                    active={isActive(item)}
                    collapsed={collapsed}
                  />
                ))}
              </div>
            ))}
          </>
        )}
      </nav>

      <div className={cn("shrink-0 border-t border-divider py-2", collapsed ? "px-[5px]" : "px-2")}>
        {!collapsed ? (
          <button
            type="button"
            onClick={openChangelog}
            className="mb-1 flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-2xs text-fg-faint transition-colors hover:text-fg"
          >
            <Sparkles size={12} aria-hidden />
            What's new · v{APP_VERSION}
          </button>
        ) : null}
        <div className={cn("flex items-center gap-1", collapsed && "flex-col")}>
          <UserMenu variant="sidebar" collapsed={collapsed} />
          <SidebarToggle collapsed={collapsed} />
        </div>
      </div>
    </div>
  );
};

type NavRowProps = {
  to: string;
  icon?: LucideIcon;
  title: string;
  active: boolean;
  collapsed: boolean;
  danger?: boolean;
};

const NavRow = ({ to, icon: Icon, title, active, collapsed, danger }: NavRowProps) => (
  <Link
    to={to}
    aria-current={active ? "page" : undefined}
    aria-label={collapsed ? title : undefined}
    title={collapsed ? title : undefined}
    className={cn(
      "group/nav flex h-9 items-center gap-2.5 rounded-lg text-13 font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)]",
      collapsed ? "justify-center px-0" : "pl-1 pr-2.5",
      danger ? "text-error" : active ? "text-fg" : "text-fg-dim hover:text-fg"
    )}
  >
    <span className={cn("nav-tile", danger && "is-danger")}>
      {Icon ? <Icon size={16} strokeWidth={1.5} /> : null}
    </span>
    {!collapsed ? <span className="truncate">{title}</span> : null}
  </Link>
);

const PageMenu = ({
  nav,
  collapsed,
  onBack,
}: {
  nav: PageNav;
  collapsed: boolean;
  onBack: () => void;
}) => {
  const [searchParams] = useSearchParams();
  const current = searchParams.get(nav.param) || nav.items[0]?.name;

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        aria-label={`Back to ${nav.parent}`}
        title={collapsed ? nav.parent : undefined}
        className="relative mb-1 flex h-8 w-full items-center justify-center rounded-md text-13 font-medium text-fg transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
      >
        <ChevronLeft size={12} className={cn("text-fg-dim", !collapsed && "absolute left-2")} />
        {!collapsed ? nav.parent : null}
      </button>
      {!collapsed ? (
        <p className="truncate px-2 pb-1 pt-1.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-fg-faint">
          {nav.title}
        </p>
      ) : null}
      {nav.items.map((item, i) => (
        <div
          key={item.name}
          className={cn(item.danger && !nav.items[i - 1]?.danger && "mt-2 border-t border-divider pt-2")}
        >
          <NavRow
            to={`?${nav.param}=${encodeURIComponent(item.name)}`}
            icon={item.icon}
            title={item.title}
            active={current === item.name}
            collapsed={collapsed}
            danger={item.danger}
          />
        </div>
      ))}
    </>
  );
};

const SidebarToggle = ({ collapsed }: { collapsed: boolean }) => (
  <button
    type="button"
    onClick={appStore.toggleSidebar}
    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
    className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-faint transition-colors hover:bg-black/[0.04] hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-focus)] dark:hover:bg-white/[0.05] lg:inline-flex"
  >
    {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
  </button>
);

export default Sidebar;
