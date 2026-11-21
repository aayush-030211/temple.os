"use client";

import React, { useState, useEffect } from "react";
import { formatTime, formatDate } from "@/lib/utils";

export const SystemClock: React.FC = () => {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!time) {
    return (
      <div className="text-xs font-whyte-mono text-[#ffd27d]/60 tracking-widest">
        --:--
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2.5 text-xs font-whyte-mono tracking-[0.14em] text-[#F8F4EC] uppercase select-none px-3 py-1 rounded-[12px] bg-[rgba(12,18,32,0.55)] border border-[rgba(255,210,125,0.2)] shadow-sm">
      <span className="text-[#ffd27d] font-semibold drop-shadow-sm">
        {formatTime(time)}
      </span>
      <span className="text-[rgba(255,210,125,0.4)]">•</span>
      <span className="text-[#F8F4EC]/80 font-light">
        {formatDate(time)}
      </span>
    </div>
  );
};
