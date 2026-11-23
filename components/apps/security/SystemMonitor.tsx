"use client";

import React, { useState } from "react";
import { Shield, Cpu, HardDrive, Lock, RefreshCw, CheckCircle2 } from "lucide-react";
import { soundManager } from "@/lib/sound";

export default function SystemMonitor() {
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [rebuildLogs, setRebuildLogs] = useState<string[]>([]);
  const [auditScore, setAuditScore] = useState<number | null>(null);

  const handleRunRebuild = () => {
    soundManager.playClick();
    setIsRebuilding(true);
    setRebuildLogs([
      "[1/5] Checking TPM 2.0 PCR 0+2+7 sealed keys... OK",
      "[2/5] Reconciling immutable Btrfs subvolumes (@, @home, @snapshots)... OK",
      "[3/5] Verifying zram-generator zstd swap (16.0 GB)... ACTIVE",
      "[4/5] Enforcing SELinux and Firewalld (default-deny inbound)... VERIFIED",
      "[5/6] Auditing Flatpak sandbox default-deny global overrides... ENFORCED",
      "[6/6] CyberShield WAF & Anti-SSRF Data Loss Prevention... ACTIVE (DEFCON 1)",
      "STATUS: System reconciled to 100% declared baseline. Zero data leak protocol enforced.",
    ]);
    setTimeout(() => {
      setIsRebuilding(false);
      soundManager.playSubmitConfirm();
    }, 1200);
  };

  const handleRunAudit = () => {
    soundManager.playClick();
    setAuditScore(80);
    soundManager.playSubmitConfirm();
  };

  return (
    <div className="w-full h-full bg-[rgba(12,18,32,0.40)] backdrop-blur-md text-[#F8F4EC] font-whyte p-5 overflow-y-auto space-y-4 select-none">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-3 min-w-0">
        <div className="flex items-center space-x-3 min-w-0 mr-3 flex-1">
          <div className="w-8 h-8 rounded-[10px] bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.35)] flex items-center justify-center text-[#F8F4EC] shrink-0">
            <Shield className="w-5 h-5 text-[#F8F4EC]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-wider uppercase font-whyte text-[#F8F4EC] truncate">
              Temple Night · System Architecture & Security
            </h2>
            <p className="text-[11px] font-whyte-mono text-[#ffd27d]/80 truncate">
              Linux 6.12.4-glass-atomic x86_64 · Measured Boot: 3.2s
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <span className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-whyte-mono font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">ENFORCING & SECURED</span>
          </span>
        </div>
      </div>

      {/* Grid of Key Subsystems with balanced columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Memory & ZRAM */}
        <div className="smoked-glass-card p-4 space-y-2.5 rounded-[16px]">
          <div className="flex items-center justify-between text-[#ffd27d]/80 text-xs font-whyte-mono">
            <span className="flex items-center space-x-1.5">
              <Cpu className="w-4 h-4 text-[#F8F4EC]" />
              <span>MEMORY & ZRAM</span>
            </span>
            <span className="text-emerald-400 font-medium">OPTIMAL</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#F8F4EC]/80">Physical RAM</span>
              <span className="font-whyte-mono text-[#F8F4EC]">1.18 GB / 16.0 GB</span>
            </div>
            <div className="w-full bg-[rgba(255,210,125,0.15)] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#ffd27d] h-full w-[7%]" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#F8F4EC]/80">ZRAM Swap</span>
              <span className="font-whyte-mono text-[#F8F4EC]">0.12 GB (zstd)</span>
            </div>
            <div className="w-full bg-[rgba(255,210,125,0.15)] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#F8F4EC] h-full w-[1%]" />
            </div>
          </div>
          <p className="text-[10px] font-whyte-mono text-[#ffd27d]/70 truncate">
            pressure: &lt;50%
          </p>
        </div>

        {/* Security & Access */}
        <div className="smoked-glass-card p-4 space-y-2.5 rounded-[16px]">
          <div className="flex items-center justify-between text-[#ffd27d]/80 text-xs font-whyte-mono">
            <span className="flex items-center space-x-1.5">
              <Lock className="w-4 h-4 text-[#F8F4EC]" />
              <span>PERIMETER</span>
            </span>
            <span className="text-emerald-400 font-medium">ACTIVE</span>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between py-0.5 border-b border-[rgba(255,210,125,0.15)]">
              <span className="text-[#F8F4EC]/80">MAC Policy</span>
              <span className="font-whyte-mono text-emerald-400 font-medium">SELinux</span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-[rgba(255,210,125,0.15)]">
              <span className="text-[#F8F4EC]/80">Firewall</span>
              <span className="font-whyte-mono text-[#F8F4EC]">Default Deny</span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-[rgba(255,210,125,0.15)]">
              <span className="text-[#F8F4EC]/80">Hardware</span>
              <span className="font-whyte-mono text-[#F8F4EC]">USBGuard</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-[#F8F4EC]/80">DNS-over-TLS</span>
              <span className="font-whyte-mono text-[#F8F4EC]">Quad9</span>
            </div>
          </div>
        </div>

        {/* Storage & Snapshots */}
        <div className="smoked-glass-card p-4 space-y-2.5 rounded-[16px]">
          <div className="flex items-center justify-between text-[#ffd27d]/80 text-xs font-whyte-mono">
            <span className="flex items-center space-x-1.5">
              <HardDrive className="w-4 h-4 text-[#F8F4EC]" />
              <span>STORAGE</span>
            </span>
            <span className="text-emerald-400 font-medium">STABLE</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#F8F4EC]/80">Btrfs Root</span>
              <span className="font-whyte-mono text-[#F8F4EC]">24.2 / 512 GB</span>
            </div>
            <div className="w-full bg-[rgba(255,210,125,0.15)] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#ffd27d] h-full w-[5%]" />
            </div>
          </div>
          <div className="text-[10px] text-[#ffd27d]/70 space-y-0.5 font-whyte-mono">
            <div className="truncate">Bootloader: systemd-boot</div>
            <div className="truncate">Snapshot: snap-20261121</div>
            <div className="truncate">Btrbk: Hourly timer active</div>
          </div>
        </div>
      </div>

      {/* Action / Rebuild trigger section */}
      <div className="smoked-glass-card p-5 space-y-3.5 rounded-[16px]">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="space-y-0.5 min-w-0 mr-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F8F4EC] font-whyte">
              System Declarative Reconciler
            </h3>
            <p className="text-[11px] font-whyte-mono text-[#ffd27d]/80">
              Atomically verify current runtime against Git declarative state
            </p>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleRunAudit}
              className="px-3 py-1.5 rounded-[10px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.6)] text-[#F8F4EC] text-xs hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all"
            >
              Run Audit
            </button>
            <button
              onClick={handleRunRebuild}
              disabled={isRebuilding}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-[10px] bg-[#ffd27d] text-near-black font-semibold text-xs hover:bg-[#ffe5a8] transition-all gold-glow disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRebuilding ? "animate-spin" : ""}`} />
              <span>{isRebuilding ? "Reconciling..." : "Reconcile"}</span>
            </button>
          </div>
        </div>

        {rebuildLogs.length > 0 && (
          <div className="p-3 bg-[rgba(10,15,26,0.6)] border border-[rgba(255,210,125,0.2)] rounded-[10px] font-whyte-mono text-[11px] space-y-1 text-emerald-400">
            {rebuildLogs.map((log, i) => (
              <div key={i}>{log}</div>
            ))}
          </div>
        )}

        {auditScore !== null && (
          <div className="p-3 bg-[rgba(255,210,125,0.12)] border border-[rgba(255,210,125,0.3)] rounded-[10px] flex items-center justify-between text-xs font-whyte-mono">
            <span className="text-[#ffd27d] font-semibold">Security Hardening Index</span>
            <span className="text-emerald-400 font-bold text-sm">{auditScore} / 100 [A-Tier]</span>
          </div>
        )}
      </div>
    </div>
  );
}
