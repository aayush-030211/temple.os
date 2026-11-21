#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 5: PRIVACY & TELEMETRY ERADICATION
# Subsystems: DNS-over-TLS (systemd-resolved), Diagnostic Telemetry Disabling
# ==============================================================================
set -euo pipefail

echo "=== PHASE 5: PRIVACY & TELEMETRY PURGE ==="

# 1. Mask any telemetry / diagnostics services
SERVICES_TO_MASK=(
  "ubuntu-report.service"
  "popularity-contest.service"
  "whoopsie.service"
  "apport.service"
  "geoclue.service"
  "abrt-journal-core.service"
  "abrt-oops.service"
  "abrt-xorg.service"
  "abrt-vmcore.service"
)

for s in "${SERVICES_TO_MASK[@]}"; do
  systemctl mask "$s" 2>/dev/null || true
done

# 2. Configure systemd-resolved for DNS-over-TLS (DoT) with DNSSEC
cat << 'EOF' > /etc/systemd/resolved.conf.d/privacy.conf
[Resolve]
DNS=1.1.1.1#cloudflare-dns.com 1.0.0.1#cloudflare-dns.com 9.9.9.9#dns.quad9.net
FallbackDNS=8.8.8.8 8.8.4.4
DNSOverTLS=yes
DNSSEC=allow-downgrade
MulticastDNS=no
LLMNR=no
Cache=yes
EOF

systemctl restart systemd-resolved
echo "[+] DNS-over-TLS enabled with Quad9 / Cloudflare."

# 3. Disable browser / package manager phone-home metrics
mkdir -p /etc/environment.d
echo "DOTNET_CLI_TELEMETRY_OPTOUT=1" >> /etc/environment
echo "POETRY_VIRTUALENVS_IN_PROJECT=true" >> /etc/environment
echo "HOMEBREW_NO_ANALYTICS=1" >> /etc/environment

echo "[+] Telemetry eradicated and privacy protections active."
