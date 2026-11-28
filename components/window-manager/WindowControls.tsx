import React from "react";
import { Minus, Square, Copy, X } from "lucide-react";
import { useWindowStore } from "@/stores/useWindowStore";
import { useHostileStore } from "@/stores/useHostileStore";
import { soundManager } from "@/lib/sound";

interface WindowControlsProps {
  windowId: string;
  isMaximized: boolean;
  isFocused?: boolean;
}

export const WindowControls: React.FC<WindowControlsProps> = ({
  windowId,
  isMaximized,
  isFocused = true,
}) => {
  const closeWindow = useWindowStore((state) => state.closeWindow);
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow);
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize);
  const lockdown = useHostileStore((state) => state.lockdown);
  const triggerRejectionPulse = useHostileStore((state) => state.triggerRejectionPulse);

  const btnClass = "w-6 h-6 rounded-[8px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.45)] text-[#F8F4EC] hover:border-[rgba(255,210,125,0.65)] hover:bg-[rgba(255,210,125,0.18)] hover:text-[#ffd27d] flex items-center justify-center transition-all";

  return (
    <div className="flex items-center space-x-1.5">
      {/* Minimize button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (lockdown) {
            soundManager.playError();
            triggerRejectionPulse();
            return;
          }
          minimizeWindow(windowId);
        }}
        className={btnClass}
        title="Minimize"
        aria-label="Minimize window"
      >
        <Minus className="w-3 h-3 stroke-[2.2]" />
      </button>

      {/* Maximize button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (lockdown) {
            soundManager.playError();
            triggerRejectionPulse();
            return;
          }
          toggleMaximize(windowId);
        }}
        className={btnClass}
        title={isMaximized ? "Restore" : "Maximize"}
        aria-label={isMaximized ? "Restore window" : "Maximize window"}
      >
        {isMaximized ? (
          <Copy className="w-2.5 h-2.5 stroke-[2.2]" />
        ) : (
          <Square className="w-2.5 h-2.5 stroke-[2.2]" />
        )}
      </button>

      {/* Close button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (lockdown) {
            soundManager.playError();
            triggerRejectionPulse();
            return;
          }
          closeWindow(windowId);
        }}
        className="w-6 h-6 rounded-[8px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.45)] text-[#F8F4EC] hover:border-red-400/60 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center transition-all"
        title="Close"
        aria-label="Close window"
      >
        <X className="w-3 h-3 stroke-[2.2]" />
      </button>
    </div>
  );
};
