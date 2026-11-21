import { IEventBus, IVirtualFS, VFSNode, VFSNodeType } from '../types/os.types';

export class VirtualFS implements IVirtualFS {
  private root: VFSNode;

  constructor(private readonly events: IEventBus) {
    this.root = {
      name: '',
      path: '/',
      type: 'directory',
      children: new Map(),
      updatedAt: Date.now(),
      size: 0,
    };
    this.seedDefaultFiles();
  }

  public normalize(pathStr: string): string {
    const segments = pathStr.split('/').filter(Boolean);
    const resolved: string[] = [];
    for (const segment of segments) {
      if (segment === '.') continue;
      if (segment === '..') {
        resolved.pop();
      } else {
        resolved.push(segment);
      }
    }
    return '/' + resolved.join('/');
  }

  public join(...parts: string[]): string {
    return this.normalize(parts.join('/'));
  }

  public resolve(pathStr: string): VFSNode | null {
    const norm = this.normalize(pathStr);
    if (norm === '/') return this.root;
    const parts = norm.split('/').filter(Boolean);
    let curr = this.root;

    for (const part of parts) {
      if (curr.type !== 'directory' || !curr.children) return null;
      const next = curr.children.get(part);
      if (!next) return null;
      curr = next;
    }
    return curr;
  }

  public list(pathStr: string): VFSNode[] {
    const node = this.resolve(pathStr);
    if (!node || node.type !== 'directory' || !node.children) return [];
    return Array.from(node.children.values());
  }

  public read(pathStr: string): string {
    const node = this.resolve(pathStr);
    if (!node) throw new Error(`[VirtualFS] File not found: ${pathStr}`);
    if (node.type !== 'file') throw new Error(`[VirtualFS] Path is a directory: ${pathStr}`);
    return node.content ?? '';
  }

  public write(pathStr: string, content: string): void {
    const norm = this.normalize(pathStr);
    const parts = norm.split('/').filter(Boolean);
    if (parts.length === 0) throw new Error('[VirtualFS] Cannot write to root');

    const fileName = parts.pop()!;
    const parentPath = '/' + parts.join('/');
    this.mkdir(parentPath);

    const parentNode = this.resolve(parentPath);
    if (!parentNode || parentNode.type !== 'directory' || !parentNode.children) {
      throw new Error(`[VirtualFS] Parent directory could not be resolved: ${parentPath}`);
    }

    const existing = parentNode.children.get(fileName);
    const now = Date.now();
    const size = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(content).length : content.length;
    const node: VFSNode = {
      name: fileName,
      path: norm,
      type: 'file',
      content,
      updatedAt: now,
      size,
    };

    parentNode.children.set(fileName, node);
    this.events.emit('vfs:changed', { path: norm, change: existing ? 'update' : 'create' });
  }

  public delete(pathStr: string): boolean {
    const norm = this.normalize(pathStr);
    if (norm === '/') return false;
    const parts = norm.split('/').filter(Boolean);
    const target = parts.pop()!;
    const parentPath = '/' + parts.join('/');
    const parentNode = this.resolve(parentPath);

    if (!parentNode || !parentNode.children || !parentNode.children.has(target)) {
      return false;
    }

    parentNode.children.delete(target);
    this.events.emit('vfs:changed', { path: norm, change: 'delete' });
    return true;
  }

  public mkdir(pathStr: string): boolean {
    const norm = this.normalize(pathStr);
    if (norm === '/') return true;
    const parts = norm.split('/').filter(Boolean);
    let curr = this.root;
    let accumulated = '';

    for (const part of parts) {
      accumulated += '/' + part;
      if (!curr.children) curr.children = new Map();
      let next = curr.children.get(part);
      if (!next) {
        next = {
          name: part,
          path: accumulated,
          type: 'directory',
          children: new Map(),
          updatedAt: Date.now(),
          size: 0,
        };
        curr.children.set(part, next);
        this.events.emit('vfs:changed', { path: accumulated, change: 'create' });
      } else if (next.type !== 'directory') {
        return false;
      }
      curr = next;
    }
    return true;
  }

  public stat(pathStr: string): { type: VFSNodeType; size: number; updatedAt: number } | null {
    const node = this.resolve(pathStr);
    if (!node) return null;
    return {
      type: node.type,
      size: node.size,
      updatedAt: node.updatedAt,
    };
  }

  private seedDefaultFiles(): void {
    this.mkdir('/home/user/desktop');
    this.mkdir('/home/user/documents');
    this.mkdir('/home/user/downloads');
    this.mkdir('/etc/sysctl.d');
    this.mkdir('/etc/systemd');
    this.mkdir('/etc/distrobox');
    this.mkdir('/var/lib/flatpak/overrides');

    this.write(
      '/home/user/desktop/welcome.txt',
      'Welcome to Synthwave BrowserOS.\nA modular, desktop operating environment crafted in TypeScript on top of a 3D Three.js universe.'
    );
    this.write(
      '/home/user/desktop/ideal-os-blueprint.md',
      '# Ideal OS Blueprint\n- Immutable Base (Btrfs on LUKS2+TPM2)\n- 16GB ZRAM Swap (zstd, 0 thrashing)\n- SELinux Enforcing & Firewalld Drop Zone\n- Strict Flatpak & Distrobox Dev Containers'
    );
    this.write(
      '/etc/sysctl.d/99-ideal-os.conf',
      'vm.swappiness=150\nvm.vfs_cache_pressure=50\nnet.ipv4.tcp_congestion_control=bbr\nkernel.dmesg_restrict=1\nkernel.yama.ptrace_scope=2'
    );
    this.write(
      '/etc/systemd/zram-generator.conf',
      '[zram0]\nzram-size=ram*1.0\ncompression-algorithm=zstd\nswap-priority=100'
    );
    this.write(
      '/var/lib/flatpak/overrides/global',
      '[Context]\nfilesystems=!host;!home;xdg-documents:ro;xdg-download\nsockets=!x11;wayland'
    );
    this.write(
      '/home/user/documents/architecture.md',
      '# Architecture Overview\n\n- Modular Window Manager\n- Virtual File System\n- Audio Visualizer\n- Style Isolated Apps'
    );
    this.write(
      '/home/user/documents/script.js',
      'console.log("Kernel loaded successfully.");'
    );
    this.write(
      '/home/user/downloads/sample.mp3',
      'MOCK_MP3_PAYLOAD_AUDIO_STREAM_PLACEHOLDER'
    );
  }
}

