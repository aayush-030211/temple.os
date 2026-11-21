#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 2: PERFORMANCE & EFFICIENCY DEPLOYMENT
# Subsystems: zram, systemd-oomd, cgroups v2, I/O scheduling, power profile
# ==============================================================================
set -euo pipefail

echo "=== PHASE 2: TUNING PERFORMANCE & EFFICIENCY ==="

# 1. Install & apply sysctl tunables
cp /etc/sysctl.d/99-ideal-os.conf /etc/sysctl.d/99-ideal-os.conf 2>/dev/null || true
sysctl --system

# 2. Enable zram-generator
systemctl daemon-reload
systemctl restart systemd-zram-setup@zram0.service || true
swapon --show

# 3. Enable systemd-oomd with cgroups v2 memory pressure monitoring
systemctl enable --now systemd-oomd.service

# 4. Set NVMe I/O Scheduler to 'none' (let NVMe hardware controller handle queueing)
echo "none" > /sys/block/nvme0n1/queue/scheduler || true
cat << 'EOF' > /etc/udev/rules.d/60-ioschedulers.rules
ACTION=="add|change", KERNEL=="nvme[0-9]*", ATTR{queue/scheduler}="none"
ACTION=="add|change", KERNEL=="sd[a-z]|mmcblk[0-9]*", ATTR{queue/scheduler}="bfq"
EOF
udevadm control --reload-rules && udevadm trigger

# 5. Enable SSD fstrim weekly timer
systemctl enable --now fstrim.timer

# 6. Configure power-profiles-daemon for dynamic governor switching
systemctl enable --now power-profiles-daemon.service
powerprofilesctl set balanced

# 7. Configure cgroups v2 user slices
mkdir -p /etc/systemd/system/app.slice.d
cat << 'EOF' > /etc/systemd/system/app.slice.d/10-resources.conf
[Slice]
ManagedOOMMemoryPressure=kill
ManagedOOMMemoryPressureLimit=50%
MemoryAccounting=yes
CPUAccounting=yes
IOAccounting=yes
EOF

mkdir -p /etc/systemd/system/background.slice.d
cat << 'EOF' > /etc/systemd/system/background.slice.d/10-resources.conf
[Slice]
CPUWeight=20
IOWeight=20
ManagedOOMMemoryPressure=kill
ManagedOOMMemoryPressureLimit=30%
EOF

systemctl daemon-reload
echo "[+] Performance and resource governor configuration complete."
