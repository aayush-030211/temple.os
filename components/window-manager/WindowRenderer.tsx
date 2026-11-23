import React from "react";
import { AnimatePresence } from "framer-motion";
import { useWindowStore } from "@/stores/useWindowStore";
import { WindowFrame } from "./WindowFrame";

export const WindowRenderer: React.FC = () => {
  const windows = useWindowStore((state) => state.windows);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <AnimatePresence>
        {windows.map((win) => (
          <WindowFrame key={win.id} instance={win} />
        ))}
      </AnimatePresence>
    </div>
  );
};
