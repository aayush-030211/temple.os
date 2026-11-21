import { useCallback, useRef } from "react";
import { Position, Size } from "@/types/os.types";
import { useWindowStore } from "@/stores/useWindowStore";

export type ResizeDirection = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

export function useResizableWindow(
  windowId: string,
  initialPosition: Position,
  initialSize: Size,
  minSize: Size
) {
  const isResizingRef = useRef(false);

  const startResize = useCallback(
    (direction: ResizeDirection, e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();

      isResizingRef.current = true;
      const startX = e.clientX;
      const startY = e.clientY;

      const startPos = { ...initialPosition };
      const startSize = { ...initialSize };

      const moveHandler = (moveEvent: PointerEvent) => {
        if (!isResizingRef.current) return;

        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        let newWidth = startSize.width;
        let newHeight = startSize.height;
        let newX = startPos.x;
        let newY = startPos.y;

        if (direction.includes("e")) {
          newWidth = Math.max(minSize.width, startSize.width + dx);
        }
        if (direction.includes("s")) {
          newHeight = Math.max(minSize.height, startSize.height + dy);
        }
        if (direction.includes("w")) {
          const possibleWidth = startSize.width - dx;
          if (possibleWidth >= minSize.width) {
            newWidth = possibleWidth;
            newX = startPos.x + dx;
          }
        }
        if (direction.includes("n")) {
          const possibleHeight = startSize.height - dy;
          if (possibleHeight >= minSize.height) {
            newHeight = possibleHeight;
            newY = startPos.y + dy;
          }
        }

        useWindowStore.getState().moveWindow(windowId, { x: newX, y: newY });
        useWindowStore.getState().resizeWindow(windowId, { width: newWidth, height: newHeight });
      };

      const upHandler = () => {
        isResizingRef.current = false;
        window.removeEventListener("pointermove", moveHandler);
        window.removeEventListener("pointerup", upHandler);
      };

      window.addEventListener("pointermove", moveHandler);
      window.addEventListener("pointerup", upHandler);
    },
    [windowId, initialPosition, initialSize, minSize]
  );

  return { startResize };
}
