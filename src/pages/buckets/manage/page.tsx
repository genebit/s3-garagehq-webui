import { useParams } from "react-router-dom";
import { useBucket } from "./hooks";
import Page, { PageNav } from "@/context/page-context";
import TabView, { Tab } from "@/components/containers/tab-view";
import {
  ChartLine,
  CircleXIcon,
  FolderSearch,
  LockKeyhole,
  TriangleAlert,
} from "lucide-react";
import OverviewTab from "./overview/overview-tab";
import PermissionsTab from "./permissions/permissions-tab";
import DangerZoneTab from "./danger-zone/danger-zone-tab";
import BrowseTab from "./browse/browse-tab";
import { BucketContext } from "./context";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMemo } from "react";

const ManageBucketPage = () => {
  const { id } = useParams();
  const { data, error, isLoading, refetch } = useBucket(id);
  const auth = useAuth();
  const canManage = !!auth.isManager;

  const tabs = useMemo<Tab[]>(() => {
    const list: Tab[] = [
      {
        name: "overview",
        title: "Overview",
        icon: ChartLine,
        Component: OverviewTab,
      },
    ];

    // Key/permission management is reserved for owners and admins.
    if (canManage) {
      list.push({
        name: "permissions",
        title: "Permissions",
        icon: LockKeyhole,
        Component: PermissionsTab,
      });
    }

    list.push({
      name: "browse",
      title: "Browse",
      icon: FolderSearch,
      Component: BrowseTab,
    });

    // Removing the bucket is reserved for owners and admins.
    if (canManage) {
      list.push({
        name: "danger",
        title: "Danger Zone",
        icon: TriangleAlert,
        Component: DangerZoneTab,
        danger: true,
      });
    }

    return list;
  }, [canManage]);

  const name = data?.globalAliases[0];

  // From lg up the bucket's sections live in the sidebar instead of tabs.
  const nav = useMemo<PageNav>(
    () => ({
      parent: "Buckets",
      title: name || "Bucket",
      param: "tab",
      items: tabs.map((t) => ({
        name: t.name,
        title: t.title || t.name,
        icon: t.icon,
        danger: t.danger,
      })),
    }),
    [name, tabs]
  );

  return (
    <>
      <Page
        title={name || "Manage Bucket"}
        prev="/buckets"
        nav={nav}
      />

      {isLoading && (
        <div className="flex h-full items-center justify-center">
          <Loader2 size={32} className="animate-spin text-muted-foreground" />
        </div>
      )}

      {error != null && (
        <Alert variant="destructive">
          <CircleXIcon />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {data && (
        <div>
          <BucketContext.Provider
            value={{ bucket: data, refetch, bucketName: name || "", canManage }}
          >
            <TabView tabs={tabs} className="lg:hidden" contentClassName="lg:mt-0" />
          </BucketContext.Provider>
        </div>
      )}
    </>
  );
};

export default ManageBucketPage;
