import { useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import Button from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmDialog } from "@/lib/confirm";
import { handleError } from "@/lib/utils";
import { useBucketContext } from "../context";
import { useRemoveBucket } from "../hooks";

/** Irreversible actions on a bucket, kept apart from everyday settings. */
const DangerZoneTab = () => {
  const { bucket, bucketName } = useBucketContext();
  const navigate = useNavigate();
  const objects = bucket.objects ?? 0;

  const removeBucket = useRemoveBucket({
    onSuccess: () => {
      toast.success(`Removed bucket "${bucketName}"`);
      navigate("/buckets", { replace: true });
    },
    onError: handleError,
  });

  const onRemove = async () => {
    const ok = await confirmDialog({
      title: `Remove bucket "${bucketName}"?`,
      description:
        "The bucket, its aliases and its key permissions are deleted for good. This can't be undone.",
      confirmText: "Remove bucket",
      destructive: true,
    });
    if (ok) {
      removeBucket.mutate(bucket.id);
    }
  };

  return (
    <Card className="max-w-3xl">
      <CardHeader className="block">
        <CardTitle className="text-error">Danger zone</CardTitle>
        <CardDescription>Actions here can't be undone.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 border-error/25 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-fg">Remove this bucket</p>
          <p className="mt-0.5 text-13 text-fg-faint">
            Garage only removes empty buckets.{" "}
            {objects > 0
              ? `This one still holds ${objects.toLocaleString()} object${objects === 1 ? "" : "s"}, counting its recycle bin: delete them and empty its recycle bin first.`
              : "This bucket is empty."}
          </p>
        </div>
        <Button
          variant="destructive"
          icon={Trash2}
          loading={removeBucket.isPending}
          onClick={onRemove}
          className="shrink-0"
        >
          Remove bucket
        </Button>
      </CardContent>
    </Card>
  );
};

export default DangerZoneTab;
