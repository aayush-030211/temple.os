import React from "react";
import { AppId } from "@/types/os.types";
import { appRegistry } from "@/lib/appRegistry";
import { WindowControls } from "./WindowControls";
import { useWindowStore } from "@/stores/useWindowStore";

interface WindowTitleBarProps {
  windowId: string;
  title: string;
  appId: AppId;
  isMaximized: boolean;
  isFocused: boolean;
}

export const WindowTitleBar: React.FC<WindowTitleBarProps> = ({
  windowId,
  title,
  appId,
  isMaximized,
  isFocused,
}) => {
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize);
  const appDef = appRegistry[appId];
  const Icon = appDef?.icon;

  return (
    <div
      onDoubleClick={() => toggleMaximize(windowId)}
      className="relative h-11 px-4 flex items-center justify-between smoked-glass-titlebar transition-colors select-none cursor-grab active:cursor-grabbing text-[#F8F4EC]"
    >
      {/* Title & Crisp Monochrome Warm Ivory Icon — Protected against collision with controls */}
      <div className="flex items-center space-x-2.5 min-w-0 mr-4 font-whyte-mono uppercase tracking-[0.12em] text-xs font-normal">
        {Icon && (
          <Icon className="w-4 h-4 text-[#ffd27d] shrink-0 drop-shadow-sm" />
        )}
        <span className="truncate text-[#F8F4EC] font-medium drop-shadow-sm">
          {title}
        </span>
      </div>

      {/* Action buttons with shrink-0 so they never get compressed */}
      <div className="shrink-0">
        <WindowControls windowId={windowId} isMaximized={isMaximized} isFocused={isFocused} />
      </div>
    </div>
  );
};
