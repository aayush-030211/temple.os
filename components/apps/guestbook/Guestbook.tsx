"use client";

import React from "react";
import { useGuestbookStore } from "@/stores/useGuestbookStore";
import { MessageFeed } from "./MessageFeed";
import { MessageComposer } from "./MessageComposer";

export default function GuestbookApp() {
  const { entries, addEntry } = useGuestbookStore();

  return (
    <div className="w-full h-full flex flex-col bg-[rgba(12,18,32,0.40)] backdrop-blur-md text-[#F8F4EC] select-none font-whyte">
      {/* Header banner */}
      <div className="h-9 px-4 bg-[rgba(10,16,28,0.5)] border-b border-[rgba(255,210,125,0.2)] flex items-center justify-between font-whyte-mono text-xs uppercase tracking-[0.1em]">
        <span className="font-medium text-[#ffd27d]">TEMPLE NIGHT // GUESTBOOK FEED</span>
        <span className="text-[#F8F4EC]/60">{entries.length} ENTRIES LOGGED</span>
      </div>

      {/* Message feed */}
      <MessageFeed entries={entries} />

      {/* Composer */}
      <MessageComposer onSubmit={addEntry} />
    </div>
  );
}
