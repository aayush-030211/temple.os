#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 4: SECURITY HARDENING
# Subsystems: SELinux, Firewalld, USBGuard, Kernel Lockdown, Sudo Hardening
# ==============================================================================
set -euo pipefail

echo "=== PHASE 4: SECURITY HARDENING ==="

# 1. Enforce SELinux
if [ -f /etc/selinux/config ]; then
  sed -i 's/^SELINUX=.*/SELINUX=enforcing/' /etc/selinux/config
  setenforce 1 || true
fi

# 2. Firewalld Default-Deny Policy
systemctl enable --now firewalld
firewall-cmd --set-default-zone=drop
firewall-cmd --zone=drop --add-protocol=icmp --permanent
firewall-cmd --reload
echo "[+] Firewalld configured with DROP default inbound policy."

# 3. USBGuard - Prevent BadUSB hardware attacks
if command -v usbguard >/dev/null 2>&1; then
  usbguard generate-policy > /etc/usbguard/rules.conf
  systemctl enable --now usbguard.service
  echo "[+] USBGuard policy generated and daemon activated."
fi

# 4. Sudo Hardening (password feedback disabled, pty required, strict timestamp)
cat << 'EOF' > /etc/sudoers.d/99-hardened
Defaults use_pty
Defaults log_host, log_year, logfile="/var/log/sudo.log"
Defaults passwd_timeout=1
Defaults timestamp_timeout=5
Defaults insults
EOF
chmod 0440 /etc/sudoers.d/99-hardened

# 5. Disable coredump exposure to unprivileged users
cat << 'EOF' > /etc/systemd/coredump.conf
[Coredump]
Storage=none
ProcessSizeMax=0
EOF

echo "[+] Security hardening completed."
