"use client";

import React, { useEffect, useRef, useState } from "react";
import { createSynapsePointCloudRenderer } from "./synapsePointCloudRenderer";
import { useHostileStore } from "@/stores/useHostileStore";

export interface SynapsePointCloudSceneProps {
  className?: string;
}

export function SynapsePointCloudScene({ className = "" }: SynapsePointCloudSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ReturnType<typeof createSynapsePointCloudRenderer> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  const redIntensity = useHostileStore((s) => s.redIntensity);
  const glitchIntensity = useHostileStore((s) => s.glitchIntensity);
  const lockdown = useHostileStore((s) => s.lockdown);
  const fxEnabled = useHostileStore((s) => s.fxEnabled);

  useEffect(() => {
    rendererRef.current?.setTargets({
      red: redIntensity,
      glitch: glitchIntensity,
      lock: lockdown ? 1 : 0,
      fxEnabled,
    });
  }, [redIntensity, glitchIntensity, lockdown, fxEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: ReturnType<typeof createSynapsePointCloudRenderer>;
    try {
      renderer = createSynapsePointCloudRenderer(canvas, (lost: boolean) => {
        if (lost) setStatus("unavailable");
        else setStatus("ready");
      });
      rendererRef.current = renderer;
      const st = useHostileStore.getState();
      renderer.setTargets({
        red: st.redIntensity,
        glitch: st.glitchIntensity,
        lock: st.lockdown ? 1 : 0,
        fxEnabled: st.fxEnabled,
      });
    } catch (err) {
      console.error("[SynapsePointCloudScene] WebGL init failed:", err);
      setStatus("unavailable");
      return;
    }

    let animId = 0;
    let isDisposed = false;
    let isIntersecting = true;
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
        setStatus("ready");
      }
      requestFrame();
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
    };

    const handlePointerLeave = () => {
      renderer.setPointer(0, 0, false);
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

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);

    handleResize();

    return () => {
      isDisposed = true;
      if (animId) cancelAnimationFrame(animId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
      rendererRef.current = null;
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`temple-night-scene ${className}`}
      data-state={status}
    >
      {status === "unavailable" ? (
        <div
          className="absolute inset-0 bg-[#050507]"
          aria-label="Synapse point-cloud fallback background"
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="temple-night-canvas"
          aria-label="Synapse.sh monochrome cyber-tactical point-cloud scene"
        />
      )}
    </div>
  );
}

export default SynapsePointCloudScene;
