"use client";

import React from "react";
import { useMotionValue } from "framer-motion";
import { appRegistry } from "@/lib/appRegistry";
import { DockIcon } from "./DockIcon";
import { useWindowStore } from "@/stores/useWindowStore";
import { AppId } from "@/types/os.types";

export const Dock: React.FC = () => {
  const mouseX = useMotionValue<number>(Infinity);
  const windows = useWindowStore((state) => state.windows);

  // Collect pinned apps + unpinned open apps
  const pinnedAppIds = Object.values(appRegistry)
    .filter((app) => app.pinned)
    .map((app) => app.id);

  const unpinnedOpenAppIds = windows
    .map((w) => w.appId)
    .filter((id) => !pinnedAppIds.includes(id)) as AppId[];

  const allDockAppIds = Array.from(
    new Set([...pinnedAppIds, ...unpinnedOpenAppIds])
  );

  return (
    <div
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9000] px-5 py-2.5 smoked-glass-dock rounded-[20px] flex items-end space-x-3.5 select-none pointer-events-auto"
    >
      {allDockAppIds.map((id) => {
        const appDef = appRegistry[id];
        if (!appDef) return null;
        return <DockIcon key={id} appDef={appDef} mouseX={mouseX} />;
      })}
    </div>
  );
};
