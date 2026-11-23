"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import "@designcodeio/threeui/style.css";
import { Desktop } from "@/components/shell/Desktop";
import { TopBar } from "@/components/shell/TopBar";
import { Dock } from "@/components/shell/Dock";
import { AboutModal } from "@/components/shell/AboutModal";
import { NinjaCompanion } from "@/components/shell/NinjaCompanion";

// Direct subpath import targets TempleNightScene, bypassing Webpack Asset Modules schema limitations
const TempleNightScene = dynamic(
  () =>
    import("@designcodeio/threeui/components/TempleNightScene").then(
      (mod) => mod.TempleNightScene
    ),
  { ssr: false }
);

export default function Page() {
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  return (
    <main
      className="shader-frame w-screen h-screen overflow-hidden fixed inset-0"
      style={{
        background:
          "radial-gradient(ellipse at 50% 35%, #152238 0%, #0c1424 48%, #05070a 100%)",
      }}
    >
      {/* 3D LIVE INTERACTIVE FRONTEND (Temple Night Ninja Scene) */}
      <TempleNightScene className="w-full h-full absolute inset-0" />

      {/* SMOKED GLASSMORPHISM OPERATING SYSTEM (Floating Layers) */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between">
        {/* Floating Smoked Navy Top Navigation */}
        <TopBar
          onRestart={() => window.location.reload()}
          onOpenAbout={() => setIsAboutOpen(true)}
        />

        {/* Desktop Icons, Window Manager & Context Menu */}
        <div className="flex-1">
          <Desktop onOpenAbout={() => setIsAboutOpen(true)} />
        </div>

        {/* Floating Smoked Navy Bottom Dock */}
        <Dock />

        {/* AI Shinobi Companion (Kage) */}
        <NinjaCompanion />

        {/* System Architecture / About Modal */}
        <AboutModal
          isOpen={isAboutOpen}
          onClose={() => setIsAboutOpen(false)}
        />
      </div>
    </main>
  );
}
