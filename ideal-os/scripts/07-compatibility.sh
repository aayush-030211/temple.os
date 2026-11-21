#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 7: COMPATIBILITY LAYERS (DEV CONTAINERS, WINE/PROTON, QEMU/KVM)
# Subsystems: Distrobox (Arch/Ubuntu/Fedora dev environments), Bottles/Wine, Libvirt
# ==============================================================================
set -euo pipefail

echo "=== PHASE 7: COMPATIBILITY LAYERS ==="

# 1. Distrobox Integration (Mutable containers on immutable host)
cat << 'EOF' > /etc/distrobox/distrobox.ini
[dev-workstation]
image=quay.io/toolbx/arch-toolbox:latest
pull=true
root=false
init=false
replace=false
volume="/home/$USER:/home/$USER:rslave"
additional_packages="git zsh neovim ripgrep fzf tmux gcc make python nodejs npm docker-cli rustup"
init_hooks="rustup default stable || true"

[fedora-toolbox]
image=registry.fedoraproject.org/fedora-toolbox:40
pull=true
root=false
EOF

# 2. Virtualization / KVM Setup for Hard Legacy (Windows 11 / Legacy Linux)
systemctl enable --now libvirtd.service || true

# 3. Hardware Acceleration & Codecs
# Verify Intel/AMD VA-API drivers
if lspci | grep -qi "Intel"; then
  echo "[+] Configuring Intel GPU VA-API (intel-media-driver)..."
  echo "LIBVA_DRIVER_NAME=iHD" >> /etc/environment
elif lspci | grep -qi "AMD"; then
  echo "[+] Configuring AMD GPU VA-API (radeonsi)..."
  echo "LIBVA_DRIVER_NAME=radeonsi" >> /etc/environment
fi

# 4. Bottles / Wine Proton Compatibility directory
mkdir -p /var/data/wine-prefixes

echo "[+] Compatibility subsystems configured."
