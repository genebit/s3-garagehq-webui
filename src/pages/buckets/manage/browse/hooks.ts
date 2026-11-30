import api, { APIError } from "@/lib/api";
import {
  useMutation,
  UseMutationOptions,
  useQuery,
} from "@tanstack/react-query";
import {
  GetObjectsResult,
  ObjectInfo,
  PutObjectPayload,
  UseBrowserObjectOptions,
} from "./types";
import { objectPath, TEXT_PREVIEW_BYTES } from "./browse-utils";

export const useBrowseObjects = (
  bucket: string,
  options?: UseBrowserObjectOptions
) => {
  return useQuery({
    queryKey: ["browse", bucket, options],
    queryFn: () =>
      api.get<GetObjectsResult>(`/browse/${bucket}`, { params: options }),
  });
};

export const usePutObject = (
  bucket: string,
  options?: UseMutationOptions<any, Error, PutObjectPayload>
) => {
  return useMutation({
    // The object is sent as the raw request body (folders have none).
    mutationFn: (body) =>
      api.put(objectPath(bucket, body.key), { body: body.file ?? undefined }),
    ...options,
  });
};

export const useDeleteObject = (
  bucket: string,
  options?: UseMutationOptions<any, Error, { key: string; recursive?: boolean }>
) => {
  return useMutation({
    mutationFn: (data) =>
      api.delete(objectPath(bucket, data.key), {
        params: { recursive: data.recursive },
      }),
    ...options,
  });
};

/** Outcome of moving one key to the recycle bin. */
export type TrashResult =
  | { key: string; ok: true; trashId: string }
  | { key: string; ok: false; error: string };

/** Moves keys (folders with everything in them) to the recycle bin, each on
 * its own, so one failure doesn't hide what the others did. */
export const useDeleteObjects = (
  bucket: string,
  options?: UseMutationOptions<TrashResult[], Error, string[]>
) => {
  return useMutation({
    mutationFn: async (keys) => {
      const results = await Promise.allSettled(
        keys.map((key) =>
          api.delete<{ trashId: string }>(objectPath(bucket, key))
        )
      );
      return results.map((res, i): TrashResult =>
        res.status === "fulfilled"
          ? { key: keys[i], ok: true, trashId: res.value.trashId }
          : { key: keys[i], ok: false, error: (res.reason as Error)?.message || "Unknown error" }
      );
    },
    ...options,
  });
};

export type MoveResult = {
  moved: number;
  /** Items that could not be moved; the others were. */
  failed: { item: string; error: string }[];
};

export const useMoveObjects = (
  bucket: string,
  options?: UseMutationOptions<
    MoveResult,
    Error,
    { items: string[]; destination: string }
  >
) => {
  return useMutation({
    mutationFn: (body) =>
      api.post<MoveResult>(`/browse/${encodeURIComponent(bucket)}`, { body }),
    ...options,
  });
};

export const useRenameObject = (
  bucket: string,
  options?: UseMutationOptions<
    { key: string; moved: number },
    APIError,
    { key: string; name: string }
  >
) => {
  return useMutation({
    mutationFn: ({ key, name }) =>
      api.patch<{ key: string; moved: number }>(objectPath(bucket, key), {
        body: { name },
      }),
    ...options,
  });
};

export const useObjectInfo = (bucket: string, key: string | null) => {
  return useQuery<ObjectInfo, APIError>({
    queryKey: ["browse", bucket, "info", key],
    queryFn: () => api.get<ObjectInfo>(objectPath(bucket, key!)),
    enabled: !!key,
    retry: false,
  });
};

/** The first TEXT_PREVIEW_BYTES of a text file, via a ranged request. */
export const useTextPreview = (url: string | null, etag?: string) => {
  return useQuery({
    queryKey: ["text-preview", url, etag],
    enabled: !!url,
    retry: false,
    queryFn: async () => {
      const res = await fetch(url!, {
        credentials: "include",
        headers: { Range: `bytes=0-${TEXT_PREVIEW_BYTES - 1}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    },
  });
};
