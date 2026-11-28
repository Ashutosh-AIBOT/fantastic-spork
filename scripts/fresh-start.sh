#!/usr/bin/env bash
# Cosmic fresh start: deletes the app's data so it starts like a new install — but NEVER your keys.
#   bash scripts/fresh-start.sh            -> dry run: lists what would be deleted, deletes nothing
#   bash scripts/fresh-start.sh --really   -> deletes
#
# Always kept (your keys and their settings; encrypted ones are locked by your system keyring, not touched here):
#   card-keys.json            keys from "Keys & access" and the NVIDIA key pool
#   ai-pool.json              key pool settings (Cloud / Hybrid / Local mode)
#   dashboard/ai-settings.json  the NVIDIA key saved in Settings
#   data-vault/               the vault key (opens your encrypted backups)
#   archive.json              which GitHub account / repo the encrypted archive uses
#   website-scrapers.db       only the list of websites you turned on (scraped data inside is removed)
# Deleted: cards, profiles, workspaces, people, logins, scraped data, knowledge, logs, schedules, caches,
#   morning reports (~/.cosmic) and scanner state (~/.cosmic-security/state).
# Not touched: ~/.cosmic-security/trash, ~/.hermes, ~/.openclaw, ~/.paperclip, the project's code.
set -euo pipefail
APP="$HOME/.config/cosmic-dashboard"
REALLY=${1:-}

if pgrep -f "Cosmic-Browser/node_modules/electron/dist/electron" >/dev/null; then
  echo "Close the Cosmic app first (it would write the data back): pkill -f \"Cosmic-Browser/node_modules/electron\""; exit 1
fi
[ -d "$APP" ] || { echo "No app data at $APP — already fresh."; exit 0; }

KEEP=("card-keys.json" "ai-pool.json" "data-vault" "archive.json" "website-scrapers.db" "website-scrapers.db-wal" "website-scrapers.db-shm" "dashboard")

targets=()
while IFS= read -r -d '' p; do
  name=$(basename "$p"); keep=0
  for k in "${KEEP[@]}"; do [ "$name" = "$k" ] && keep=1; done
  [ $keep = 0 ] && targets+=("$p")
done < <(find "$APP" -mindepth 1 -maxdepth 1 -print0)
# dashboard/: everything except the saved AI key settings.
while IFS= read -r -d '' p; do targets+=("$p"); done < <(find "$APP/dashboard" -mindepth 1 -maxdepth 1 ! -name ai-settings.json -print0 2>/dev/null)
for p in "$HOME/.cosmic" "$HOME/.cosmic-security/state"; do [ -e "$p" ] && targets+=("$p"); done

echo "Will delete ${#targets[@]} item(s):"
for t in "${targets[@]}"; do printf '  %8s  %s\n' "$(du -sh "$t" 2>/dev/null | cut -f1)" "${t/#$HOME/~}"; done | sort -k2 | head -80
echo
echo "Keys kept:"
for k in card-keys.json ai-pool.json dashboard/ai-settings.json data-vault archive.json; do
  [ -e "$APP/$k" ] && echo "  ✓ $k" || echo "  - $k (none saved yet)"
done

if [ "$REALLY" != "--really" ]; then echo; echo "Dry run only. To delete: bash $0 --really"; exit 0; fi

for t in "${targets[@]}"; do rm -rf -- "$t"; done
# Scraped data out of website-scrapers.db; the list of turned-on websites (scope.json) stays.
if [ -f "$APP/website-scrapers.db" ]; then
python3 - "$APP/website-scrapers.db" <<'PY'
import json, sqlite3, sys
db = sqlite3.connect(sys.argv[1])
db.execute("DELETE FROM kv WHERE key != 'scope.json'"); db.commit()
row = db.execute("SELECT value FROM kv WHERE key = 'scope.json'").fetchone()
print("websites still turned on:", len(json.loads(row[0]).get("overrides", {})) if row else 0)
db.execute("PRAGMA wal_checkpoint(TRUNCATE)"); db.execute("VACUUM"); db.close()
PY
fi
echo "Done. Start the app: it begins fresh, your keys are still there (sign in to websites again where you need it)."
