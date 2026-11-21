"use client";

import dynamic from "next/dynamic";
import "@designcodeio/threeui/style.css";

const TempleNightScene = dynamic(
  () =>
    import("@designcodeio/threeui/components/TempleNightScene").then(
      (mod) => mod.TempleNightScene
    ),
  { ssr: false }
);

export function Scene() {
  return (
    <div className="shader-frame w-full h-full absolute inset-0 z-0 pointer-events-auto">
      <TempleNightScene className="w-full h-full absolute inset-0" />
    </div>
  );
}

export default Scene;
