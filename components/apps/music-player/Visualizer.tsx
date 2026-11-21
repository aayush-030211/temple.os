"use client";

import React, { useRef, useEffect } from "react";

interface VisualizerProps {
  isPlaying: boolean;
  analyserNode: AnalyserNode | null;
}

export const Visualizer: React.FC<VisualizerProps> = ({ isPlaying, analyserNode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrameId: number;
    const bufferLength = analyserNode ? analyserNode.frequencyBinCount : 32;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animFrameId = requestAnimationFrame(render);

      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      if (analyserNode && isPlaying) {
        analyserNode.getByteFrequencyData(dataArray);
      } else if (isPlaying) {
        for (let i = 0; i < 32; i++) {
          dataArray[i] = Math.floor(
            (Math.sin(Date.now() * 0.005 + i * 0.3) + 1) * 90 + Math.random() * 30
          );
        }
      } else {
        dataArray.fill(4);
      }

      const barWidth = (width / 32) * 0.7;
      let x = 0;

      for (let i = 0; i < 32; i++) {
        const barHeight = (dataArray[i] / 255) * height * 0.85;

        const gradient = ctx.createLinearGradient(0, height, 0, 0);
        gradient.addColorStop(0, "#af50ff");
        gradient.addColorStop(1, "#e1bdff");

        ctx.fillStyle = gradient;
        ctx.shadowColor = "#af50ff";
        ctx.shadowBlur = isPlaying ? 10 : 0;
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);
        x += barWidth + (width / 32) * 0.3;
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [isPlaying, analyserNode]);

  return (
    <div className="w-full h-32 dope-card bg-near-black/90 p-2 flex items-center justify-center relative overflow-hidden border border-almost-white/15">
      <canvas
        ref={canvasRef}
        width={360}
        height={110}
        className="w-full h-full block"
      />
    </div>
  );
};
