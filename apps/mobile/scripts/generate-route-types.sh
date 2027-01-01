#!/usr/bin/env bash
# Expo Router writes its typed-route declarations (.expo/types/router.d.ts) and expo-env.d.ts only when the
# dev server starts. CI needs them for `tsc`, so start the server briefly, wait for the files, then stop it.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${EXPO_TYPEGEN_PORT:-8099}"
LOG="$(mktemp -t expo-typegen.XXXXXX)"
export EXPO_NO_TELEMETRY=1

# Own process group, so stopping it also stops Metro (not just the npx wrapper).
set -m
CI=1 npx expo start --port "$PORT" > "$LOG" 2>&1 &
PID=$!
set +m
cleanup() {
  kill -- "-$PID" 2>/dev/null || kill "$PID" 2>/dev/null || true
  rm -f "$LOG"
}
trap cleanup EXIT

for _ in $(seq 1 90); do
  if [ -f .expo/types/router.d.ts ] && [ -f expo-env.d.ts ] && grep -q "tournaments" .expo/types/router.d.ts; then
    echo "Route types generated."
    exit 0
  fi
  sleep 1
done

echo "Timed out waiting for Expo route types. Log:" >&2
cat "$LOG" >&2
exit 1
