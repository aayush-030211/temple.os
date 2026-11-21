export interface TerminalContext {
  openApp: (appId: string) => void;
  clearLog: () => void;
}

export interface TerminalCommand {
  name: string;
  description: string;
  run: (
    args: string[],
    ctx: TerminalContext
  ) => string | string[] | Promise<string | string[]>;
}

export interface TerminalLogEntry {
  id: string;
  type: "input" | "output" | "error" | "system";
  content: string;
}
