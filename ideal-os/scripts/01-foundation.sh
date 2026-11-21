#!/usr/bin/env bash
# ==============================================================================
# IDEAL OS - PHASE 1: FOUNDATION & STORAGE DEPLOYMENT
# Target: x86-64 Laptop (UEFI, NVMe, TPM 2.0, 16GB RAM)
# Subsystems: GPT, Unified Kernel Images / systemd-boot, LUKS2 + TPM2, Btrfs
# ==============================================================================
set -euo pipefail

# --- User Configuration Variables ---
TARGET_DISK="/dev/nvme0n1"
HOSTNAME="ideal-workstation"
USERNAME="engineer"
ENCRYPTED_VOLUME_NAME="cryptroot"
BTRFS_LABEL="IDEAL_ROOT"

echo "=== IDEAL OS FOUNDATION DEPLOYMENT ==="
echo "Target disk: ${TARGET_DISK}"
echo "Hostname:    ${HOSTNAME}"
echo "User:        ${USERNAME}"

# Verification & Pre-flight Checks
if [ "$(id -u)" -ne 0 ]; then
  echo "[-] ERROR: This script must be run as root." >&2
  exit 1
fi

if [ ! -d /sys/firmware/efi ]; then
  echo "[-] ERROR: System is not booted in UEFI mode." >&2
  exit 1
fi

if ! dmesg | grep -qi "TPM"; then
  echo "[!] WARNING: TPM device not detected in dmesg. TPM2 auto-unlock may fail." >&2
fi

# Confirmation Prompt
read -rp "Are you sure you want to completely erase ${TARGET_DISK} and install Ideal OS? (type 'YES'): " CONFIRM
if [ "${CONFIRM}" != "YES" ]; then
  echo "[-] Aborted by user."
  exit 1
fi

echo "[+] 1. Partitioning disk with GPT layout..."
# Layout:
# 1: 1024MB ESP (FAT32) -> /boot/efi
# 2: Remainder -> LUKS2 encrypted Btrfs container
wipefs -af "${TARGET_DISK}"
sgdisk --zap-all "${TARGET_DISK}"
sgdisk -n 1:0:+1024M -t 1:ef00 -c 1:"EFI-SP" "${TARGET_DISK}"
sgdisk -n 2:0:0      -t 2:8309 -c 2:"LUKS-SYSTEM" "${TARGET_DISK}"
partprobe "${TARGET_DISK}"

EFI_PART="${TARGET_DISK}p1"
LUKS_PART="${TARGET_DISK}p2"
if [ ! -e "${EFI_PART}" ]; then
  EFI_PART="${TARGET_DISK}1"
  LUKS_PART="${TARGET_DISK}2"
fi

echo "[+] Formatting EFI System Partition (FAT32)..."
mkfs.vfat -F32 -n "EFI" "${EFI_PART}"

echo "[+] 2. Formatting LUKS2 encrypted partition with Argon2id..."
cryptsetup luksFormat \
  --type luks2 \
  --cipher aes-xts-plain64 \
  --key-size 512 \
  --hash sha512 \
  --pbkdf argon2id \
  --iter-time 3000 \
  --label "CRYPTROOT" \
  "${LUKS_PART}"

echo "[+] Opening LUKS container for filesystem creation..."
cryptsetup open "${LUKS_PART}" "${ENCRYPTED_VOLUME_NAME}"

MAPPER_DEV="/dev/mapper/${ENCRYPTED_VOLUME_NAME}"

echo "[+] 3. Creating Btrfs filesystem with zstd compression..."
mkfs.btrfs -L "${BTRFS_LABEL}" -f "${MAPPER_DEV}"

# Mount root temporarily to create clean subvolumes
TEMP_MNT="/mnt/btrfs-temp"
mkdir -p "${TEMP_MNT}"
mount -o noatime,compress=zstd:2 "${MAPPER_DEV}" "${TEMP_MNT}"

echo "[+] Generating optimized Btrfs subvolumes layout..."
# Subvolume topology:
# @           -> /
# @home       -> /home
# @var_log    -> /var/log (excluded from system rollbacks)
# @containers -> /var/lib/containers (Podman/Distrobox isolation)
# @flatpak    -> /var/lib/flatpak (Apps persistent layer)
# @snapshots  -> /.snapshots (Snapper / Rollback target)
btrfs subvolume create "${TEMP_MNT}/@"
btrfs subvolume create "${TEMP_MNT}/@home"
btrfs subvolume create "${TEMP_MNT}/@var_log"
btrfs subvolume create "${TEMP_MNT}/@containers"
btrfs subvolume create "${TEMP_MNT}/@flatpak"
btrfs subvolume create "${TEMP_MNT}/@snapshots"
umount "${TEMP_MNT}"
rmdir "${TEMP_MNT}"

echo "[+] 4. Mounting target filesystem hierarchy with optimized mount flags..."
TARGET_MNT="/mnt/target"
mkdir -p "${TARGET_MNT}"

BTRFS_OPTS="noatime,compress=zstd:2,space_cache=v2,discard=async"
mount -o "${BTRFS_OPTS},subvol=@" "${MAPPER_DEV}" "${TARGET_MNT}"

mkdir -p "${TARGET_MNT}/home"
mount -o "${BTRFS_OPTS},subvol=@home" "${MAPPER_DEV}" "${TARGET_MNT}/home"

mkdir -p "${TARGET_MNT}/var/log"
mount -o "${BTRFS_OPTS},subvol=@var_log" "${MAPPER_DEV}" "${TARGET_MNT}/var/log"

mkdir -p "${TARGET_MNT}/var/lib/containers"
mount -o "${BTRFS_OPTS},subvol=@containers" "${MAPPER_DEV}" "${TARGET_MNT}/var/lib/containers"

mkdir -p "${TARGET_MNT}/var/lib/flatpak"
mount -o "${BTRFS_OPTS},subvol=@flatpak" "${MAPPER_DEV}" "${TARGET_MNT}/var/lib/flatpak"

mkdir -p "${TARGET_MNT}/.snapshots"
mount -o "${BTRFS_OPTS},subvol=@snapshots" "${MAPPER_DEV}" "${TARGET_MNT}/.snapshots"

mkdir -p "${TARGET_MNT}/boot/efi"
mount "${EFI_PART}" "${TARGET_MNT}/boot/efi"

echo "[+] 5. Enrolling TPM 2.0 Auto-Unlock (PCRs 0+2+7 for firmware & Secure Boot integrity)..."
systemd-cryptenroll --tpm2-device=auto --tpm2-pcrs=0+2+7 "${LUKS_PART}"

echo "[+] Foundation phase complete. Ready for immutable base deployment."
