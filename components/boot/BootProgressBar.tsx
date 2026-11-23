import React from "react";

interface BootProgressBarProps {
  progress: number;
}

export const BootProgressBar: React.FC<BootProgressBarProps> = ({ progress }) => {
  return (
    <div className="w-80 md:w-96 h-2.5 bg-[rgba(9,15,29,0.70)] border border-[rgba(255,210,125,0.35)] p-0.5 rounded-full relative overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.6)]">
      <div
        className="h-full bg-gradient-to-r from-[#a8621f] via-[#ffd27d] to-[#fff5df] shadow-[0_0_16px_rgba(255,210,125,0.7)] rounded-full transition-all duration-150 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  );
};
