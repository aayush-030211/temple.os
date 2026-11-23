import React from "react";

interface BootProgressBarProps {
  progress: number;
}

export const BootProgressBar: React.FC<BootProgressBarProps> = ({ progress }) => {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className="relative w-72 sm:w-88 md:w-96 flex items-center">
      {/* Outer track: lacquer charcoal with soft rose-gold border */}
      <div className="w-full h-2.5 bg-[rgba(26,16,22,0.75)] border border-[rgba(244,114,182,0.35)] p-0.5 rounded-full relative overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.6)]">
        {/* Sakura rose-gold to sunset amber gradient fill */}
        <div
          className="h-full bg-gradient-to-r from-[#e11d48] via-[#f472b6] to-[#ffd27d] shadow-[0_0_16px_rgba(244,114,182,0.7)] rounded-full transition-all duration-150 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>

      {/* Floating glowing sakura flower petal at the progress head */}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-all duration-150 ease-out text-base drop-shadow-[0_0_8px_rgba(244,114,182,0.9)]"
        style={{ left: `${clamped}%` }}
      >
        🌸
      </div>
    </div>
  );
};
