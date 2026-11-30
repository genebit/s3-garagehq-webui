import { useRef, useState } from "react";
import { canMoveInto, keyName } from "./browse-utils";

/** Drag data type for entries dragged inside the browser; dragging files in
 * from the desktop carries "Files" instead and is handled as an upload. */
export const DRAG_TYPE = "application/x-garage-webui-keys";

export type DragSourceProps = {
  draggable: true;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
};

export type DropTargetProps = {
  onDragEnter: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
};

export type ObjectDnd = {
  /** Keys being dragged, or null when nothing is. */
  dragging: string[] | null;
  /** The folder the dragged entries are over and could be dropped into. */
  dropTarget: string | null;
  /** Whether the dragged entries can be dropped into `dest`. */
  canDrop: (dest: string) => boolean;
  sourceProps: (key: string) => DragSourceProps;
  targetProps: (dest: string) => DropTargetProps;
};

/** A small badge naming what is dragged, used as the drag image. */
const setDragImage = (e: React.DragEvent, keys: string[]) => {
  const badge = document.createElement("div");
  badge.textContent = keys.length === 1 ? keyName(keys[0]) : `${keys.length} items`;
  badge.className =
    "fixed left-0 top-[-1000px] max-w-xs truncate rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow-lg";
  document.body.appendChild(badge);
  e.dataTransfer.setDragImage(badge, -12, -12);
  setTimeout(() => badge.remove(), 0);
};

/**
 * Dragging entries onto folders to move them. Dragging an entry that is part
 * of the selection drags the whole selection. `onDrop` gets the dragged keys
 * and the destination folder ("" for the bucket root).
 */
export const useObjectDnd = (
  selected: string[],
  onDrop: (keys: string[], dest: string) => void
): ObjectDnd => {
  const [dragging, setDraggingState] = useState<string[] | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  // Drag events can arrive before React re-renders with the new state, so
  // drop checks read the dragged keys from a ref.
  const draggingRef = useRef<string[] | null>(null);
  const setDragging = (keys: string[] | null) => {
    draggingRef.current = keys;
    setDraggingState(keys);
  };

  const canDrop = (dest: string) => !!dragging && canMoveInto(dest, dragging);
  const accepts = (e: React.DragEvent, dest: string) =>
    e.dataTransfer.types.includes(DRAG_TYPE) &&
    !!draggingRef.current &&
    canMoveInto(dest, draggingRef.current);

  const end = () => {
    setDragging(null);
    setDropTarget(null);
  };

  return {
    dragging,
    dropTarget,
    canDrop,

    sourceProps: (key) => ({
      draggable: true,
      onDragStart: (e) => {
        const keys = selected.includes(key) ? selected : [key];
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(keys));
        e.dataTransfer.setData("text/plain", keys.map(keyName).join("\n"));
        setDragImage(e, keys);
        setDragging(keys);
      },
      onDragEnd: end,
    }),

    targetProps: (dest) => {
      const over = (e: React.DragEvent) => {
        if (!accepts(e, dest)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        setDropTarget(dest);
      };
      return {
        onDragEnter: over,
        onDragOver: over,
        onDragLeave: (e) => {
          // Moving onto a child of the target is not leaving it.
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setDropTarget((t) => (t === dest ? null : t));
        },
        onDrop: (e) => {
          const keys = draggingRef.current;
          if (!keys || !accepts(e, dest)) return;
          e.preventDefault();
          e.stopPropagation();
          end();
          onDrop(keys, dest);
        },
      };
    },
  };
};
