import React from "react";

interface BootProgressBarProps {
  progress: number;
}

export const BootProgressBar: React.FC<BootProgressBarProps> = ({ progress }) => {
  return (
    <div className="w-80 h-3 bg-near-black border border-almost-white/20 p-0.5 rounded-full relative overflow-hidden">
      <div
        className="h-full bg-signal-violet shadow-[0_0_12px_rgba(175,80,255,0.6)] rounded-full transition-all duration-150 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  );
};
