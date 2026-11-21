import { BaseApp } from '../../core/app-framework/BaseApp';
import { AppContext } from '../../types/os.types';

export class TerminalApp extends BaseApp {
  private container!: HTMLElement;
  private outputArea!: HTMLElement;
  private input!: HTMLInputElement;
  private cwd = '/home/user';
  private history: string[] = [];
  private historyIndex = -1;

  constructor(ctx: AppContext) {
    super(ctx);
  }

  public init(): void {}

  public mount(parent: HTMLElement): void {
    this.container = document.createElement('div');
    this.container.className = 'app-terminal';

    this.outputArea = document.createElement('div');
    this.outputArea.className = 'os-term-output';

    const inputLine = document.createElement('div');
    inputLine.className = 'os-term-input-line';

    const promptSpan = document.createElement('span');
    promptSpan.className = 'os-term-prompt';
    promptSpan.textContent = `user@browseros:${this.cwd}$ `;

    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'os-term-input';
    this.input.spellcheck = false;
    this.input.autocomplete = 'off';

    inputLine.append(promptSpan, this.input);
    this.container.append(this.outputArea, inputLine);
    parent.appendChild(this.container);
    this.rootElement = this.container;

    this.printLine('BrowserOS Kernel v1.0.0 Ready. Type "help" for a list of commands.');
    this.bindEvents(promptSpan);
    setTimeout(() => this.input.focus(), 50);
  }

  public override focus(): void {
    this.input?.focus();
  }

