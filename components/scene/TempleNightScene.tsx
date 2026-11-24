"use client";

import React, { useRef, useState, useEffect } from "react";
import { createTempleNightRenderer } from "./templeNightRenderer";

export interface TempleNightSceneProps {
  className?: string;
}

export function TempleNightScene({ className = "" }: TempleNightSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: any;
    try {
      renderer = createTempleNightRenderer(canvas);
    } catch (err) {
      console.error("Temple renderer error:", err);
      setState("unavailable");
      return;
    }

    if (!renderer) {
      setState("unavailable");
      return;
    }

    let animId = 0;
    let isIntersecting = true;
    let isDisposed = false;
    let hasRendered = false;

    const requestFrame = () => {
      if (!isDisposed && isIntersecting && !document.hidden && !animId) {
        animId = requestAnimationFrame(loop);
      }
    };

    const loop = (time: number) => {
      animId = 0;
      renderer.render(time);
      if (!hasRendered) {
        hasRendered = true;
        setState("ready");
      }
      if (!renderer.reducedMotion) {
        requestFrame();
      }
    };

    const handleResize = () => {
      renderer.resize();
      requestFrame();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      renderer.setPointer(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2,
        true
      );
      requestFrame();
    };

    const handlePointerLeave = () => {
      renderer.setPointer(0, 0, false);
      requestFrame();
    };

    const handleVisibility = () => {
      if (document.hidden && animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else {
        requestFrame();
      }
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      isIntersecting = entry?.isIntersecting ?? true;
      if (!isIntersecting && animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else {
        requestFrame();
      }
    });
    io.observe(container);

    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerenter", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("blur", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);

    handleResize();

    return () => {
      isDisposed = true;
      if (animId) cancelAnimationFrame(animId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerenter", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("blur", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`temple-night-scene ${className}`}
      data-state={state}
    >
      <canvas
        ref={canvasRef}
        className={`temple-night-canvas ${state === "ready" ? "is-ready" : ""}`}
        aria-label="Interactive Kage mountain temple world after dark"
      />
    </div>
  );
}

export default TempleNightScene;
