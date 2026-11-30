import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api from "@/lib/api";
import { confirmDialog } from "@/lib/confirm";
import { handleError } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { formatRetention } from "@/pages/trash/trash-utils";
import { useBucketContext } from "../context";
import { useDeleteObjects } from "./hooks";
import { describeCount, describeFailures, describeKeys } from "./browse-utils";

/** Asks for confirmation, then moves the keys (folders with everything in
 * them) to the recycle bin, with an Undo in the toast. `onDeleted` runs with
 * the keys that were moved. */
export const useDeleteKeys = (onDeleted: (keys: string[]) => void) => {
  const { bucketName } = useBucketContext();
  const { trashRetentionSeconds } = useAuth();
  const queryClient = useQueryClient();
  const deleteObjects = useDeleteObjects(bucketName);
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["browse", bucketName] });
    queryClient.invalidateQueries({ queryKey: ["trash"] });
  };

  const undo = async (trashIds: string[]) => {
    const results = await Promise.allSettled(
      trashIds.map((id) =>
        api.post(`/trash/${encodeURIComponent(bucketName)}/${encodeURIComponent(id)}/restore`)
      )
    );
    refresh();
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length) {
      toast.error("Some items couldn't be restored", {
        description: (failed[0] as PromiseRejectedResult).reason?.message,
      });
    } else {
      toast.success("Restored");
    }
  };

  const run = async (keys: string[]) => {
    if (!keys.length) return false;

    const ok = await confirmDialog({
      title:
        keys.length === 1
          ? `Delete ${keys[0].endsWith("/") ? "folder" : "file"}?`
          : `Delete ${keys.length} items?`,
      description: `${describeKeys(keys).replace(/^./, (c) => c.toUpperCase())} will be moved to the recycle bin, where you can restore ${keys.length === 1 ? "it" : "them"} for ${formatRetention(trashRetentionSeconds)}.`,
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return false;

    let results;
    try {
      results = await deleteObjects.mutateAsync(keys);
    } catch (err) {
      handleError(err);
      return false;
    } finally {
      // Refresh even after a partial failure so the list matches reality.
      refresh();
    }

    const moved = results.filter((r) => r.ok);
    const failed = results.filter((r) => !r.ok);
    const trashIds = moved.flatMap((r) => (r.ok ? [r.trashId] : []));

    if (moved.length) {
      toast.success(`Moved ${describeCount(moved.map((r) => r.key))} to the recycle bin`, {
        action: { label: "Undo", onClick: () => undo(trashIds) },
        duration: 8000,
      });
      onDeleted(moved.map((r) => r.key));
    }
    if (failed.length) {
      toast.error(`Couldn't delete ${describeFailures(failed.map((r) => r.key))}`, {
        description: failed[0].ok ? undefined : failed[0].error,
        duration: 10000,
      });
    }
    return failed.length === 0;
  };

  return { run, isPending: deleteObjects.isPending };
};
