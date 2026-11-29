"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import { HandFrame, JjkTechniqueType } from "@/lib/input/handTracker";
import { KineticCursorState } from "@/lib/input/gestureBridge";
import { HandPowerMode, CameraStatus } from "@/stores/useHostileStore";
import { useSystemStore } from "@/stores/useSystemStore";
import { soundManager } from "@/lib/sound";
import { JjkFxRenderer } from "./jjkFxRenderer.js";
import { PuzzleCamOverlay } from "./PuzzleCamOverlay";

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const FINGERTIPS = new Set([4, 8, 12, 16, 20]);

const VIDEO_FEATHER_MASK =
  "radial-gradient(ellipse 46% 44% at 50% 50%, #000 28%, rgba(0,0,0,0.75) 50%, rgba(0,0,0,0.18) 72%, transparent 92%)";

const JJK_META: Record<
  JjkTechniqueType,
  { title: string; color: string; shadow: string; glowHex: string }
> = {
  neutral: {
    title: "CURSED ENERGY",
    color: "#00ffff",
    shadow: "0 0 12px rgba(0, 255, 255, 0.55)",
    glowHex: "#00ffff",
  },
  void: {
    title: "Domain Expansion: Infinite Void",
    color: "#00ffff",
    shadow: "0 0 14px rgba(0, 255, 255, 0.65)",
    glowHex: "#00ffff",
  },
  purple: {
    title: "Secret Technique: Hollow Purple",
    color: "#cc66ff",
    shadow: "0 0 16px rgba(187, 0, 255, 0.7)",
    glowHex: "#bb00ff",
  },
  red: {
    title: "Reverse Cursed Technique: Red",
    color: "#ff4444",
    shadow: "0 0 14px rgba(255, 51, 51, 0.65)",
    glowHex: "#ff3333",
  },
  shrine: {
    title: "Domain Expansion: Malevolent Shrine",
    color: "#ff2222",
    shadow: "0 0 16px rgba(255, 0, 0, 0.7)",
    glowHex: "#ff0000",
  },
};

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

interface HandDebugOverlayProps {
  frame: HandFrame | null;
  cursor: KineticCursorState;
  showLandmarks: boolean;
  powersEnabled: boolean;
  powerMode: HandPowerMode;
  lockdown: boolean;
  cameraStatus?: CameraStatus;
  cameraError?: string | null;
  getVideoElement?: () => HTMLVideoElement | null;
  onCycleMode?: () => void;
  onSelectMode?: (mode: HandPowerMode) => void;
  onCloseTracker?: () => void;
  onExitPuzzle?: () => void;
}

