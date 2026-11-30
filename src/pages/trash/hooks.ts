import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { TrashItem, TrashList } from "./types";

const trashPath = (bucket: string, id?: string) =>
  `/trash/${encodeURIComponent(bucket)}${id ? `/${encodeURIComponent(id)}` : ""}`;

export const useTrash = () =>
  useQuery({
    queryKey: ["trash"],
    queryFn: () => api.get<TrashList>("/trash"),
  });

/** After a change to the bin, both the bin and the buckets' files changed. */
const useInvalidate = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["trash"] });
    queryClient.invalidateQueries({ queryKey: ["browse"] });
  };
};

export const useRestoreTrashItem = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ bucket, id }: { bucket: string; id: string }) =>
      api.post<TrashItem>(`${trashPath(bucket, id)}/restore`),
    onSettled: invalidate,
  });
};

export const useDeleteTrashItem = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ bucket, id }: { bucket: string; id: string }) =>
      api.delete(trashPath(bucket, id)),
    onSettled: invalidate,
  });
};

/** Permanently deletes everything in the recycle bins of `buckets`. */
export const useEmptyTrash = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (buckets: string[]) =>
      Promise.all(buckets.map((bucket) => api.delete(trashPath(bucket)))),
    onSettled: invalidate,
  });
};

export type BulkResult = { item: TrashItem; ok: boolean; error?: string };

/** Restores or permanently deletes several items, each on its own, so one
 * failure (say, a restore blocked by a file in its place) doesn't stop the
 * others. Resolves with every item's outcome. */
export const useBulkTrash = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ action, items }: { action: "restore" | "delete"; items: TrashItem[] }) => {
      const results = await Promise.allSettled(
        items.map((item) =>
          action === "restore"
            ? api.post(`${trashPath(item.bucket, item.id)}/restore`)
            : api.delete(trashPath(item.bucket, item.id))
        )
      );
      return results.map(
        (res, i): BulkResult =>
          res.status === "fulfilled"
            ? { item: items[i], ok: true }
            : { item: items[i], ok: false, error: (res.reason as Error)?.message || "Unknown error" }
      );
    },
    onSettled: invalidate,
  });
};
