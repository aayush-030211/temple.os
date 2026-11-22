import { AppDefinition, AppId } from "@/types/os.types";
import { Terminal, FolderGit2, Music, MessageSquareCode, Shield, Globe } from "lucide-react";
import dynamic from "next/dynamic";

// Dynamic imports for desktop apps
const TerminalApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/terminal/Terminal"), { ssr: false });
const FileManagerApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/file-manager/FileManager"), { ssr: false });
const MusicPlayerApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/music-player/MusicPlayer"), { ssr: false });
const GuestbookApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/guestbook/Guestbook"), { ssr: false });
const SystemMonitorApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/security/SystemMonitor"), { ssr: false });
const BrowserApp = dynamic<{ windowId?: string }>(() => import("@/components/apps/browser/Browser"), { ssr: false });

export const appRegistry: Record<AppId, AppDefinition> = {
  terminal: {
    id: "terminal",
    title: "Terminal",
    icon: Terminal,
    component: TerminalApp,
    defaultSize: { width: 720, height: 460 },
    minSize: { width: 440, height: 280 },
    singleInstance: false,
    pinned: true,
  },
  files: {
    id: "files",
    title: "Portfolio Files",
    icon: FolderGit2,
    component: FileManagerApp,
    defaultSize: { width: 800, height: 520 },
    minSize: { width: 520, height: 340 },
    singleInstance: true,
    pinned: true,
  },
  security: {
    id: "security",
    title: "System Monitor",
    icon: Shield,
    component: SystemMonitorApp,
    defaultSize: { width: 760, height: 540 },
    minSize: { width: 480, height: 360 },
    singleInstance: true,
    pinned: true,
  },
  music: {
    id: "music",
    title: "Synth Deck Audio",
    icon: Music,
    component: MusicPlayerApp,
    defaultSize: { width: 660, height: 460 },
    minSize: { width: 480, height: 380 },
    singleInstance: true,
    pinned: true,
  },
  guestbook: {
    id: "guestbook",
    title: "Guestbook BBS",
    icon: MessageSquareCode,
    component: GuestbookApp,
    defaultSize: { width: 600, height: 520 },
    minSize: { width: 440, height: 360 },
    singleInstance: true,
    pinned: true,
  },
  browser: {
    id: "browser",
    title: "Oracle Browser",
    icon: Globe,
    component: BrowserApp,
    defaultSize: { width: 940, height: 600 },
    minSize: { width: 480, height: 360 },
    singleInstance: false,
    pinned: true,
  },
};
