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
