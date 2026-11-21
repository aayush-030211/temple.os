"use client";

import React, { useState } from "react";
import { Send, User } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface MessageComposerProps {
  onSubmit: (name: string, message: string) => void;
}

const MAX_CHARS = 280;

export const MessageComposer: React.FC<MessageComposerProps> = ({ onSubmit }) => {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    soundManager.playSubmitConfirm();
    onSubmit(name, message);
    setMessage("");
  };

  const remaining = MAX_CHARS - message.length;

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 bg-[rgba(10,16,28,0.55)] border-t border-[rgba(255,210,125,0.2)] flex flex-col space-y-3 font-whyte text-[#F8F4EC]"
    >
      {/* Name underline input */}
      <div className="flex items-center space-x-2.5">
        <User className="w-4 h-4 text-[#F8F4EC] shrink-0" />
        <input
          type="text"
          placeholder="YOUR NAME / HANDLE (DEFAULT: ANONYMOUS)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 bg-transparent border-b border-[rgba(255,210,125,0.25)] px-1 py-1 text-xs text-[#F8F4EC] placeholder-[#F8F4EC]/40 outline-none focus:border-[#ffd27d] font-whyte-mono uppercase tracking-[0.1em]"
        />
      </div>

      {/* Message textarea & submit controls */}
      <div className="flex items-end space-x-3">
        <textarea
          rows={2}
          maxLength={MAX_CHARS}
          placeholder="LEAVE A GUEST ENTRY IN THE TEMPLE LOG..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="flex-1 bg-[rgba(14,20,36,0.5)] border border-[rgba(255,210,125,0.2)] rounded-[12px] p-2.5 text-xs text-[#F8F4EC] placeholder-[#F8F4EC]/40 outline-none focus:border-[#ffd27d] resize-none font-whyte"
        />

        <div className="flex flex-col items-end space-y-1 shrink-0">
          <span className="text-[10px] font-whyte-mono text-[#ffd27d]/70">
            {remaining}
          </span>
          <button
            type="submit"
            disabled={!message.trim()}
            className="px-4 py-2 bg-[#ffd27d] text-near-black rounded-[10px] font-whyte font-semibold text-xs flex items-center space-x-1.5 hover:bg-[#ffe5a8] transition-all disabled:opacity-40 gold-glow-sm"
          >
            <span>LOG</span>
            <Send className="w-3 h-3 text-near-black" />
          </button>
        </div>
      </div>
    </form>
  );
};
