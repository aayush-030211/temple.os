"use client";

import React from "react";
import { Wifi, BatteryCharging } from "lucide-react";
import { AudioToggle } from "./AudioToggle";

export const StatusIcons: React.FC = () => {
  return (
    <div className="flex items-center space-x-3 text-[#F8F4EC] text-xs">
      <AudioToggle />
      <div className="flex items-center space-x-1" title="Network Connected: TEMPLE SHRINE NET">
        <Wifi className="w-4 h-4 text-[#F8F4EC]" />
      </div>
      <div className="flex items-center space-x-1 text-[#F8F4EC]" title="Hardware Power: 100% Charging">
        <BatteryCharging className="w-4 h-4 text-[#F8F4EC]" />
        <span className="font-whyte-mono text-[11px] tracking-[0.1em] text-[#F8F4EC] hidden md:inline">100%</span>
      </div>
    </div>
  );
};
