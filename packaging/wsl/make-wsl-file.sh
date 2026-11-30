#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════════
#  make-wsl-file.sh — Convert a dweb rootfs tarball into a modern .wsl file.
#
#  Targets WSL 2.4.4+ and follows Microsoft's custom distro guidance:
#    https://learn.microsoft.com/windows/wsl/build-custom-distro
#
#  Usage:
#    ./make-wsl-file.sh <rootfs.tar.gz> <output.wsl> [icon.ico]
#
#  If no icon is supplied, a minimal valid 32x32 ICO is generated.
#  Run as root (or with `fakeroot`) so added files are owned by root:root.
# ═══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

if [ "$(id -u)" -ne 0 ] && command -v fakeroot >/dev/null 2>&1; then
  exec fakeroot bash "$0" "$@"
fi

IN="${1:?usage: make-wsl-file.sh <rootfs.tar.gz> <output.wsl> [icon.ico]}"
OUT="${2:?usage: make-wsl-file.sh <rootfs.tar.gz> <output.wsl> [icon.ico]}"
ICON="${3:-}"

# Resolve paths before the subshell changes directory into the rootfs.
case "$OUT" in
  /*) ;;
  *)
    OUT_DIR="$(dirname "$OUT")"
    mkdir -p "$OUT_DIR"
    OUT="$(cd "$OUT_DIR" && pwd)/$(basename "$OUT")"
    ;;
esac
if [ -n "$ICON" ]; then
  case "$ICON" in
    /*) ;;
    *) ICON="$(cd "$(dirname "$ICON")" && pwd)/$(basename "$ICON")" ;;
  esac
fi

TMP="$(mktemp -d)"
ROOTFS="$TMP/rootfs"
mkdir -p "$ROOTFS"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

echo "[1/6] Extracting rootfs..."
tar xzf "$IN" -C "$ROOTFS"

echo "[2/6] Adding WSL distribution configuration..."
mkdir -p "$ROOTFS/etc" "$ROOTFS/usr/lib/wsl"

cat > "$ROOTFS/etc/wsl-distribution.conf" <<'EOF'
[oobe]
command = /etc/oobe.sh
defaultUid = 1000
defaultName = dweb

[shortcut]
enabled = true
icon = /usr/lib/wsl/dweb-icon.ico

[windowsterminal]
enabled = true
ProfileTemplate = /usr/lib/wsl/terminal-profile.json
EOF

cat > "$ROOTFS/etc/oobe.sh" <<'EOF'
#!/bin/sh
set -eu
# dweb already ships a uid=1000 user; nothing to create.
if getent passwd 1000 >/dev/null 2>&1; then
  exit 0
fi
# Fallback for a rootfs built without the dweb user.
adduser --uid 1000 --gecos '' dweb 2>/dev/null || true
EOF

cat > "$ROOTFS/usr/lib/wsl/terminal-profile.json" <<'EOF'
{
  "profiles": [
    {
      "colorScheme": "dweb",
      "fontWeight": "normal",
      "antialiasingMode": "aliased"
    }
  ],
  "schemes": [
    {
      "name": "dweb",
      "background": "#0F0F23",
      "foreground": "#E6E6FA",
      "black": "#0F0F23",
      "red": "#FF5555",
      "green": "#50FA7B",
      "yellow": "#F1FA8C",
      "blue": "#6272A4",
      "magenta": "#BD93F9",
      "cyan": "#8BE9FD",
      "white": "#F8F8F2"
    }
  ]
}
EOF

if [ -n "$ICON" ] && [ -f "$ICON" ]; then
  cp "$ICON" "$ROOTFS/usr/lib/wsl/dweb-icon.ico"
else
  echo "  (generating default 32x32 ICO)"
  python3 - "$ROOTFS/usr/lib/wsl/dweb-icon.ico" <<'PY'
import struct, sys, zlib

def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + \
        struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

w = h = 32
raw = bytearray()
for y in range(h):
    raw.append(0)
    for x in range(w):
        raw += bytes((140, 92, 240, 255)) if abs(x - y) < 4 else bytes((15, 15, 35, 255))
png = b'\x89PNG\r\n\x1a\n'
png += chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
png += chunk(b'IDAT', zlib.compress(bytes(raw), 9))
png += chunk(b'IEND', b'')
ico = struct.pack('<HHH', 0, 1, 1)
ico += struct.pack('<BBBBHHII', w, h, 0, 0, 1, 32, len(png), 22)
ico += png
open(sys.argv[1], 'wb').write(ico)
PY
fi

echo "[3/6] Applying WSL rootfs hygiene..."
# WSL: no resolv.conf, no password hashes, root uid 0, no kernel/initramfs.
rm -f "$ROOTFS/etc/resolv.conf"
if [ -f "$ROOTFS/etc/shadow" ]; then
  sed -i -E 's/^([^:]+):[^:]*:/\1:!:/' "$ROOTFS/etc/shadow"
fi
rm -f "$ROOTFS/vmlinuz" "$ROOTFS/initramfs" "$ROOTFS/initrd.img" 2>/dev/null || true
for f in etc/wsl.conf etc/wsl-distribution.conf; do
  [ -f "$ROOTFS/$f" ] && chown root:root "$ROOTFS/$f" && chmod 0644 "$ROOTFS/$f"
done
chown root:root "$ROOTFS/etc/oobe.sh" && chmod 0755 "$ROOTFS/etc/oobe.sh"
chown -R root:root "$ROOTFS/usr/lib/wsl"
chmod 0644 "$ROOTFS/usr/lib/wsl/dweb-icon.ico" "$ROOTFS/usr/lib/wsl/terminal-profile.json"

echo "[4/6] Creating $OUT..."
(
  cd "$ROOTFS"
  tar --numeric-owner --absolute-names -c * | gzip --best > "$OUT"
)

echo "[5/6] Verifying..."
LISTING="$TMP/listing.txt"
set +o pipefail
tar tzf "$OUT" > "$LISTING"
set -o pipefail
status=0
for f in etc/passwd etc/shadow etc/wsl.conf etc/wsl-distribution.conf etc/oobe.sh \
         usr/lib/wsl/dweb-icon.ico usr/lib/wsl/terminal-profile.json opt/dweb/dweb.cjs; do
  if grep -qx "$f" "$LISTING"; then
    echo "  ok   $f"
  else
    echo "  MISS $f"; status=1
  fi
done
for f in etc/resolv.conf vmlinuz initramfs initrd.img; do
  if grep -qx "$f" "$LISTING"; then
    echo "  WARN $f is present"; status=1
  fi
done
grep -E '^root:x:0:' "$ROOTFS/etc/passwd" >/dev/null && echo "  ok   root uid 0" || { echo "  MISS root uid 0"; status=1; }
! grep -E '^[^:]+:[^!*]:' "$ROOTFS/etc/shadow" >/dev/null && echo "  ok   no password hashes" || { echo "  WARN password hash present"; status=1; }
gzip -t "$OUT" && echo "  ok   gzip integrity" || { echo "  MISS gzip integrity"; status=1; }
[ "$status" -eq 0 ] || exit "$status"

echo "[6/6] Done: $OUT ($(du -h "$OUT" | cut -f1))"
cat <<'EOF'

Install on Windows 11 / Windows 10 22H2 with WSL >= 2.4.4:

  wsl --update
  wsl --install --from-file .\dweb.wsl
  wsl -d dweb
  # open http://localhost:49737
EOF
