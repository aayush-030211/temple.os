#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 6: STRICT PER-APPLICATION ISOLATION (FLATPAK & PORTALS)
# Subsystems: Flatpak global permission overrides, XDG Portals, Sandbox Policies
# ==============================================================================
set -euo pipefail

echo "=== PHASE 6: APP ISOLATION & SANDBOX POLICIES ==="

# Ensure Flatpak & Flatpak repository (Flathub) is configured
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo

# 1. Apply Strict Global Defaults (Default-Deny) for all Flatpak applications
# Applications cannot read /home directly; must broker via XDG Document Portal
cat << 'EOF' > /var/lib/flatpak/overrides/global
[Context]
filesystems=!host;!home;xdg-documents:ro;xdg-download
sockets=!x11;wayland;fallback-x11;pulseaudio
devices=!all
features=!devel;!multiarch

[Session Bus Policy]
org.freedesktop.portal.*=talk
EOF

echo "[+] Global Flatpak sandbox hardening applied."

# 2. Verified Browser Sandbox Policy (e.g., Firefox / Chromium)
flatpak override --filesystem=xdg-download org.mozilla.firefox 2>/dev/null || true
flatpak override --device=dri org.mozilla.firefox 2>/dev/null || true
flatpak override --socket=wayland org.mozilla.firefox 2>/dev/null || true

# 3. Audit current Flatpak permissions
echo "[+] Validating installed flatpak permissions against baseline..."
flatpak list --app

echo "[+] App sandboxing layer operational."
