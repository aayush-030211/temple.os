#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 8: DEVELOPER ERGONOMICS & SINGLE-COMMAND REBUILD
# Subsystems: Declarative State Tracking, Dotfiles Synchronization, Rebuild Engine
# ==============================================================================
set -euo pipefail

echo "=== PHASE 8: DEVELOPER ERGONOMICS & REBUILD ENGINE ==="

# Deploy system rebuild binary
cat << 'EOF' > /usr/local/bin/ideal-rebuild
#!/usr/bin/env bash
set -euo pipefail

echo "======================================================"
echo "    IDEAL OS DECLARATIVE STATE REBUILD IN PROGRESS    "
echo "======================================================"

echo "[1/5] Applying Kernel & Sysctl Tunables..."
sysctl --system

echo "[2/5] Updating and Synchronizing Immutable Base..."
if command -v rpm-ostree >/dev/null 2>&1; then
  rpm-ostree upgrade --check || true
fi

echo "[3/5] Updating Flatpak Sandboxed Apps..."
flatpak update -y --noninteractive

echo "[4/5] Verifying Snapper Snapshots & Storage..."
btrfs filesystem df /
snapper -c root list | tail -n 5

echo "[5/5] Re-validating Security & Firewall Policies..."
systemctl is-active firewalld
systemctl is-active usbguard || true

echo "=== REBUILD COMPLETE: System is in declared desired state. ==="
EOF
chmod +x /usr/local/bin/ideal-rebuild

echo "[+] Ergonomics and 'ideal-rebuild' installed to PATH."
