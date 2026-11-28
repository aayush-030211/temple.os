"use client";

import React from "react";
import { PortfolioNode } from "@/types/os.types";
import { ExternalLink, Github, Tag, FileText } from "lucide-react";

interface FilePreviewProps {
  node: PortfolioNode | null;
}

export const FilePreview: React.FC<FilePreviewProps> = ({ node }) => {
  if (!node || !node.content) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#F8F4EC]/50 text-center space-y-2 font-whyte-mono uppercase tracking-[0.1em]">
        <FileText className="w-8 h-8 text-[#F8F4EC]/30" />
        <p className="text-xs">SELECT A FILE NODE TO INSPECT DETAILS</p>
      </div>
    );
  }

  const { description, tags, liveUrl, repoUrl } = node.content;

  return (
    <div className="w-full h-full p-4 flex flex-col justify-between space-y-4 overflow-y-auto font-whyte text-[#F8F4EC]">
      <div className="space-y-4">
        {/* Title */}
        <div className="border-b border-[rgba(255,210,125,0.2)] pb-3">
          <h3 className="font-grandslang-italic text-2xl font-normal text-[#F8F4EC]">
            {node.name}
          </h3>
          <span className="text-[10px] font-whyte-mono tracking-[0.15em] text-[#ffd27d]/80 uppercase">
            {node.type.toUpperCase()} ITEM
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-[#F8F4EC]/90 leading-relaxed p-4 smoked-glass-card font-light">
          {description}
        </p>

        {/* Tags */}
        <div className="space-y-2">
          <div className="flex items-center space-x-1.5 text-xs text-[#ffd27d]/80 font-whyte-mono tracking-[0.1em] uppercase">
            <Tag className="w-3.5 h-3.5 text-[#F8F4EC]" />
            <span>TECHNOLOGY STACK</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-[8px] bg-[rgba(255,210,125,0.12)] border border-[rgba(255,210,125,0.25)] text-[#F8F4EC] text-[10px] font-whyte-mono uppercase tracking-[0.05em]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Action links */}
      <div className="pt-4 border-t border-[rgba(255,210,125,0.2)] flex items-center space-x-3">
        {liveUrl && (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2 px-3 rounded-[10px] bg-[#ffd27d] text-near-black font-whyte font-semibold text-xs flex items-center justify-center space-x-1.5 hover:bg-[#ffe5a8] transition-colors gold-glow-sm"
          >
            <span>LIVE DEMO</span>
            <ExternalLink className="w-3 h-3 text-near-black" />
          </a>
        )}
        {repoUrl && (
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 px-3 rounded-[10px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.6)] text-[#F8F4EC] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-colors flex items-center justify-center"
            title="View Source Repository"
          >
            <Github className="w-4 h-4 text-[#F8F4EC]" />
          </a>
        )}
      </div>
    </div>
  );
};
