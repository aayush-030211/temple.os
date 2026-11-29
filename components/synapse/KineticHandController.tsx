"use client";

import React, { useEffect, useRef, useState } from "react";
import { HandFrame, HandTracker } from "@/lib/input/handTracker";
import { GestureBridge, KineticCursorState } from "@/lib/input/gestureBridge";
import { useHostileStore } from "@/stores/useHostileStore";
import { HandDebugOverlay } from "./HandDebugOverlay";

const EMPTY_CURSOR: KineticCursorState = {
  visible: false,
  x: 0,
  y: 0,
  isPinching: false,
  isRightPinching: false,
  isScrolling: false,
  hoverClickable: false,
  handsCount: 0,
  totalFingers: 0,
  secondaryCursor: null,
  isCastingPower: false,
  jjkTech: "neutral",
  deniedAt: 0,
  lastGestureLabel: "",
};

export const KineticHandController: React.FC = () => {
  const cameraEnabled = useHostileStore((s) => s.cameraEnabled);
  const cameraStatus = useHostileStore((s) => s.cameraStatus);
  const cameraError = useHostileStore((s) => s.cameraError);
  const debugHands = useHostileStore((s) => s.debugHands);
  const reactionsEnabled = useHostileStore((s) => s.reactionsEnabled);
  const powerMode = useHostileStore((s) => s.powerMode);
  const lockdown = useHostileStore((s) => s.lockdown);
  const setCameraStatus = useHostileStore((s) => s.setCameraStatus);
  const setCameraError = useHostileStore((s) => s.setCameraError);
  const setDebugHands = useHostileStore((s) => s.setDebugHands);
  const setReactionsEnabled = useHostileStore((s) => s.setReactionsEnabled);
  const setPowerMode = useHostileStore((s) => s.setPowerMode);

  const [frame, setFrame] = useState<HandFrame | null>(null);
  const [cursor, setCursor] = useState<KineticCursorState>(EMPTY_CURSOR);

  const trackerRef = useRef<HandTracker | null>(null);
  const bridgeRef = useRef<GestureBridge | null>(null);

  useEffect(() => {
    if (!cameraEnabled) {
      trackerRef.current?.stop();
      trackerRef.current = null;
      bridgeRef.current?.reset();
      setFrame(null);
      setCursor(EMPTY_CURSOR);
      return;
    }

    const tracker = new HandTracker();
    const bridge = new GestureBridge();
    trackerRef.current = tracker;
    bridgeRef.current = bridge;

    tracker.start(
      (nextFrame) => {
        const nextCursor = bridge.processFrame(nextFrame);
        setFrame(nextFrame);
        setCursor(nextCursor);
      },
      (errMsg) => {
        setCameraError(errMsg);
      },
      (lifecycle) => {
        setCameraStatus(lifecycle);
      }
    );

    return () => {
      tracker.stop();
      trackerRef.current = null;
      bridge.reset();
    };
  }, [cameraEnabled, setCameraError, setCameraStatus]);

  if (!cameraEnabled && !debugHands) return null;

  const handleCycleMode = () => {
    if (!reactionsEnabled) {
      setReactionsEnabled(true);
      setPowerMode("naruto");
    } else if (powerMode === "naruto") {
      setPowerMode("jjk");
    } else if (powerMode === "jjk") {
      setPowerMode("puzzle");
    } else {
      setReactionsEnabled(false);
    }
  };

  return (
    <HandDebugOverlay
      frame={frame}
      cursor={cursor}
      showLandmarks={debugHands}
      powersEnabled={reactionsEnabled}
      powerMode={powerMode}
      lockdown={lockdown}
      cameraStatus={cameraStatus}
      cameraError={cameraError}
      getVideoElement={() => trackerRef.current?.getVideoElement() ?? null}
      onCycleMode={handleCycleMode}
      onSelectMode={(nextMode) => {
        setReactionsEnabled(true);
        setPowerMode(nextMode);
      }}
      onCloseTracker={() => setDebugHands(false)}
      onExitPuzzle={() => setReactionsEnabled(false)}
    />
  );
};
