"use client";

import React, { useState } from "react";
import { PortfolioNode } from "@/types/os.types";
import { PORTFOLIO_DATA } from "./portfolio-data";
import { FileGrid } from "./FileGrid";
import { FilePreview } from "./FilePreview";
import { ChevronRight, Folder } from "lucide-react";

export default function FileManagerApp() {
  const [currentFolder, setCurrentFolder] = useState<PortfolioNode>(PORTFOLIO_DATA);
  const [selectedItem, setSelectedItem] = useState<PortfolioNode | null>(
    PORTFOLIO_DATA.children?.[0] || null
  );

  const handleOpenItem = (node: PortfolioNode) => {
    if (node.type === "folder") {
      setCurrentFolder(node);
      setSelectedItem(null);
    } else {
      setSelectedItem(node);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[rgba(12,18,32,0.40)] backdrop-blur-md text-[#F8F4EC] select-none font-whyte">
      {/* Breadcrumb navigation bar with collision guard */}
      <div className="h-10 px-4 bg-[rgba(10,16,28,0.5)] border-b border-[rgba(255,210,125,0.2)] flex items-center space-x-1.5 text-xs font-whyte-mono uppercase tracking-[0.1em] overflow-hidden">
        <button
          onClick={() => {
            setCurrentFolder(PORTFOLIO_DATA);
            setSelectedItem(PORTFOLIO_DATA.children?.[0] || null);
          }}
          className="flex items-center space-x-1.5 text-[#ffd27d] font-medium hover:underline shrink-0"
        >
          <Folder className="w-3.5 h-3.5 text-[#F8F4EC]" />
          <span>ROOT</span>
        </button>
        {currentFolder.id !== "root" && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#ffd27d]/60 shrink-0" />
            <span className="text-[#F8F4EC] font-medium truncate">{currentFolder.name}</span>
          </>
        )}
      </div>

      {/* Main split view container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left file grid container */}
        <div className="flex-1 overflow-y-auto border-r border-[rgba(255,210,125,0.2)] p-2">
          <FileGrid
            items={currentFolder.children || []}
            selectedId={selectedItem?.id || null}
            onSelectItem={(node) => setSelectedItem(node)}
            onOpenItem={handleOpenItem}
          />
        </div>

        {/* Right project preview drawer */}
        <div className="w-80 bg-[rgba(10,16,28,0.35)] overflow-y-auto shrink-0">
          <FilePreview node={selectedItem} />
        </div>
      </div>
    </div>
  );
}
