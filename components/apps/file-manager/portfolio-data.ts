import { PortfolioNode } from "@/types/os.types";

export const PORTFOLIO_DATA: PortfolioNode = {
  id: "root",
  type: "folder",
  name: "System Files & Projects",
  children: [
    {
      id: "web3-synth",
      type: "file",
      name: "Synthwave OS Engine",
      content: {
        description:
          "A fully interactive, browser-based synthwave desktop operating system simulation built with Next.js, TypeScript, Tailwind CSS, Framer Motion, and Web Audio API.",
        tags: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion", "Zustand", "Web Audio API"],
        liveUrl: "https://synthwave-os.demo",
        repoUrl: "https://github.com/developer/synthwave-os",
        coverImage: "/wallpapers/synthwave-grid.png",
      },
    },
    {
      id: "ideal-os-architecture",
      type: "file",
      name: "Ideal OS · Architecture Blueprint",
      content: {
        description:
          "Production architectural blueprint for an atomic, immutable operating system: Btrfs on LUKS2 with TPM 2.0 PCR 0+2+7 auto-unlock, systemd cgroups v2 slices, 100% zstd ZRAM swap, and SELinux enforcement.",
        tags: ["Linux Kernel", "Btrfs", "LUKS2", "TPM 2.0", "cgroups v2", "SELinux", "Architecture"],
        liveUrl: "https://ideal-os.internal/blueprint",
        repoUrl: "https://github.com/developer/ideal-os",
      },
    },
    {
      id: "ideal-os-storage",
      type: "file",
      name: "01-foundation-storage.sh",
      content: {
        description:
          "Phase 1 storage runbook: GPT partitioning, 512-bit AES-XTS LUKS2 volume formatting with Argon2id PBKDF, Btrfs subvolumes (@, @home, @var_log, @containers, @flatpak, @snapshots), and systemd-cryptenroll TPM2 sealing.",
        tags: ["Bash", "Btrfs", "LUKS2", "systemd-cryptenroll", "Storage", "Runbook"],
        repoUrl: "https://github.com/developer/ideal-os/blob/main/scripts/01-foundation.sh",
      },
    },
    {
      id: "ideal-os-kernel-conf",
      type: "file",
      name: "99-ideal-os-kernel.conf",
      content: {
        description:
          "Hardened sysctl tunables: vm.swappiness=150, vm.vfs_cache_pressure=50, tcp_congestion_control=bbr, ptrace_scope=2, dmesg_restrict=1, and network spoofing protections.",
        tags: ["Sysctl", "Kernel Hardening", "ZRAM", "BBR", "Network Security"],
        repoUrl: "https://github.com/developer/ideal-os/blob/main/configs/sysctl.d/99-ideal-os.conf",
      },
    },
    {
      id: "ideal-os-sandboxing",
      type: "file",
      name: "flatpak-global-overrides",
      content: {
        description:
          "Hermetic application isolation matrix: default-deny global override dropping filesystem access (!host;!home) and raw X11 sockets, requiring capability negotiation via XDG Document & Camera Portals.",
        tags: ["Flatpak", "Bubblewrap", "XDG Portals", "Wayland", "Sandboxing"],
        repoUrl: "https://github.com/developer/ideal-os/blob/main/scripts/06-sandboxing.sh",
      },
    },
    {
      id: "ai-copilot",
      type: "file",
      name: "Nexus AI Code Studio",
      content: {
        description:
          "High-performance cloud IDE with integrated multi-agent pair programming assistants, real-time code execution, and automated deployment pipelines.",
        tags: ["React", "Node.js", "WebSockets", "Docker", "Gemini API"],
        liveUrl: "https://nexus-ai.demo",
        repoUrl: "https://github.com/developer/nexus-ai-studio",
        coverImage: "/wallpapers/cyber-sunset.png",
      },
    },
    {
      id: "crypto-visualizer",
      type: "file",
      name: "CyberDeck 3D Audio Visualizer",
      content: {
        description:
          "GPU-accelerated WebGL 3D sound visualizer reacting in real-time to micro-frequency spectrum analysis and custom shader shaders.",
        tags: ["Three.js", "WebGL", "GLSL", "Web Audio", "TypeScript"],
        liveUrl: "https://cyberdeck-audio.demo",
        repoUrl: "https://github.com/developer/cyberdeck-audio",
        coverImage: "/wallpapers/neon-void.png",
      },
    },
    {
      id: "cloud-mesh",
      type: "file",
      name: "HyperMesh Distributed Cache",
      content: {
        description:
          "Sub-millisecond latency distributed memory store engineered in Rust with custom Raft consensus and auto-partitioning.",
        tags: ["Rust", "Tokio", "gRPC", "Distributed Systems"],
        liveUrl: "https://hypermesh.demo",
        repoUrl: "https://github.com/developer/hypermesh-rust",
        coverImage: "/wallpapers/amber-matrix.png",
      },
    },
  ],
};
