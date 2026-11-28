"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useHostileStore } from "@/stores/useHostileStore";

const TempleNightScene = dynamic(
  () =>
    import("@/components/scene/TempleNightScene").then(
      (mod) => mod.TempleNightScene
    ),
  { ssr: false }
);

const SynapsePointCloudScene = dynamic(
  () =>
    import("@/components/scene/SynapsePointCloudScene").then(
      (mod) => mod.SynapsePointCloudScene
    ),
  { ssr: false }
);

export function SceneHost() {
  const osMode = useHostileStore((s) => s.osMode);

  if (osMode === "synapse") {
    return <SynapsePointCloudScene className="w-full h-full absolute inset-0" />;
  }

  return <TempleNightScene className="w-full h-full absolute inset-0" />;
}