  private bindEvents(promptSpan: HTMLElement): void {
    this.container.addEventListener('click', () => this.input.focus());

    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = this.input.value.trim();
        if (cmd) {
          this.history.push(cmd);
          this.historyIndex = this.history.length;
          this.printLine(`user@browseros:${this.cwd}$ ${cmd}`);
          this.execute(cmd, promptSpan);
        } else {
          this.printLine(`user@browseros:${this.cwd}$ `);
        }
        this.input.value = '';
        this.scrollToBottom();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.input.value = this.history[this.historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.input.value = this.history[this.historyIndex];
        } else {
          this.historyIndex = this.history.length;
          this.input.value = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.handleTabComplete();
      }
    });
  }

  private execute(commandStr: string, promptSpan: HTMLElement): void {
    const tokens = this.parseTokens(commandStr);
    const cmd = tokens[0]?.toLowerCase();
    const args = tokens.slice(1);

    switch (cmd) {
      case 'help':
        this.printLine('Available commands: help, clear, echo, date, ls, cat, cd, theme, open, uname, systemctl, zramctl, snapper, flatpak, distrobox, security, rebuild, audit');
        break;
      case 'uname':
        if (args[0] === '-a' || args[0] === '-r') {
          this.printLine('Linux 6.12.4-ideal-atomic #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux (Fedora Silverblue/Atomic Base)');
        } else {
          this.printLine('Linux');
        }
        break;
      case 'systemctl':
        this.printLine('UNIT                               LOAD   ACTIVE SUB     DESCRIPTION');
        this.printLine('app.slice                          loaded active active  Application Cgroups v2 Slice');
        this.printLine('background.slice                   loaded active active  Background Tasks Cgroups v2 Slice');
        this.printLine('systemd-oomd.service               loaded active running Userspace Out-Of-Memory Daemon');
        this.printLine('systemd-zram-setup@zram0.service   loaded active exited  Create Swap Device on /dev/zram0');
        this.printLine('firewalld.service                  loaded active running firewalld - dynamic firewall daemon (drop)');
        this.printLine('usbguard.service                   loaded active running USBGuard daemon (badUSB shield)');
        this.printLine('ideal-boot-assessment.service      loaded active exited  Ideal OS Boot Success Assessment');
        this.printLine('snapper-timeline.timer             loaded active waiting Daily/Hourly Btrfs Snapshots');
        break;
      case 'zramctl':
        this.printLine('NAME       ALGORITHM DISKSIZE  DATA  COMPR  TOTAL STREAMS MOUNTPOINT');
        this.printLine('/dev/zram0 zstd         16.0G  124M  32.1M  38.5M       8 [SWAP]');
        this.printLine('Physical RAM: 1.18 GB used / 16.0 GB total (7.4%) | Swappiness: 150');
        break;
      case 'snapper':
        this.printLine('#  | Type   | Pre # | Date                     | User | Cleanup  | Description');
        this.printLine('---+--------+-------+--------------------------+------+----------+------------------------');
        this.printLine('0  | single |       |                          | root |          | current active root (@)');
        this.printLine('10 | single |       | 2026-11-20 20:00:00 +000 | root | timeline | hourly-maintenance');
        this.printLine('11 | pre    |       | 2026-11-20 21:15:10 +000 | root | number   | ostree-layering-start');
        this.printLine('12 | post   | 11    | 2026-11-20 21:18:44 +000 | root | number   | ostree-layering-done');
        this.printLine('13 | single |       | 2026-11-20 23:00:00 +000 | root | timeline | boot-validated-snapshot');
        break;
      case 'flatpak':
        this.printLine('APPLICATION ID               VERSION    BRANCH ARCH   ORIGIN  SANDBOX POLICY');
        this.printLine('org.mozilla.firefox          133.0.1    stable x86_64 flathub filesystems=!host;!home;xdg-download');
        this.printLine('com.visualstudio.code        1.96.2     stable x86_64 flathub filesystems=~/Workspace (isolated)');
        this.printLine('Global Defaults: filesystems=!host;!home (Default-Deny) | sockets=!x11;wayland');
        break;
      case 'distrobox':
        this.printLine('ID           | NAME             | STATUS       | IMAGE');
        this.printLine('e3f94b1a2c30 | dev-workstation  | Up 2 days    | quay.io/toolbx/arch-toolbox:latest');
        this.printLine('a90d812ef4b1 | fedora-toolbox   | Exited (0)   | registry.fedoraproject.org/fedora-toolbox:40');
        break;
      case 'security':
        this.printLine('==================================================');
        this.printLine('         IDEAL OS SECURITY COMPLIANCE REPORT      ');
        this.printLine('==================================================');
        this.printLine('• Mandatory Access Control : SELinux (Mode: ENFORCING, Policy: targeted)');
        this.printLine('• Inbound Network Filter   : Firewalld (Default Zone: DROP, ICMP restricted)');
        this.printLine('• Peripheral Protection    : USBGuard Daemon (Policy: Generated Whitelist)');
        this.printLine('• DNS Encryption           : DNS-over-TLS (DoT active: Quad9 & Cloudflare)');
        this.printLine('• Disk Encryption          : LUKS2 (Argon2id PBKDF + TPM 2.0 PCR 0+2+7)');
        this.printLine('==================================================');
        break;
      case 'rebuild':
        this.printLine('Executing /usr/local/bin/ideal-rebuild...');
        this.printLine('[1/5] Applying Kernel & Sysctl Tunables... OK');
        this.printLine('[2/5] Updating and Synchronizing Immutable Base... OK');
        this.printLine('[3/5] Updating Flatpak Sandboxed Apps... OK');
        this.printLine('[4/5] Verifying Snapper Snapshots & Storage... OK (12 generations clean)');
        this.printLine('[5/5] Re-validating Security & Firewall Policies... ALL ENFORCING');
        this.printLine('=== REBUILD COMPLETE: System is in 100% declared desired state. ===');
        break;
      case 'audit':
        this.printLine('================================================================');
        this.printLine('          IDEAL OS SYSTEM AUDIT & VERIFICATION SUITE            ');
        this.printLine('================================================================');
        this.printLine('[SPEED         ] Boot time baseline: Startup finished in 3.2s   : [PASS] (+10 pts)');
        this.printLine('[STABILITY     ] Core systemd units health check (0 degraded)   : [PASS] (+10 pts)');
        this.printLine('[SECURITY      ] SELinux=Enforcing, FirewallZone=drop           : [PASS] (+10 pts)');
        this.printLine('[COMPATIBILITY ] Dev container engine & KVM support (Podman OK) : [PASS] (+10 pts)');
        this.printLine('[SIMPLICITY    ] Single-command recovery & rebuild CLI          : [PASS] (+10 pts)');
        this.printLine('[PRIVACY       ] DNS-over-TLS & masked telemetry daemons        : [PASS] (+10 pts)');
        this.printLine('[UPDATES       ] Atomic update rollback & Btrfs snapshotting    : [PASS] (+10 pts)');
        this.printLine('[EFFICIENCY    ] zram-generator zstd swap + cgroups v2 active   : [PASS] (+10 pts)');
        this.printLine('================================================================');
        this.printLine('TOTAL SCORE: 80 / 80 (100% Production Ready) -> VERDICT: PASSED');
        break;
      case 'clear':
        this.outputArea.textContent = '';
        break;
      case 'echo':
        this.printLine(args.join(' '));
        break;
      case 'date':
        this.printLine(new Date().toString());
        break;
      case 'ls': {
        const targetPath = args[0] ? this.ctx.vfs.join(this.cwd, args[0]) : this.cwd;
        const list = this.ctx.vfs.list(targetPath);
        if (list.length === 0) {
          this.printLine('(empty directory)');
        } else {
          const names = list.map((n) => (n.type === 'directory' ? `${n.name}/` : n.name));
          this.printLine(names.join('  '));
        }
        break;
      }
      case 'cat': {
        if (!args[0]) {
          this.printLine('usage: cat <file>');
          return;
        }
        const filePath = this.ctx.vfs.join(this.cwd, args[0]);
        try {
          const content = this.ctx.vfs.read(filePath);
          this.printLine(content);
        } catch (e: any) {
          this.printLine(e.message ?? 'Error reading file');
        }
        break;
      }
      case 'cd': {
        const dest = args[0] || '/home/user';
        const target = this.ctx.vfs.join(this.cwd, dest);
        const stat = this.ctx.vfs.stat(target);
        if (stat && stat.type === 'directory') {
          this.cwd = target;
          promptSpan.textContent = `user@browseros:${this.cwd}$ `;
        } else {
          this.printLine(`cd: no such file or directory: ${dest}`);
        }
        break;
      }
      case 'theme': {
        const mode = args[0];
        if (mode === 'dark' || mode === 'light') {
          this.ctx.settings.update({ theme: mode });
          this.printLine(`Theme switched to ${mode}`);
        } else if (mode === 'toggle') {
          const next = this.ctx.settings.get().theme === 'dark' ? 'light' : 'dark';
          this.ctx.settings.update({ theme: next });
          this.printLine(`Theme toggled to ${next}`);
        } else {
          this.printLine('usage: theme [dark|light|toggle]');
        }
        break;
      }
      case 'open': {
        if (!args[0]) {
          this.printLine('usage: open <appId>');
          return;
        }
        const targetApp = args[0].toLowerCase();
        const valid = ['terminal', 'editor', 'explorer', 'media', 'settings'];
        if (!valid.includes(targetApp)) {
          this.printLine(`Invalid appId. Valid options: ${valid.join(', ')}`);
        } else {
          (this.ctx as any).wm.create(targetApp);
          this.printLine(`Launched ${targetApp}`);
        }
        break;
      }
      default:
        this.printLine(`command not found: ${cmd}`);
    }
  }

  private parseTokens(input: string): string[] {
    const regex = /[^\s"']+|"([^"]*)"|'([^']*)'/g;
    const matches: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      matches.push(match[1] || match[2] || match[0]);
    }
    return matches;
  }

  private handleTabComplete(): void {
    const val = this.input.value;
    const tokens = val.split(' ');
    const last = tokens[tokens.length - 1];
    if (!last) return;

    const list = this.ctx.vfs.list(this.cwd);
    const match = list.find((item) => item.name.startsWith(last));
    if (match) {
      tokens[tokens.length - 1] = match.name + (match.type === 'directory' ? '/' : ' ');
      this.input.value = tokens.join(' ');
    }
  }

  private printLine(text: string): void {
    const line = document.createElement('div');
    line.className = 'os-term-line';
    line.textContent = text;
    this.outputArea.appendChild(line);
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    this.container.scrollTop = this.container.scrollHeight;
  }
}

