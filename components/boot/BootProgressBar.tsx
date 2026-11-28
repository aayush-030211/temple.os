import React from "react";

interface BootProgressBarProps {
  progress: number;
}

export const BootProgressBar: React.FC<BootProgressBarProps> = ({ progress }) => {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className="relative w-64 sm:w-80 md:w-88 flex items-center">
      {/* Outer track: lacquer charcoal with soft rose-gold border */}
      <div className="w-full h-2 bg-[rgba(24,14,20,0.8)] border border-[rgba(244,114,182,0.3)] p-0.5 rounded-full relative overflow-hidden">
        {/* Sakura rose-gold to sunset amber gradient fill */}
        <div
          className="h-full bg-gradient-to-r from-[#e11d48] via-[#f472b6] to-[#ffd27d] rounded-full transition-all duration-100 ease-out will-change-[width]"
          style={{ width: `${clamped}%` }}
        />
      </div>

      {/* Subtle glowing progress head */}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-all duration-100 ease-out will-change-[left]"
        style={{ left: `${clamped}%` }}
      >
        <span className="block w-2.5 h-2.5 rounded-full bg-[#ffd27d] shadow-[0_0_10px_#ffd27d]" />
      </div>
    </div>
  );
};
