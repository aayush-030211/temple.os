"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence } from "framer-motion";
import "@designcodeio/threeui/style.css";
import { Desktop } from "@/components/shell/Desktop";
import { TopBar } from "@/components/shell/TopBar";
import { Dock } from "@/components/shell/Dock";
import { AboutModal } from "@/components/shell/AboutModal";
import { NinjaCompanion } from "@/components/shell/NinjaCompanion";
import { BootLoader } from "@/components/boot/BootLoader";
import { useSystemStore } from "@/stores/useSystemStore";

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
  const isBooted = useSystemStore((state) => state.isBooted);
  const setBooted = useSystemStore((state) => state.setBooted);

  return (
    <main
      className="shader-frame w-screen h-screen overflow-hidden fixed inset-0"
      style={{
        background:
          "radial-gradient(ellipse at 50% 35%, #152238 0%, #0d1627 48%, #05070a 100%)",
      }}
    >
      {/* 3D LIVE INTERACTIVE FRONTEND (Temple Night Ninja Scene) */}
      <TempleNightScene className="w-full h-full absolute inset-0" />

      {/* SMOKED GLASSMORPHISM OPERATING SYSTEM (Floating Layers) */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between">
        {/* Floating Smoked Navy Top Navigation */}
        <TopBar
          onRestart={() => {
            setBooted(false);
            window.location.reload();
          }}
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

      {/* IMMERSIVE TEMPLE.OS BOOT LOADING MENU (Masks startup delay & WebGL shaders) */}
      <AnimatePresence>
        {!isBooted && (
          <BootLoader onComplete={() => setBooted(true)} />
        )}
      </AnimatePresence>
    </main>
  );
}