export const HandDebugOverlay: React.FC<HandDebugOverlayProps> = ({
  frame,
  cursor,
  showLandmarks,
  powersEnabled,
  powerMode,
  lockdown,
  cameraStatus = "ready",
  cameraError = null,
  getVideoElement,
  onCycleMode,
  onSelectMode,
  onCloseTracker,
  onExitPuzzle,
}) => {
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const jjkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const jjkRendererRef = useRef<JjkFxRenderer | null>(null);
  const prevJjkTechRef = useRef<JjkTechniqueType>("neutral");

  const narutoVideoRef = useRef<HTMLVideoElement | null>(null);
  const sasukeVideoRef = useRef<HTMLVideoElement | null>(null);
  const auraNRef = useRef<HTMLDivElement | null>(null);
  const auraSRef = useRef<HTMLDivElement | null>(null);
  const darknessRef = useRef<HTMLDivElement | null>(null);
  const primaryCursorRef = useRef<HTMLDivElement | null>(null);
  const secondaryCursorRef = useRef<HTMLDivElement | null>(null);

  const frameRef = useRef<HandFrame | null>(frame);
  frameRef.current = frame;
  const cursorRef = useRef<KineticCursorState>(cursor);
  cursorRef.current = cursor;
  const activeFlagRef = useRef({ powersEnabled, powerMode, lockdown });
  activeFlagRef.current = { powersEnabled, powerMode, lockdown };

  const powerStateRef = useRef({
    pwrN: 0,
    pwrS: 0,
    wasOpenN: false,
    wasOpenS: false,
    nLeft: 0,
    nTop: 0,
    targetNLeft: 0,
    targetNTop: 0,
    hasPosN: false,
    sLeft: 0,
    sTop: 0,
    targetSLeft: 0,
    targetSTop: 0,
    hasPosS: false,
    cX: 0,
    cY: 0,
    hasC: false,
    secX: 0,
    secY: 0,
    hasSec: false,
  });

  const [tickNow, setTickNow] = useState(() => Date.now());

  useEffect(() => {
    const now = Date.now();
    setTickNow(now);
    const hasPendingDenied = now - cursor.deniedAt < 500;
    if (!hasPendingDenied) return;
    const t = setTimeout(() => setTickNow(Date.now()), 520);
    return () => clearTimeout(t);
  }, [cursor.deniedAt]);

  // Mount Three.js JJK Cursed Technique Particle Renderer strictly while in JJK mode
  const isJjkActive = powersEnabled && powerMode === "jjk" && !lockdown;
  const isPuzzleActive = powersEnabled && powerMode === "puzzle" && !lockdown;

  useEffect(() => {
    if (!isJjkActive || !jjkCanvasRef.current) return;
    let renderer: JjkFxRenderer | null = null;
    try {
      renderer = new JjkFxRenderer(jjkCanvasRef.current);
      jjkRendererRef.current = renderer;
    } catch (err) {
      console.warn("[HandDebugOverlay] JJK WebGL renderer init failed:", err);
      return;
    }

    const handleResize = () => {
      jjkRendererRef.current?.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      renderer?.dispose();
      jjkRendererRef.current = null;
      prevJjkTechRef.current = "neutral";
    };
  }, [isJjkActive]);

  // Drive JJK techniques + procedural sound effects
  useEffect(() => {
    const tech: JjkTechniqueType = isJjkActive ? cursor.jjkTech : "neutral";
    jjkRendererRef.current?.setTechnique(tech);

    if (tech !== prevJjkTechRef.current) {
      prevJjkTechRef.current = tech;
      if (tech === "void") soundManager.playJjkVoid();
      else if (tech === "purple") soundManager.playJjkPurple();
      else if (tech === "red") soundManager.playJjkRed();
      else if (tech === "shrine") soundManager.playJjkShrine();
    }
  }, [isJjkActive, cursor.jjkTech]);

  // 60-144Hz GPU-composited interpolation loop (virtual cursor + Naruto/Sasuke + vignette)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const syncVideoPlayback = (
      el: HTMLVideoElement | null,
      openNow: boolean,
      wasOpenPrev: boolean,
      rawPwr: number,
      easedPwr: number,
      left: number,
      top: number,
      baseScaleMin: number,
      masterVol: number,
      isMuted: boolean
    ) => {
      if (!el) return;
      const wantAudio = !isMuted && masterVol > 0.01;

      if (openNow && !wasOpenPrev) {
        el.currentTime = 0;
        el.muted = !wantAudio;
        el.volume = wantAudio ? Math.max(0.02, Math.min(1, masterVol * 0.9)) : 0;
        el.play().catch(() => {
          el.muted = true;
          el.play().catch(() => {});
        });
      } else if (openNow && el.paused) {
        el.muted = !wantAudio;
        el.play().catch(() => {});
      }

      if (rawPwr > 0.01) {
        const scale = baseScaleMin + (1 - baseScaleMin) * easedPwr;
        el.style.display = "block";
        el.style.opacity = easedPwr.toFixed(3);
        el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(
          1
        )}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        if (!el.muted) {
          el.volume = wantAudio
            ? Math.max(0, Math.min(1, masterVol * easedPwr * 0.92))
            : 0;
        }
        if (isMuted) el.muted = true;
      } else {
        el.style.display = "none";
        el.style.opacity = "0";
        el.volume = 0;
        if (!el.paused) el.pause();
      }
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(50, Math.max(4, now - lastTs));
      lastTs = now;
      const step = dt / 33.33;
      const posAlpha = 1 - Math.exp(-dt * 0.028);
      const curAlpha = 1 - Math.exp(-dt * 0.036);

      const curFrame = frameRef.current;
      const curState = cursorRef.current;
      const { powersEnabled: enabled, powerMode: mode, lockdown: locked } =
        activeFlagRef.current;
      const { masterVolume, isMuted } = useSystemStore.getState();
      const st = powerStateRef.current;

      // 1. Interpolate virtual mouse cursor via GPU translate3d
      if (curState.visible && primaryCursorRef.current) {
        if (!st.hasC) {
          st.cX = curState.x;
          st.cY = curState.y;
          st.hasC = true;
        } else {
          st.cX += (curState.x - st.cX) * curAlpha;
          st.cY += (curState.y - st.cY) * curAlpha;
        }
        primaryCursorRef.current.style.transform = `translate3d(${st.cX.toFixed(
          1
        )}px, ${st.cY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      } else if (!curState.visible) {
        st.hasC = false;
      }

      if (curState.secondaryCursor?.visible && secondaryCursorRef.current) {
        if (!st.hasSec) {
          st.secX = curState.secondaryCursor.x;
          st.secY = curState.secondaryCursor.y;
          st.hasSec = true;
        } else {
          st.secX += (curState.secondaryCursor.x - st.secX) * curAlpha;
          st.secY += (curState.secondaryCursor.y - st.secY) * curAlpha;
        }
        secondaryCursorRef.current.style.transform = `translate3d(${st.secX.toFixed(
          1
        )}px, ${st.secY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      } else {
        st.hasSec = false;
      }

      // 2. Naruto & Sasuke video overlays (strictly when powerMode === "naruto")
      const narutoOn = enabled && mode === "naruto" && !locked;
      const rightHand =
        narutoOn && curFrame?.detected
          ? curFrame.hands.find((h) => h.slot === "right")
          : undefined;
      const leftHand =
        narutoOn && curFrame?.detected
          ? curFrame.hands.find((h) => h.slot === "left")
          : undefined;

      const openN = Boolean(rightHand?.isNarutoOpen);
      const openS = Boolean(leftHand?.isNarutoOpen);

      const nJustOpened = openN && !st.wasOpenN;
      const sJustOpened = openS && !st.wasOpenS;
      if (nJustOpened && sJustOpened) {
        soundManager.playNarutoIgnite();
        soundManager.playSasukeIgnite();
        soundManager.playDualChakraSurge();
      } else if (nJustOpened) {
        soundManager.playNarutoIgnite();
        if (openS || st.pwrS > 0.35) soundManager.playDualChakraSurge();
      } else if (sJustOpened) {
        soundManager.playSasukeIgnite();
        if (openN || st.pwrN > 0.35) soundManager.playDualChakraSurge();
      }

      st.pwrN = Math.max(0, Math.min(1, st.pwrN + (openN ? 0.065 : -0.115) * step));
      st.pwrS = Math.max(0, Math.min(1, st.pwrS + (openS ? 0.065 : -0.115) * step));

      if (rightHand && st.pwrN > 0.01) {
        const wrist = rightHand.landmarks[0];
        const knk = rightHand.landmarks[9];
        const dx = knk.x - wrist.x;
        const dy = knk.y - wrist.y;
        const tx = knk.x + dx * 0.65;
        const ty = knk.y + dy * 0.65;
        const yLift = Math.min(68, Math.round(window.innerHeight * 0.062));
        st.targetNLeft = tx * window.innerWidth;
        st.targetNTop = ty * window.innerHeight - yLift;
        if (!st.hasPosN || nJustOpened) {
          st.nLeft = st.targetNLeft;
          st.nTop = st.targetNTop;
          st.hasPosN = true;
        }
      }
      if (st.hasPosN && st.pwrN > 0.01) {
        st.nLeft += (st.targetNLeft - st.nLeft) * posAlpha;
        st.nTop += (st.targetNTop - st.nTop) * posAlpha;
      } else if (st.pwrN <= 0.01) {
        st.hasPosN = false;
      }

      if (leftHand && st.pwrS > 0.01) {
        const wrist = leftHand.landmarks[0];
        const knk = leftHand.landmarks[9];
        const tx = (wrist.x + knk.x) / 2;
        const ty = (wrist.y + knk.y) / 2;
        st.targetSLeft = tx * window.innerWidth;
        st.targetSTop = ty * window.innerHeight;
        if (!st.hasPosS || sJustOpened) {
          st.sLeft = st.targetSLeft;
          st.sTop = st.targetSTop;
          st.hasPosS = true;
        }
      }
      if (st.hasPosS && st.pwrS > 0.01) {
        st.sLeft += (st.targetSLeft - st.sLeft) * posAlpha;
        st.sTop += (st.targetSTop - st.sTop) * posAlpha;
      } else if (st.pwrS <= 0.01) {
        st.hasPosS = false;
      }

      const easeN = easeOutCubic(st.pwrN);
      const easeS = easeOutCubic(st.pwrS);

      syncVideoPlayback(
        narutoVideoRef.current,
        openN,
        st.wasOpenN,
        st.pwrN,
        easeN,
        st.nLeft,
        st.nTop,
        0.82,
        masterVolume,
        isMuted
      );
      syncVideoPlayback(
        sasukeVideoRef.current,
        openS,
        st.wasOpenS,
        st.pwrS,
        easeS,
        st.sLeft,
        st.sTop,
        0.84,
        masterVolume,
        isMuted
      );

      st.wasOpenN = openN;
      st.wasOpenS = openS;

      const aN = auraNRef.current;
      if (aN) {
        if (st.pwrN > 0.01) {
          const pulse = 1 + Math.sin(now * 0.012) * 0.04;
          aN.style.display = "block";
          aN.style.opacity = (easeN * 0.85).toFixed(3);
          aN.style.transform = `translate3d(${st.nLeft.toFixed(1)}px, ${st.nTop.toFixed(
            1
          )}px, 0) translate(-50%, -50%) scale(${pulse.toFixed(3)})`;
        } else {
          aN.style.display = "none";
          aN.style.opacity = "0";
        }
      }

      const aS = auraSRef.current;
      if (aS) {
        if (st.pwrS > 0.01) {
          const pulse = 1 + Math.cos(now * 0.018) * 0.05;
          aS.style.display = "block";
          aS.style.opacity = (easeS * 0.9).toFixed(3);
          aS.style.transform = `translate3d(${st.sLeft.toFixed(1)}px, ${st.sTop.toFixed(
            1
          )}px, 0) translate(-50%, -50%) scale(${pulse.toFixed(3)})`;
        } else {
          aS.style.display = "none";
          aS.style.opacity = "0";
        }
      }

      const jjkVignette =
        enabled && mode === "jjk" && !locked && curState.jjkTech !== "neutral"
          ? 0.72
          : 0;
      if (darknessRef.current) {
        const vig = Math.max(easeN * 0.72, easeS * 0.72, jjkVignette);
        darknessRef.current.style.opacity = vig.toFixed(3);
      }
    };

    const nEl = narutoVideoRef.current;
    const sEl = sasukeVideoRef.current;
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      nEl?.pause();
      sEl?.pause();
    };
  }, []);

  // Draw glowing hand skeleton lines on the compact Tracker PIP
  useEffect(() => {
    if (!showLandmarks || !pipCanvasRef.current) return;
    const canvas = pipCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const hands = frame?.hands ?? [];
    if (!frame?.detected || hands.length === 0) {
      ctx.fillStyle = cameraError
        ? "rgba(252,165,165,0.85)"
        : "rgba(248,244,236,0.55)";
      ctx.font = "8.5px monospace";
      ctx.textAlign = "center";
      const idleMsg = cameraError
        ? "CAMERA ERROR"
        : cameraStatus === "starting"
        ? "STARTING CAMERA..."
        : cameraStatus === "loading_model"
        ? "LOADING TRACKER..."
        : "SHOW 1 OR 2 HANDS";
      ctx.fillText(idleMsg, w / 2, h / 2);
      ctx.textAlign = "left";
      return;
    }

    const jjkGlow =
      isJjkActive ? JJK_META[cursor.jjkTech].glowHex : "#00d4ff";

    for (let hIdx = 0; hIdx < hands.length; hIdx++) {
      const hand = hands[hIdx];
      const isPinchActive = !isJjkActive && (hand.isPinching || hand.isRightPinching);

      ctx.save();
      ctx.shadowBlur = 9;
      ctx.shadowColor = isPinchActive ? "#ffd27d" : jjkGlow;
      ctx.strokeStyle = isPinchActive ? "#ffd27d" : jjkGlow;
      ctx.lineWidth = 1.9;

      for (const [a, b] of HAND_CONNECTIONS) {
        const p1 = hand.landmarks[a];
        const p2 = hand.landmarks[b];
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
        ctx.stroke();
      }

      const extendedByTip: Record<number, boolean> = {
        4: hand.fingers.thumb,
        8: hand.fingers.index,
        12: hand.fingers.middle,
        16: hand.fingers.ring,
        20: hand.fingers.pinky,
      };

      for (let i = 0; i < hand.landmarks.length; i++) {
        const pt = hand.landmarks[i];
        const isTip = FINGERTIPS.has(i);
        const isUp = isTip && extendedByTip[i];
        ctx.fillStyle = isUp && isPinchActive ? "#ffd27d" : "#ffffff";
        ctx.beginPath();
        ctx.arc(pt.x * w, pt.y * h, isUp ? 2.4 : isTip ? 1.8 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }, [frame, showLandmarks, isJjkActive, cursor.jjkTech]);

  const isDenied = tickNow - cursor.deniedAt < 500;
  const activeJjkMeta = JJK_META[cursor.jjkTech];
  const showJjkBanner = isJjkActive && cursor.jjkTech !== "neutral";
  const badgeText = !powersEnabled
    ? "WORK"
    : powerMode === "jjk"
    ? "JJK"
    : powerMode === "puzzle"
    ? "PUZZLE"
    : "NARUTO";

  return (
    <div className="fixed inset-0 z-[9400] overflow-hidden pointer-events-none select-none">
      {/* Subtle Feathered Edge Vignette */}
      <div
        ref={darknessRef}
        data-hand-cursor="true"
        className="fixed inset-0 pointer-events-none transition-opacity duration-200"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(4, 10, 24, 0.14) 22%, rgba(2, 5, 14, 0.48) 100%)",
          mixBlendMode: "multiply",
          opacity: 0,
          willChange: "opacity",
        }}
      />

      {/* JJK Cursed Technique 3D WebGL Particle Canvas */}
      {isJjkActive && (
        <canvas
          ref={jjkCanvasRef}
          data-hand-cursor="true"
          className="fixed inset-0 w-full h-full pointer-events-none"
          style={{ willChange: "transform" }}
        />
      )}

      {/* JJK Centered Kanji + Technique Name Header (only shown while active) */}
      {showJjkBanner && (
        <div
          data-hand-cursor="true"
          className="fixed top-12 inset-x-0 flex flex-col items-center text-center pointer-events-none"
        >
          <div
            className="text-2xl sm:text-3xl font-black tracking-[0.36em] pl-[0.36em] select-none"
            style={{
              background: "linear-gradient(to bottom, #ffffff, #94a3b8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 0 14px rgba(0, 0, 0, 0.55))",
            }}
          >
            呪術廻戦
          </div>
          <div
            className="mt-1.5 font-whyte-mono text-[11px] sm:text-xs font-bold tracking-[0.26em] uppercase"
            style={{
              color: activeJjkMeta.color,
              textShadow: activeJjkMeta.shadow,
            }}
          >
            {activeJjkMeta.title}
          </div>
        </div>
      )}

      {/* Ambient Desktop Chakra Illumination: Naruto */}
      <div
        ref={auraNRef}
        data-hand-cursor="true"
        className="fixed top-0 left-0 pointer-events-none"
        style={{
          width: "360px",
          height: "360px",
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, rgba(14, 165, 233, 0.14) 36%, rgba(255, 210, 125, 0.05) 58%, transparent 74%)",
          mixBlendMode: "screen",
          willChange: "transform, opacity",
          display: "none",
          opacity: 0,
        }}
      />

      {/* Ambient Desktop Lightning Illumination: Sasuke */}
      <div
        ref={auraSRef}
        data-hand-cursor="true"
        className="fixed top-0 left-0 pointer-events-none"
        style={{
          width: "440px",
          height: "440px",
          background:
            "radial-gradient(circle, rgba(96, 165, 250, 0.38) 0%, rgba(99, 102, 241, 0.18) 38%, rgba(56, 189, 248, 0.06) 60%, transparent 74%)",
          mixBlendMode: "screen",
          willChange: "transform, opacity",
          display: "none",
          opacity: 0,
        }}
      />

      {/* Naruto Power (Right Hand Open) */}
      <video
        ref={narutoVideoRef}
        src="/naruto/naruto.mp4"
        loop
        playsInline
        preload="auto"
        data-hand-cursor="true"
        className="fixed top-0 left-0 pointer-events-none"
        style={{
          width: "clamp(460px, 48vw, 760px)",
          maxWidth: "none",
          height: "auto",
          transform: "translate3d(-9999px, -9999px, 0) translate(-50%, -50%)",
          mixBlendMode: "screen",
          filter: "brightness(0.92) contrast(1.28) saturate(1.22)",
          WebkitMaskImage: VIDEO_FEATHER_MASK,
          maskImage: VIDEO_FEATHER_MASK,
          willChange: "transform, opacity",
          display: "none",
        }}
      />

      {/* Sasuke Power (Left Hand Open) */}
      <video
        ref={sasukeVideoRef}
        src="/naruto/sasuke.mp4"
        loop
        playsInline
        preload="auto"
        data-hand-cursor="true"
        className="fixed top-0 left-0 pointer-events-none"
        style={{
          width: "clamp(640px, 68vw, 1080px)",
          maxWidth: "none",
          height: "auto",
          transform: "translate3d(-9999px, -9999px, 0) translate(-50%, -50%)",
          mixBlendMode: "screen",
          filter: "brightness(0.92) contrast(1.28) saturate(1.22)",
          WebkitMaskImage: VIDEO_FEATHER_MASK,
          maskImage: VIDEO_FEATHER_MASK,
          willChange: "transform, opacity",
          display: "none",
        }}
      />

      {/* PuzzleCam Photobooth Interactive 3x3 Gesture Studio */}
      {isPuzzleActive && (
        <PuzzleCamOverlay
          frame={frame}
          cameraStatus={cameraStatus}
          getVideoElement={getVideoElement ?? (() => null)}
          onSelectMode={onSelectMode}
          onExitPuzzle={onExitPuzzle}
        />
      )}

      {/* Secondary Hand Compact Reticle */}
      {cursor.secondaryCursor?.visible && (
        <div
          ref={secondaryCursorRef}
          data-hand-cursor="true"
          className={`fixed top-0 left-0 transition-opacity duration-150 ${
            cursor.isCastingPower ? "opacity-15" : "opacity-100"
          }`}
          style={{
            willChange: "transform, opacity",
            transform: `translate3d(${cursor.secondaryCursor.x}px, ${cursor.secondaryCursor.y}px, 0) translate(-50%, -50%)`,
          }}
        >
          <div className="w-3 h-3 rounded-full border border-sky-300/75 bg-sky-400/15" />
        </div>
      )}

      {/* Primary Virtual Mouse Cursor (hidden during JJK visualization, dimmed while Naruto casting) */}
      {cursor.visible && (
        <div
          ref={primaryCursorRef}
          data-hand-cursor="true"
          className={`fixed top-0 left-0 transition-opacity duration-150 ${
            cursor.isCastingPower && !isDenied ? "opacity-20" : "opacity-100"
          }`}
          style={{
            willChange: "transform, opacity",
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0) translate(-50%, -50%)`,
          }}
        >
          <div
            className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center transition-transform duration-100 ${
              isDenied
                ? "border-red-500 bg-red-500/30 scale-125 shadow-[0_0_14px_rgba(239,68,68,0.8)]"
                : cursor.isRightPinching
                ? "border-sky-300 bg-sky-400/25 scale-90 shadow-[0_0_12px_rgba(125,211,252,0.7)]"
                : cursor.isPinching
                ? "border-[#ffd27d] bg-[#ffd27d]/35 scale-75 shadow-[0_0_12px_rgba(255,210,125,0.85)]"
                : cursor.hoverClickable
                ? "border-[#ffd27d] bg-[#ffd27d]/15 scale-110 shadow-[0_0_10px_rgba(255,210,125,0.45)]"
                : "border-[#f7f9fa]/80 bg-white/10"
            }`}
          >
            <div className="w-1 h-1 rounded-full bg-white" />
          </div>
          {isDenied ? (
            <div className="mt-1 px-1.5 py-0.5 rounded bg-red-900/90 text-red-200 text-[8.5px] font-whyte-mono uppercase whitespace-nowrap">
              LOCKED · DENIED
            </div>
          ) : (
            (cursor.isScrolling || cursor.isRightPinching) && (
              <div className="mt-1 px-1.5 py-0.5 rounded bg-black/75 border border-sky-300/40 text-sky-200 text-[8px] font-whyte-mono uppercase whitespace-nowrap">
                {cursor.isScrolling ? "SCROLL" : "R-CLICK"}
              </div>
            )
          )}
        </div>
      )}

      {/* Compact Dual-Hand Tracker PIP with JJK / Naruto / Puzzle / Work Cycle */}
      {showLandmarks && (
        <div
          data-hand-pip="true"
          className="fixed bottom-12 right-5 z-20 w-44 rounded-xl smoked-glass-menu p-1.5 space-y-1 pointer-events-auto shadow-lg"
        >
          <div className="flex items-center justify-between text-[8.5px] font-whyte-mono text-[#ffd27d]/90 gap-1">
            <span className="truncate">
              H:{cursor.handsCount} F:{cursor.totalFingers}
              {cursor.lastGestureLabel ? ` · ${cursor.lastGestureLabel}` : ""}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {onCycleMode && (
                <button
                  onClick={() => {
                    soundManager.unlockAudio();
                    soundManager.playClick();
                    onCycleMode();
                  }}
                  title="Click to cycle JJK / Naruto / Puzzle / Work (Alt+P Work, Alt+J Switch Pack)"
                  className={`px-1.5 py-0.5 rounded border text-[7.5px] leading-none flex items-center gap-0.5 transition-colors ${
                    !powersEnabled
                      ? "bg-white/5 border-white/15 text-[#F8F4EC]/55 hover:text-[#F8F4EC]"
                      : powerMode === "jjk"
                      ? "bg-cyan-400/20 border-cyan-300/50 text-cyan-200"
                      : powerMode === "puzzle"
                      ? "bg-emerald-400/20 border-emerald-300/50 text-emerald-200"
                      : "bg-[#ffd27d]/15 border-[#ffd27d]/45 text-[#ffd27d]"
                  }`}
                >
                  <ArrowLeftRight className="w-2 h-2 opacity-75" />
                  <span>{badgeText}</span>
                </button>
              )}
              {onCloseTracker && (
                <button
                  onClick={onCloseTracker}
                  aria-label="Close hand tracker"
                  title="Close hand tracker"
                  className="p-0.5 rounded hover:bg-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC] transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>
          <canvas
            ref={pipCanvasRef}
            width={164}
            height={86}
            className="w-full h-[86px] rounded-md bg-black/35 border border-white/10"
          />
          <div className="text-[7px] font-whyte-mono text-[#F8F4EC]/55 flex items-center justify-between gap-1 truncate">
            {isJjkActive ? (
              <span className="truncate">Pinch:Purp 1:Red 2:Void Open:Shrn</span>
            ) : isPuzzleActive ? (
              <span className="truncate">2H Pinch:Shoot 1H:Move Fist:Save</span>
            ) : powersEnabled ? (
              <>
                <span>Hold Palm:FX</span>
                <span>Alt+J:Pack</span>
              </>
            ) : (
              <>
                <span>Mouse Only</span>
                <span>Alt+P</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
