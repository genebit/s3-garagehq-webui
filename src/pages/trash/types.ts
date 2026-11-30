/** One deleted file or folder in a bucket's recycle bin. */
export type TrashItem = {
  id: string;
  bucket: string;
  bucketId: string;
  /** Where it was deleted from; ends in "/" for a folder. */
  key: string;
  isDir: boolean;
  size: number;
  /** Objects it holds: 1 for a file, everything inside for a folder. */
  count: number;
  deletedAt: string;
  deletedBy: string;
  /** When it will be deleted permanently. */
  expiresAt: string;
};

export type TrashList = {
  items: TrashItem[];
  /** Buckets whose recycle bin the user can see, even when empty. */
  buckets: string[];
  retentionSeconds: number;
};
