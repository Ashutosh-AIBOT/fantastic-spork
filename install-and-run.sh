#!/usr/bin/env bash
# Cosmic on Linux, one command.
#   ./install-and-run.sh            run the packaged app (builds nothing): dist/Cosmic-1.0.0.AppImage
#   ./install-and-run.sh source     install the code (npm ci) and run it in dev mode
#   ./install-and-run.sh deb        install the .deb package (needs sudo) and start it
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODE="${1:-package}"
need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2"; exit 1; }; }
case "$MODE" in
  package)
    APP="dist/Cosmic-1.0.0.AppImage"; [ -f "$APP" ] || { echo "No $APP. Build it first: npm ci && npm run package:linux"; exit 1; }
    chmod +x "$APP"; exec "$APP" --no-sandbox --disable-dev-shm-usage ;;
  deb)
    DEB="$(ls dist/*.deb 2>/dev/null | head -n 1)"; [ -n "$DEB" ] || { echo "No .deb in dist/. Build it first: npm ci && npm run package:linux"; exit 1; }
    sudo apt install -y "./$DEB"; exec cosmic --no-sandbox ;;
  source)
    need node "Install Node.js 22 or newer: https://nodejs.org"; need npm "Install Node.js 22 or newer."
    [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || { echo "Node.js 22 or newer is required (you have $(node -v))."; exit 1; }
    npm ci; exec npm run dev -- --noSandbox ;;
  *) echo "Usage: $0 [package|deb|source]"; exit 1 ;;
esac
