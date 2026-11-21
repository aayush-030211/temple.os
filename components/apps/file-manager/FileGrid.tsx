"use client";

import React from "react";
import { PortfolioNode } from "@/types/os.types";
import { Folder, FileCode } from "lucide-react";

interface FileGridProps {
  items: PortfolioNode[];
  selectedId: string | null;
  onSelectItem: (node: PortfolioNode) => void;
  onOpenItem: (node: PortfolioNode) => void;
}

export const FileGrid: React.FC<FileGridProps> = ({
  items,
  selectedId,
  onSelectItem,
  onOpenItem,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 font-whyte">
      {items.map((node) => {
        const isSelected = selectedId === node.id;
        const isFolder = node.type === "folder";

        return (
          <div
            key={node.id}
            onClick={() => onSelectItem(node)}
            onDoubleClick={() => onOpenItem(node)}
            className={`p-4 rounded-[16px] smoked-glass-card flex flex-col items-center justify-center space-y-2 text-center cursor-pointer transition-all select-none ${
              isSelected
                ? "!border-[#ffd27d] !bg-[rgba(255,210,125,0.18)] gold-glow-sm"
                : "hover:border-[rgba(255,210,125,0.5)] hover:bg-[rgba(22,34,58,0.55)]"
            }`}
          >
            {isFolder ? (
              <Folder className="w-8 h-8 text-[#F8F4EC]" />
            ) : (
              <FileCode className="w-8 h-8 text-[#F8F4EC]/85" />
            )}
            <span className="text-xs text-[#F8F4EC] font-medium truncate w-full">
              {node.name}
            </span>
            <span className="text-[10px] font-whyte-mono text-[#ffd27d]/70 uppercase">
              {isFolder ? `${node.children?.length || 0} items` : "Source"}
            </span>
          </div>
        );
      })}
    </div>
  );
};
