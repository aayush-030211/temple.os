import React, { useRef, useState } from "react";
import { motion, useDragControls } from "framer-motion";
import { WindowInstance } from "@/types/os.types";
import { useWindowStore } from "@/stores/useWindowStore";
import { useHostileStore } from "@/stores/useHostileStore";
import { soundManager } from "@/lib/sound";
import { WindowTitleBar } from "./WindowTitleBar";
import { ResizeHandles } from "./ResizeHandles";
import { useResizableWindow } from "@/hooks/useResizableWindow";
import { appRegistry } from "@/lib/appRegistry";
import { TOPBAR_HEIGHT, DOCK_RESERVED_HEIGHT } from "@/lib/constants";

interface WindowFrameProps {
  instance: WindowInstance;
}

// Samurai Katana Slash visual effect on app launch (斬撃 / Zangeki blade flash)
const KatanaSlash: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, x: "-100%", y: "-100%" }}
      animate={{
        opacity: [0, 1, 0.85, 0],
        x: ["-100%", "170%"],
        y: ["-100%", "170%"],
      }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="absolute inset-0 pointer-events-none z-[9999]"
      style={{
        background:
          "linear-gradient(135deg, transparent 42%, rgba(255, 210, 125, 0.4) 47%, #ffffff 50%, rgba(255, 210, 125, 0.95) 52%, rgba(168, 98, 31, 0.5) 56%, transparent 63%)",
        filter: "drop-shadow(0 0 16px rgba(255, 210, 125, 0.85))",
      }}
    />
  );
};

export const WindowFrame: React.FC<WindowFrameProps> = ({ instance }) => {
  const {
    id,
    appId,
    title,
    position,
    size,
    zIndex,
    isMinimized,
    isMaximized,
  } = instance;

  const focusWindow = useWindowStore((state) => state.focusWindow);
  const moveWindow = useWindowStore((state) => state.moveWindow);
  const highestZ = useWindowStore((state) => state.highestZ);
  const isFocused = zIndex === highestZ;

  const lockdown = useHostileStore((state) => state.lockdown);
  const triggerRejectionPulse = useHostileStore((state) => state.triggerRejectionPulse);
  const [rejectShake, setRejectShake] = useState(false);

  const playReject = () => {
    soundManager.playError();
    triggerRejectionPulse();
    setRejectShake(true);
    setTimeout(() => setRejectShake(false), 360);
  };

  const dragControls = useDragControls();
  const frameRef = useRef<HTMLDivElement>(null);

  const appDef = appRegistry[appId];
  const AppContent = appDef?.component;
  const minSize = appDef?.minSize || { width: 320, height: 200 };

  const { startResize } = useResizableWindow(
    id,
    position,
    size,
    minSize
  );

  // Maximize geometry clamping
  const currentX = isMaximized ? 16 : position.x;
  const currentY = isMaximized ? TOPBAR_HEIGHT + 12 : position.y;
  const currentWidth = isMaximized
    ? typeof window !== "undefined"
      ? window.innerWidth - 32
      : 1200
    : size.width;
  const currentHeight = isMaximized
    ? typeof window !== "undefined"
      ? window.innerHeight - TOPBAR_HEIGHT - DOCK_RESERVED_HEIGHT - 24
      : 700
    : size.height;

  return (
    <motion.div
      ref={frameRef}
      data-window-id={id}
      onPointerDownCapture={() => {
        if (lockdown) {
          playReject();
          return;
        }
        focusWindow(id);
      }}
      style={{
        zIndex,
        left: currentX,
        top: currentY,
        width: currentWidth,
        height: currentHeight,
        position: "absolute",
      }}
      drag={!isMaximized && !lockdown}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (!isMaximized && !lockdown) {
          const newX = Math.max(0, position.x + info.offset.x);
          const newY = Math.max(TOPBAR_HEIGHT, position.y + info.offset.y);
          moveWindow(id, { x: newX, y: newY });
        }
      }}
      initial={{ opacity: 0, scale: 0.98, y: 6 }}
      animate={{
        opacity: isMinimized ? 0 : 1,
        scale: isMinimized ? 0.8 : 1,
        y: isMinimized ? 80 : 0,
        x: rejectShake ? [0, -10, 10, -6, 6, 0] : 0,
      }}
      exit={{ opacity: 0, scale: 0.98, y: 6 }}
      transition={
        rejectShake
          ? { type: "spring", stiffness: 550, damping: 14, duration: 0.32 }
          : { duration: 0.1, ease: "easeOut" }
      }
      className={`overflow-hidden flex flex-col rounded-[18px] transition-[border-color,box-shadow] duration-200 ${
        isMinimized ? "pointer-events-none" : "pointer-events-auto"
      } ${
        lockdown
          ? "smoked-glass-window !border-red-500/75 shadow-[0_0_24px_rgba(239,68,68,0.3)]"
          : isFocused
          ? "smoked-glass-window smoked-glass-window-focused opacity-100"
          : "smoked-glass-window opacity-95"
      }`}
    >
      {/* Samurai Katana Slash Sweep Effect on Window Launch */}
      <KatanaSlash />

      {/* Title bar with drag listener attachment */}
      <div
        onPointerDown={(e) => {
          if (lockdown) {
            playReject();
            return;
          }
          if (!isMaximized) {
            dragControls.start(e);
          }
        }}
      >
        <WindowTitleBar
          windowId={id}
          title={title}
          appId={appId}
          isMaximized={isMaximized}
          isFocused={isFocused}
        />
      </div>

      {/* App content container with smoked glass transparency */}
      <div className="flex-1 relative overflow-hidden smoked-glass-content text-[#F8F4EC] font-whyte">
        {AppContent ? (
          <AppContent windowId={id} />
        ) : (
          <div className="p-6 text-[#F8F4EC]/60">App content unavailable.</div>
        )}
        {lockdown && (
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              playReject();
            }}
            className="absolute inset-0 z-40 bg-red-950/15 backdrop-blur-[1px] cursor-not-allowed"
          />
        )}
      </div>

      {/* 8-axis resize handle layer (only when not maximized and not locked) */}
      {!isMaximized && !lockdown && <ResizeHandles onStartResize={startResize} />}
    </motion.div>
  );
};
