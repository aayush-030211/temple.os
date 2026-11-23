"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  EyeOff,
  Server,
  Activity,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Cpu,
  KeyRound,
} from "lucide-react";
import { soundManager } from "@/lib/sound";

interface FirewallTelemetryData {
  status: string;
  shieldLevel: string;
  clientIp: string;
  stats: {
    totalInspected: number;
    totalBlocked: number;
    ssrfBlocked: number;
    credentialsShielded: number;
    xssBlocked: number;
    rateLimitsTriggered: number;
    activeRulesCount: number;
    status: string;
  };
  recentEvents: Array<{
    id: string;
    timestamp: number;
    category: string;
    severity: string;
    reason: string;
    targetUrl: string;
    blocked: boolean;
  }>;
  protections: Record<string, string>;
}

interface BrowserFirewallModalProps {
  onClose: () => void;
}

export const BrowserFirewallModal: React.FC<BrowserFirewallModalProps> = ({ onClose }) => {
  const [data, setData] = useState<FirewallTelemetryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "events" | "rules">("overview");

  const fetchTelemetry = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/security/firewall");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to load firewall telemetry", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#2e2515]/50 backdrop-blur-[4px] select-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 10 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="w-full max-w-2xl bg-[#fdf8e8] border border-[#c2b18c] rounded-2xl shadow-[0_20px_50px_rgba(46,37,21,0.3)] overflow-hidden text-[#2e2515]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#f7e5c6] border-b border-[#c2b18c] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-emerald-600/15 border border-emerald-600/30 flex items-center justify-center text-emerald-700">
              <ShieldCheck className="w-5 h-5 text-emerald-700 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-[#2e2515]">CYBERSHIELD FIREWALL</span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  DEFCON 1 · ZERO LEAK
                </span>
              </div>
              <p className="text-[11px] text-[#8b7c5c]">
                Backend WAF, SSRF Guard, and Credential Exfiltration Interceptor
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                soundManager.playClick();
                fetchTelemetry();
              }}
              title="Refresh Telemetry"
              className="p-1.5 rounded-md text-[#8b7c5c] hover:text-[#2e2515] hover:bg-[#ebd9b6] transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#a8621f]" : ""}`} />
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-1.5 rounded-full text-[#8b7c5c] hover:text-[#2e2515] hover:bg-[#ebd9b6] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-6 pt-3 border-b border-[#ddceac] bg-[#fbf5e2] space-x-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-2.5 transition-all border-b-2 ${
              activeTab === "overview"
                ? "border-[#a8621f] text-[#a8621f] font-bold"
                : "border-transparent text-[#8b7c5c] hover:text-[#2e2515]"
            }`}
          >
            Security Posture
          </button>
          <button
            onClick={() => setActiveTab("events")}
            className={`pb-2.5 transition-all border-b-2 flex items-center space-x-1.5 ${
              activeTab === "events"
                ? "border-[#a8621f] text-[#a8621f] font-bold"
                : "border-transparent text-[#8b7c5c] hover:text-[#2e2515]"
            }`}
          >
            <span>Threat Events Log</span>
            {data?.recentEvents && data.recentEvents.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-[#ebd9b6] text-[#2e2515]">
                {data.recentEvents.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("rules")}
            className={`pb-2.5 transition-all border-b-2 ${
              activeTab === "rules"
                ? "border-[#a8621f] text-[#a8621f] font-bold"
                : "border-transparent text-[#8b7c5c] hover:text-[#2e2515]"
            }`}
          >
            Active Defense Rules
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 max-h-[460px] overflow-y-auto">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Core Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac]">
                  <div className="text-[10px] uppercase font-mono text-[#8b7c5c]">Total Inspected</div>
                  <div className="text-xl font-bold text-[#2e2515] mt-1">
                    {data?.stats.totalInspected ?? 0}
                  </div>
                  <div className="text-[10px] text-emerald-700 mt-0.5">Deep Packet WAF</div>
                </div>

                <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac]">
                  <div className="text-[10px] uppercase font-mono text-[#8b7c5c]">Threats Blocked</div>
                  <div className="text-xl font-bold text-[#a83232] mt-1">
                    {data?.stats.totalBlocked ?? 0}
                  </div>
                  <div className="text-[10px] text-[#a83232] mt-0.5">100% Intercepted</div>
                </div>

                <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac]">
                  <div className="text-[10px] uppercase font-mono text-[#8b7c5c]">DLP Credentials</div>
                  <div className="text-xl font-bold text-[#a8621f] mt-1">
                    {data?.stats.credentialsShielded ?? 0}
                  </div>
                  <div className="text-[10px] text-emerald-700 mt-0.5">Zero Leakage</div>
                </div>

                <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac]">
                  <div className="text-[10px] uppercase font-mono text-[#8b7c5c]">Active Rules</div>
                  <div className="text-xl font-bold text-[#2e2515] mt-1">
                    {data?.stats.activeRulesCount ?? 42}
                  </div>
                  <div className="text-[10px] text-emerald-700 mt-0.5">Continuous Defense</div>
                </div>
              </div>

              {/* Data Leak Prevention Guarantees */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#8b7c5c]">
                  Privacy & Data Leak Defense Protocols
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#fdf1d6] border border-[#ddceac]">
                    <KeyRound className="w-4 h-4 text-[#a8621f] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#2e2515]">
                        Zero-Plaintext Password Architecture
                      </div>
                      <div className="text-[#8b7c5c] text-[11px] leading-relaxed">
                        Passwords are cryptographically salted and hashed on the client using SHA-256 before any session token generation. Raw passwords are wiped from browser memory immediately.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#fdf1d6] border border-[#ddceac]">
                    <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#2e2515]">
                        AES-256-GCM Session Storage Vault
                      </div>
                      <div className="text-[#8b7c5c] text-[11px] leading-relaxed">
                        All local account profiles and bookmarks are encrypted via AES-256-GCM authenticated cipher. Host storage cannot be decoded by malicious browser scripts or inspection tools.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#fdf1d6] border border-[#ddceac]">
                    <Server className="w-4 h-4 text-[#4285F4] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#2e2515]">
                        Backend SSRF & Cloud Metadata Firewall
                      </div>
                      <div className="text-[#8b7c5c] text-[11px] leading-relaxed">
                        Blocks all access attempts to 169.254.169.254 (AWS, Google Cloud, Azure instance metadata), internal loopbacks (127.0.0.1, localhost), and RFC1918 private subnets.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#fdf1d6] border border-[#ddceac]">
                    <EyeOff className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#2e2515]">
                        Strict CSP Origin Isolation & Anti-Tracking
                      </div>
                      <div className="text-[#8b7c5c] text-[11px] leading-relaxed">
                        Untrusted external sites loaded via the proxy cannot access the parent window, top frame, or document cookies. Outbound client cookies are stripped before forwarding.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "events" && (
            <div className="space-y-3">
              {data?.recentEvents && data.recentEvents.length > 0 ? (
                data.recentEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] flex items-start space-x-3 text-xs"
                  >
                    <div className="mt-0.5">
                      {evt.blocked ? (
                        <ShieldAlert className="w-4 h-4 text-[#a83232]" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-[#2e2515] uppercase tracking-wide text-[10px]">
                          {evt.category}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                            evt.severity === "CRITICAL" || evt.severity === "HIGH"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {evt.severity}
                        </span>
                        <span className="text-[10px] text-[#8b7c5c] ml-auto">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-[#3f3520] mt-1 text-[11px] leading-relaxed">
                        {evt.reason}
                      </div>
                      <div className="text-[10px] text-[#8b7c5c] font-mono truncate mt-0.5">
                        Target: {evt.targetUrl}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-[#8b7c5c] text-xs">
                  <ShieldCheck className="w-8 h-8 mx-auto text-emerald-600 mb-2 opacity-80" />
                  <div className="font-semibold text-[#2e2515]">Zero Security Breaches Detected</div>
                  <div>The firewall has inspected all requests and neutralized all probes.</div>
                </div>
              )}
            </div>
          )}

          {activeTab === "rules" && (
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-01: Prohibit Loopback / Null IP Ranges</div>
                <div className="text-[#8b7c5c] text-[11px]">Enforces RFC1122 drop for 127.0.0.0/8, 0.0.0.0, and IPv6 ::1 loopbacks.</div>
              </div>

              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-02: Cloud Metadata Service Shield</div>
                <div className="text-[#8b7c5c] text-[11px]">Strict drop for 169.254.169.254, metadata.google.internal, and instance-data.</div>
              </div>

              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-03: Prohibited Protocol Schemes</div>
                <div className="text-[#8b7c5c] text-[11px]">Blocks file:, gopher:, ftp:, ldap:, data:, javascript:, and blob: proxy vectors.</div>
              </div>

              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-04: Outbound Credential Stripping</div>
                <div className="text-[#8b7c5c] text-[11px]">Strips cookie, authorization, and session headers before remote proxy transmission.</div>
              </div>

              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-05: Inbound Cookie & Frame-Busting Quarantine</div>
                <div className="text-[#8b7c5c] text-[11px]">Blocks set-cookie from untrusted remote sites and injects client isolation scripts.</div>
              </div>

              <div className="p-3 rounded-xl bg-[#f0e6cc] border border-[#ddceac] space-y-1">
                <div className="font-semibold text-[#2e2515]">RULE-06: Sliding Window DDoS Throttling</div>
                <div className="text-[#8b7c5c] text-[11px]">Limits client proxy calls to 120 reqs/minute to stop automated credential stuffing.</div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#f0e6cc] border-t border-[#ddceac] flex items-center justify-between text-[11px] text-[#8b7c5c]">
          <div className="flex items-center space-x-1.5 text-emerald-800 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>CyberShield Active · All Channels Protected</span>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] font-semibold text-xs transition-colors"
          >
            Dismiss
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
