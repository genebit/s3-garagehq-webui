import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { API_URL } from "@/lib/api";
import { readableBytes } from "@/lib/utils";
import { useBucketContext } from "../context";
import { describeCount } from "./browse-utils";

type PreparedArchive = {
  token: string;
  name: string;
  files: number;
  bytes: number;
};

/** Downloads keys (folders with everything in them) as one ZIP. The server
 * first checks the selection, so problems show up as an error toast; the ZIP
 * then streams as a normal browser download, which shows its progress. */
export const useDownloadArchive = (prefix: string) => {
  const { bucketName } = useBucketContext();
  const bucket = encodeURIComponent(bucketName);
  const prepare = useMutation({
    mutationFn: (keys: string[]) =>
      api.post<PreparedArchive>(`/archive/${bucket}`, { body: { keys, prefix } }),
  });

  const run = async (keys: string[]) => {
    if (!keys.length) return;
    const toastId = toast.loading(`Preparing a ZIP of ${describeCount(keys)}…`);

    let archive: PreparedArchive;
    try {
      archive = await prepare.mutateAsync(keys);
    } catch (err) {
      toast.error("Couldn't create the ZIP", {
        id: toastId,
        description: (err as Error)?.message,
        duration: 10000,
      });
      return;
    }

    const link = document.createElement("a");
    link.href = `${API_URL}/archive/${bucket}/${archive.token}`;
    link.download = archive.name;
    document.body.appendChild(link);
    link.click();
    link.remove();

    toast.success(`Downloading "${archive.name}"`, {
      id: toastId,
      description: `${archive.files.toLocaleString()} file${archive.files === 1 ? "" : "s"}, ${readableBytes(archive.bytes)}. Your browser shows the download's progress.`,
    });
  };

  return { run, isPending: prepare.isPending };
};
