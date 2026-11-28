"use client";

import React, { useState, useEffect } from "react";
import { X, KeyRound, PlugZap, Check } from "lucide-react";
import { useHostileStore } from "@/stores/useHostileStore";
import { soundManager } from "@/lib/sound";

interface PairingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAndConnect: (port: number, token: string) => void;
}

export const PairingModal: React.FC<PairingModalProps> = ({
  isOpen,
  onClose,
  onSaveAndConnect,
}) => {
  const daemonPort = useHostileStore((s) => s.daemonPort);
  const pairingToken = useHostileStore((s) => s.pairingToken);
  const connectionStatus = useHostileStore((s) => s.connectionStatus);
  const lastError = useHostileStore((s) => s.lastError);

  const [portStr, setPortStr] = useState(String(daemonPort));
  const [tokenInput, setTokenInput] = useState(pairingToken);

  useEffect(() => {
    if (isOpen) {
      setPortStr(String(daemonPort));
      setTokenInput(pairingToken);
    }
  }, [isOpen, daemonPort, pairingToken]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.playClick();
    const parsedPort = parseInt(portStr, 10);
    const validPort = Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 7777;
    onSaveAndConnect(validPort, tokenInput.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[9996] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md smoked-glass-window rounded-[20px] p-5 space-y-4 font-whyte text-[#F8F4EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-3">
          <div className="flex items-center space-x-2">
            <KeyRound className="w-4 h-4 text-[#ffd27d]" />
            <h3 className="font-whyte-mono text-xs uppercase tracking-wider font-bold">
              Synapse Daemon Pairing
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#F8F4EC]/75 leading-relaxed">
          Connect securely to your local Windows <code className="text-[#ffd27d]">synapse-daemon</code> over{" "}
          <code className="text-[#ffd27d]">ws://127.0.0.1</code>. Run{" "}
          <code className="text-[#ffd27d]">synapse-daemon --show-token</code> to view your per-install token.
        </p>

        {lastError && (
          <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-[11px] font-whyte-mono">
            {lastError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[10px] font-whyte-mono uppercase tracking-wider text-[#ffd27d]/80 mb-1">
              Loopback Port (127.0.0.1)
            </label>
            <input
              type="number"
              min={1024}
              max={65535}
              value={portStr}
              onChange={(e) => setPortStr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[rgba(10,15,26,0.75)] border border-white/15 focus:border-[#ffd27d] text-xs font-whyte-mono outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-whyte-mono uppercase tracking-wider text-[#ffd27d]/80 mb-1">
              Pairing Token
            </label>
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste 64-char hex token from auth.token..."
              className="w-full px-3 py-2 rounded-xl bg-[rgba(10,15,26,0.75)] border border-white/15 focus:border-[#ffd27d] text-xs font-whyte-mono outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[10px] font-whyte-mono uppercase text-[#F8F4EC]/60">
              Status: {connectionStatus}
            </span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl border border-white/15 text-xs hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#ffd27d] text-[#141008] font-semibold text-xs flex items-center space-x-1.5 hover:bg-[#ffe4a8]"
              >
                {tokenInput.trim() ? <PlugZap className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>{tokenInput.trim() ? "Connect" : "Save Unpaired"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
