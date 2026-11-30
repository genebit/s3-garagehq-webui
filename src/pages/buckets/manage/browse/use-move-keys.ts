import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { handleError } from "@/lib/utils";
import { useBucketContext } from "../context";
import { describeCount, describeFailures, folderLabel } from "./browse-utils";
import { useMoveObjects } from "./hooks";

/** Moves keys (folders with everything in them) into a folder and reports
 * the outcome: a success toast, and an error naming every item that could
 * not be moved. `onMoved` gets the keys that did move. */
export const useMoveKeys = (onMoved?: (keys: string[]) => void) => {
  const { bucketName } = useBucketContext();
  const queryClient = useQueryClient();
  const moveObjects = useMoveObjects(bucketName);

  const run = async (keys: string[], destination: string) => {
    if (!keys.length) return false;
    const where = folderLabel(destination, bucketName);
    const toastId = toast.loading(`Moving ${describeCount(keys)} to "${where}"…`);

    try {
      const res = await moveObjects.mutateAsync({ items: keys, destination });
      const failedKeys = res.failed.map((f) => f.item);
      const moved = keys.filter((k) => !failedKeys.includes(k));

      if (failedKeys.length) {
        toast.error(
          moved.length
            ? `Moved ${describeCount(moved)}, but ${describeFailures(failedKeys)} could not be moved.`
            : `Couldn't move ${describeFailures(failedKeys)}.`,
          {
            id: toastId,
            description: [...new Set(res.failed.map((f) => f.error))].join("; "),
            duration: 10000,
          }
        );
      } else {
        toast.success(`Moved ${describeCount(keys)} to "${where}"`, { id: toastId });
      }

      if (moved.length) onMoved?.(moved);
      return failedKeys.length === 0;
    } catch (err) {
      toast.dismiss(toastId);
      handleError(err);
      return false;
    } finally {
      queryClient.invalidateQueries({ queryKey: ["browse", bucketName] });
    }
  };

  return { run, isPending: moveObjects.isPending };
};
