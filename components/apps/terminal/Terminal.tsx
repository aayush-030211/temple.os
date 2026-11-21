"use client";

import React, { useState, useRef, useEffect } from "react";
import { TerminalLogEntry } from "./terminal.types";
import { COMMANDS } from "./commands";
import { useWindowStore } from "@/stores/useWindowStore";
import { AppId } from "@/types/os.types";

export default function TerminalApp() {
  const [logs, setLogs] = useState<TerminalLogEntry[]>([
    {
      id: "welcome-1",
      type: "system",
      content: "TEMPLE NIGHT OS // TERMINAL ENGINE v2.6.0 [TTY1]",
    },
    {
      id: "welcome-2",
      type: "system",
      content: "Type 'help' to view available commands or 'open <app>' to launch applications.",
    },
  ]);
  const [inputVal, setInputVal] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const openWindow = useWindowStore((state) => state.openWindow);

  const scrollToBottom = () => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [logs]);

  const handleExecute = async (cmdStr: string) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;

    setHistory((prev) => [...prev, trimmed]);
    setHistoryIdx(-1);

    const inputEntry: TerminalLogEntry = {
      id: `${Date.now()}-in`,
      type: "input",
      content: `temple@ninja:~$ ${trimmed}`,
    };

    setLogs((prev) => [...prev, inputEntry]);
    setInputVal("");

    const parts = trimmed.split(" ");
    const cmdName = parts[0].toLowerCase();
    const args = parts.slice(1);

    const cmd = COMMANDS[cmdName];
    if (!cmd) {
      setLogs((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          type: "error",
          content: `command not found: '${cmdName}' — type 'help' for available commands.`,
        },
      ]);
      return;
    }

    const ctx = {
      openApp: (appId: string) => openWindow(appId as AppId),
      clearLog: () => setLogs([]),
    };

    try {
      const result = await cmd.run(args, ctx);
      if (typeof result === "string" && result !== "") {
        setLogs((prev) => [
          ...prev,
          { id: `${Date.now()}-out`, type: "output", content: result },
        ]);
      } else if (Array.isArray(result)) {
        result.forEach((line, i) => {
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-out-${i}`, type: "output", content: line },
          ]);
        });
      }
    } catch {
      setLogs((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          type: "error",
          content: `An error occurred while executing command: ${cmdName}`,
        },
      ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleExecute(inputVal);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx =
          historyIdx === -1 ? history.length - 1 : Math.max(0, historyIdx - 1);
        setHistoryIdx(nextIdx);
        setInputVal(history[nextIdx] || "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx !== -1) {
        const nextIdx = historyIdx + 1;
        if (nextIdx >= history.length) {
          setHistoryIdx(-1);
          setInputVal("");
        } else {
          setHistoryIdx(nextIdx);
          setInputVal(history[nextIdx] || "");
        }
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const matches = Object.keys(COMMANDS).filter((c) =>
        c.startsWith(inputVal.toLowerCase())
      );
      if (matches.length === 1) {
        setInputVal(matches[0]);
      }
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="w-full h-full bg-[rgba(12,18,32,0.45)] backdrop-blur-md p-4 font-whyte-mono text-xs overflow-y-auto flex flex-col justify-between select-text cursor-text text-[#F8F4EC]"
      ref={containerRef}
    >
      {/* Console output buffer */}
      <div className="space-y-1.5 pb-2">
        {logs.map((log) => (
          <div
            key={log.id}
            className={`whitespace-pre-wrap leading-relaxed ${
              log.type === "input"
                ? "text-[#ffd27d] font-semibold"
                : log.type === "error"
                ? "text-red-400 font-medium"
                : log.type === "system"
                ? "text-[#F8F4EC]/60"
                : "text-[#F8F4EC]"
            }`}
          >
            {log.content}
          </div>
        ))}
      </div>

      {/* Fixed CLI Input line */}
      <div className="flex items-center space-x-2 pt-2 border-t border-[rgba(255,210,125,0.2)] shrink-0">
        <span className="text-[#ffd27d] font-bold">temple@ninja:~$</span>
        <div className="flex-1 flex items-center relative">
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="w-full bg-transparent outline-none border-none text-[#F8F4EC] font-whyte-mono text-xs pr-2"
          />
        </div>
      </div>
    </div>
  );
}
