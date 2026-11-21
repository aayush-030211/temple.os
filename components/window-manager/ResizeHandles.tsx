import React from "react";
import { ResizeDirection } from "@/hooks/useResizableWindow";

interface ResizeHandlesProps {
  onStartResize: (direction: ResizeDirection, e: React.PointerEvent) => void;
}

export const ResizeHandles: React.FC<ResizeHandlesProps> = ({ onStartResize }) => {
  return (
    <>
      {/* North */}
      <div
        className="absolute top-0 left-3 right-3 h-2 cursor-n-resize z-50"
        onPointerDown={(e) => onStartResize("n", e)}
      />
      {/* South */}
      <div
        className="absolute bottom-0 left-3 right-3 h-2 cursor-s-resize z-50"
        onPointerDown={(e) => onStartResize("s", e)}
      />
      {/* East */}
      <div
        className="absolute top-3 bottom-3 right-0 w-2 cursor-e-resize z-50"
        onPointerDown={(e) => onStartResize("e", e)}
      />
      {/* West */}
      <div
        className="absolute top-3 bottom-3 left-0 w-2 cursor-w-resize z-50"
        onPointerDown={(e) => onStartResize("w", e)}
      />
      {/* North-West */}
      <div
        className="absolute top-0 left-0 w-4 h-4 cursor-nwse-resize z-50"
        onPointerDown={(e) => onStartResize("nw", e)}
      />
      {/* North-East */}
      <div
        className="absolute top-0 right-0 w-4 h-4 cursor-nesw-resize z-50"
        onPointerDown={(e) => onStartResize("ne", e)}
      />
      {/* South-West */}
      <div
        className="absolute bottom-0 left-0 w-4 h-4 cursor-nesw-resize z-50"
        onPointerDown={(e) => onStartResize("sw", e)}
      />
      {/* South-East */}
      <div
        className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-50"
        onPointerDown={(e) => onStartResize("se", e)}
      />
    </>
  );
};
