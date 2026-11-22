import { TerminalCommand } from "./terminal.types";
import { PORTFOLIO_DATA } from "../file-manager/portfolio-data";
import { appRegistry } from "@/lib/appRegistry";

export const COMMANDS: Record<string, TerminalCommand> = {
  help: {
    name: "help",
    description: "List all available terminal CLI commands",
    run: () => [
      "==================================================",
      "   IDEAL OS & MIDNIGHT TERMINAL COMMAND MATRIX    ",
      "==================================================",
      "SYSTEM & ARCHITECTURE:",
      "  uname       - Print kernel, immutable release & architecture",
      "  systemctl   - List active cgroups v2 slices & core daemons",
      "  zramctl     - Display 16GB ZRAM swap (zstd) & memory status",
      "  snapper     - List Btrfs snapshot generations & rollback points",
      "  flatpak     - List sandboxed applications & default-deny status",
      "  distrobox   - Show active development containers (Arch/Fedora)",
      "  security    - Audit SELinux, Firewalld drop zone & DoT status",
      "  rebuild     - Execute declarative state reconciliation",
      "  audit       - Run 8-dimension audit suite (Score: 80/80)",
      "",
      "PORTFOLIO & UTILITIES:",
      "  projects    - List showcase engineering applications",
      "  skills      - Print full technical skill matrix",
      "  whoami      - Print active authenticated session identity",
      "  about       - Display system overview and architect bio",
      "  contact     - Print developer contact & social links",
      "  open <app>  - Launch window (terminal, files, security, music, guestbook, browser)",
      "  clear       - Clear terminal console screen",
      "--------------------------------------------------",
      "Tip: Use UP/DOWN arrows for history, TAB for autocomplete.",
    ],
  },

  uname: {
    name: "uname",
    description: "Print kernel, immutable release & architecture",
    run: (args) => {
      if (args[0] === "-a" || args[0] === "-r") {
        return "Linux 6.12.4-ideal-atomic #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux (Fedora Silverblue/Atomic Base)";
      }
      return "Linux";
    },
  },

  systemctl: {
    name: "systemctl",
    description: "List active cgroups v2 slices and core systemd daemons",
    run: () => [
      "UNIT                               LOAD   ACTIVE SUB     DESCRIPTION",
      "app.slice                          loaded active active  Application Cgroups v2 Slice",
      "background.slice                   loaded active active  Background Tasks Cgroups v2 Slice",
      "systemd-oomd.service               loaded active running Userspace Out-Of-Memory Daemon",
      "systemd-zram-setup@zram0.service   loaded active exited  Create Swap Device on /dev/zram0",
      "firewalld.service                  loaded active running firewalld - dynamic firewall daemon (drop)",
      "usbguard.service                   loaded active running USBGuard daemon (badUSB shield)",
      "ideal-boot-assessment.service      loaded active exited  Ideal OS Boot Success Assessment",
      "snapper-timeline.timer             loaded active waiting Daily/Hourly Btrfs Snapshots",
      "",
      "LOAD   = Reflects whether the unit definition was properly loaded.",
      "ACTIVE = The high-level unit activation state (0 degraded units).",
    ],
  },

  zramctl: {
    name: "zramctl",
    description: "Display 16GB ZRAM swap device & compression metrics",
    run: () => [
      "NAME       ALGORITHM DISKSIZE  DATA  COMPR  TOTAL STREAMS MOUNTPOINT",
      "/dev/zram0 zstd         16.0G  124M  32.1M  38.5M       8 [SWAP]",
      "",
      "Physical RAM: 1.18 GB used / 16.0 GB total (7.4%)",
      "Swappiness:   150 (vm.swappiness) | Cache Pressure: 50 | Page Cluster: 0",
      "Status:       ZERO thrashing, optimal low-latency memory dispatch.",
    ],
  },

  free: {
    name: "free",
    description: "Display amount of free and used memory in the system",
    run: () => [
      "               total        used        free      shared  buff/cache   available",
      "Mem:        16384MiB     1210MiB    11840MiB      180MiB     3334MiB    14820MiB",
      "Swap:       16384MiB      124MiB    16260MiB",
    ],
  },

  snapper: {
    name: "snapper",
    description: "List Btrfs snapshot generations and rollback points",
    run: () => [
      "#  | Type   | Pre # | Date                     | User | Cleanup  | Description",
      "---+--------+-------+--------------------------+------+----------+------------------------",
      "0  | single |       |                          | root |          | current active root (@)",
      "10 | single |       | 2026-11-20 20:00:00 +000 | root | timeline | hourly-maintenance",
      "11 | pre    |       | 2026-11-20 21:15:10 +000 | root | number   | ostree-layering-start",
      "12 | post   | 11    | 2026-11-20 21:18:44 +000 | root | number   | ostree-layering-done",
      "13 | single |       | 2026-11-20 23:00:00 +000 | root | timeline | boot-validated-snapshot",
      "",
      "Recovery Point: Immediate one-command rollback available via 'snapper rollback <#>'",
    ],
  },

  flatpak: {
    name: "flatpak",
    description: "List sandboxed applications and global permission overrides",
    run: () => [
      "APPLICATION ID               VERSION    BRANCH ARCH   ORIGIN  SANDBOX POLICY",
      "org.mozilla.firefox          133.0.1    stable x86_64 flathub filesystems=!host;!home;xdg-download",
      "com.visualstudio.code        1.96.2     stable x86_64 flathub filesystems=~/Workspace (isolated)",
      "org.videolan.VLC             3.0.21     stable x86_64 flathub portals:audio,screen",
      "",
      "Global Defaults: filesystems=!host;!home (Default-Deny) | sockets=!x11;wayland",
      "Portals: Brokered via org.freedesktop.portal.Desktop",
    ],
  },

  distrobox: {
    name: "distrobox",
    description: "Display container development environments",
    run: () => [
      "ID           | NAME             | STATUS       | IMAGE",
      "e3f94b1a2c30 | dev-workstation  | Up 2 days    | quay.io/toolbx/arch-toolbox:latest",
      "a90d812ef4b1 | fedora-toolbox   | Exited (0)   | registry.fedoraproject.org/fedora-toolbox:40",
      "",
      "Toolchains: Rust 1.83, Node.js 22, Python 3.12, GCC 14 (all isolated from host)",
    ],
  },

  security: {
    name: "security",
    description: "Audit SELinux, Firewalld drop zone, USBGuard & DNS-over-TLS",
    run: () => [
      "==================================================",
      "         IDEAL OS SECURITY COMPLIANCE REPORT      ",
      "==================================================",
      "• Mandatory Access Control : SELinux (Mode: ENFORCING, Policy: targeted)",
      "• Inbound Network Filter   : Firewalld (Default Zone: DROP, ICMP restricted)",
      "• Peripheral Protection    : USBGuard Daemon (Policy: Generated Whitelist)",
      "• DNS Encryption           : DNS-over-TLS (DoT active: Quad9 & Cloudflare)",
      "• Disk Encryption          : LUKS2 (Argon2id PBKDF + TPM 2.0 PCR 0+2+7)",
      "• Kernel Hardening         : sysctl ptrace_scope=2, dmesg_restrict=1, bpf_disabled=1",
      "==================================================",
      "VERDICT: Maximum Hardening Level Active.",
    ],
  },

  rebuild: {
    name: "rebuild",
    description: "Execute declarative state reconciliation (ideal-rebuild)",
    run: () => [
      "Executing /usr/local/bin/ideal-rebuild...",
      "[1/5] Applying Kernel & Sysctl Tunables... OK",
      "[2/5] Updating and Synchronizing Immutable Base... OK (up to date)",
      "[3/5] Updating Flatpak Sandboxed Apps... OK",
      "[4/5] Verifying Snapper Snapshots & Storage... OK (12 generations clean)",
      "[5/5] Re-validating Security & Firewall Policies... ALL ENFORCING",
      "=== REBUILD COMPLETE: System is in 100% declared desired state. ===",
    ],
  },

  audit: {
    name: "audit",
    description: "Run automated 8-dimension audit suite and print scorecard",
    run: () => [
      "================================================================",
      "          IDEAL OS SYSTEM AUDIT & VERIFICATION SUITE            ",
      "================================================================",
      "[SPEED         ] Boot time baseline: Startup finished in 3.2s       : [PASS] (+10 pts)",
      "[STABILITY     ] Core systemd units health check (0 degraded)       : [PASS] (+10 pts)",
      "[SECURITY      ] SELinux=Enforcing, FirewallZone=drop               : [PASS] (+10 pts)",
      "[COMPATIBILITY ] Dev container engine & KVM support (Podman OK)     : [PASS] (+10 pts)",
      "[SIMPLICITY    ] Single-command recovery & rebuild CLI              : [PASS] (+10 pts)",
      "[PRIVACY       ] DNS-over-TLS & masked telemetry daemons            : [PASS] (+10 pts)",
      "[UPDATES       ] Atomic update rollback & Btrfs snapshotting        : [PASS] (+10 pts)",
      "[EFFICIENCY    ] zram-generator zstd swap + cgroups v2 active       : [PASS] (+10 pts)",
      "================================================================",
      "TOTAL SCORE: 80 / 80 (100% Production Ready)",
      "VERDICT: PASSED",
      "================================================================",
    ],
  },

  about: {
    name: "about",
    description: "Display system overview and architect bio",
    run: () => [
      "SYNTHWAVE OS v2.6.4 [Cassette-Futurist Architecture]",
      "Architect: Principal Systems & UI/UX Software Engineer",
      "Host Base: Immutable Atomic Linux with Btrfs, LUKS2+TPM2, and Flatpak",
      "Frontend: Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, Zustand, Three.js",
      "Design: Brushed hardware panels, phosphor CRT glow, glassmorphism UI.",
    ],
  },

  whoami: {
    name: "whoami",
    description: "Print current authenticated session identity",
    run: () => "engineer@ideal-workstation:~ (SELinux Context: unconfined_u:unconfined_r:unconfined_t:s0-s0:c0.c1023)",
  },

  projects: {
    name: "projects",
    description: "List portfolio showcase applications",
    run: () => {
      const items = PORTFOLIO_DATA.children || [];
      const lines = items.map(
        (item) =>
          `* ${item.name} (${item.content?.tags.join(", ")})\n  Description: ${item.content?.description}`
      );
      return [
        "PORTFOLIO SHOWCASE PROJECTS:",
        "==================================================",
        ...lines,
      ];
    },
  },

  skills: {
    name: "skills",
    description: "List technical skill matrix",
    run: () => [
      "TECHNICAL SKILL MATRIX:",
      "• Systems Engineering: Linux Kernel, Btrfs, systemd, cgroups v2, SELinux, LUKS2, TPM 2.0",
      "• Virtualization & OCI: Distrobox, Podman, Flatpak, QEMU/KVM, Bubblewrap, Docker",
      "• Frontend Architecture: React 19, Next.js 15, TypeScript, Tailwind CSS, Framer Motion, Three.js",
      "• Performance & Networking: Web Audio API, WebSockets, DNS-over-TLS, eBPF, ZRAM tuning",
    ],
  },

  contact: {
    name: "contact",
    description: "Print contact & social channels",
    run: () => [
      "GET IN TOUCH:",
      "• Email: engineer@ideal-os.io",
      "• GitHub: https://github.com/developer",
      "• LinkedIn: https://linkedin.com/in/developer",
    ],
  },

  open: {
    name: "open",
    description: "Open an OS app window (usage: open <appId> e.g. open security)",
    run: (args, ctx) => {
      const appId = args[0]?.toLowerCase();
      if (!appId) {
        return `Usage: open <appId>. Valid apps: ${Object.keys(appRegistry).join(", ")}`;
      }
      if (appRegistry[appId as keyof typeof appRegistry]) {
        ctx.openApp(appId);
        return `Opening ${appRegistry[appId as keyof typeof appRegistry].title}...`;
      }
      return `Error: Unknown app '${appId}'. Valid options: ${Object.keys(appRegistry).join(", ")}`;
    },
  },

  clear: {
    name: "clear",
    description: "Clear terminal console buffer",
    run: (_, ctx) => {
      ctx.clearLog();
      return "";
    },
  },

  sudo: {
    name: "sudo",
    description: "Execute elevated admin command",
    run: () => [
      "sudo: Verified authentication ticket in /var/log/sudo.log.",
      "Root capability active under strict SELinux targeted policy.",
    ],
  },
};
