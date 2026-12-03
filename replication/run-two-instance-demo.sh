#!/usr/bin/env bash
set -euo pipefail

# Reproduces the local two-instance dweb domain demo.
# Requirements: node >= 18, curl, python3

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DWEB_DIR="${DWEB_DIR:-$ROOT/dweb}"
LOG="${LOG:-$ROOT/replication/two-instance-demo-$(date +%Y%m%d-%H%M%S).log}"
TMP_A="$(mktemp -d /tmp/dweb-a-XXXX)"
TMP_B="$(mktemp -d /tmp/dweb-b-XXXX)"
PORT_A="${PORT_A:-49750}"; RELAY_A="${RELAY_A:-49751}"; TCP_A="${TCP_A:-49752}"
PORT_B="${PORT_B:-49760}"; RELAY_B="${RELAY_B:-49761}"; TCP_B="${TCP_B:-49762}"

cleanup() {
  echo "Cleaning up..." | tee -a "$LOG"
  [[ -n "${PID_A:-}" ]] && kill "$PID_A" 2>/dev/null || true
  [[ -n "${PID_B:-}" ]] && kill "$PID_B" 2>/dev/null || true
  rm -rf "$TMP_A" "$TMP_B"
}
trap cleanup EXIT

echo "# dweb two-instance demo" | tee "$LOG"
echo "Date: $(date -Iseconds)" | tee -a "$LOG"
echo "DWEB_DIR: $DWEB_DIR" | tee -a "$LOG"

start_instance() {
  local name="$1" port="$2" relay="$3" tcp="$4" tmp="$5" logf="$6"
  TMPDIR="$tmp" PORT="$port" RELAY_PORT="$relay" TCP_PORT="$tcp" MODE=isolated NAME="$name" \
    nohup node "$DWEB_DIR/dweb.cjs" > "$logf" 2>&1 &
  echo $!
}

echo "## Starting instance A" | tee -a "$LOG"
PID_A=$(start_instance dweb-A "$PORT_A" "$RELAY_A" "$TCP_A" "$TMP_A" /tmp/dweb-a-demo.log)
sleep 2
echo "## Starting instance B" | tee -a "$LOG"
PID_B=$(start_instance dweb-B "$PORT_B" "$RELAY_B" "$TCP_B" "$TMP_B" /tmp/dweb-b-demo.log)
sleep 3

echo "## A status" | tee -a "$LOG"
curl -s "http://127.0.0.1:$PORT_A/dweb-status" | python3 -m json.tool | tee -a "$LOG"

echo "## Register domain on A" | tee -a "$LOG"
curl -s -X POST "http://127.0.0.1:$PORT_A/api/domain/register" \
  -H 'Content-Type: application/json' \
  -d '{"name":"clinic-demo","tier":"free"}' | python3 -m json.tool | tee -a "$LOG"

echo "## Bind domain on A" | tee -a "$LOG"
curl -s -X POST "http://127.0.0.1:$PORT_A/api/domain/bind" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"clinic-demo\",\"port\":$PORT_A,\"path\":\"/ping\"}" | python3 -m json.tool | tee -a "$LOG"

echo "## Resolve on A (local)" | tee -a "$LOG"
curl -s "http://127.0.0.1:$PORT_A/api/domain/resolve/clinic-demo" | python3 -m json.tool | tee -a "$LOG"

echo "## Resolve on B (cross-peer)" | tee -a "$LOG"
curl -s "http://127.0.0.1:$PORT_B/api/domain/resolve/clinic-demo" | python3 -m json.tool | tee -a "$LOG"

echo "## Fetch resolved URL" | tee -a "$LOG"
RESOLVED_URL=$(curl -s "http://127.0.0.1:$PORT_B/api/domain/resolve/clinic-demo" | python3 -c "import sys,json; print(json.load(sys.stdin).get('url',''))")
echo "Resolved URL: $RESOLVED_URL" | tee -a "$LOG"
curl -s "$RESOLVED_URL" | python3 -m json.tool | tee -a "$LOG"

echo "## DONE" | tee -a "$LOG"
echo "Log saved to $LOG"
