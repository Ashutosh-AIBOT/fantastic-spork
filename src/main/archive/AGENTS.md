# Archive (main/archive)

**Purpose:** plan v4 §U. Moves old collected data into an encrypted archive in a **private** GitHub repo on the data account (default `yamiclaws/cosmic-archive-1`), and brings it back when needed.

**Interface (`index.ts`):**
- `registerArchiveIpc(userData)` wires `archive:*` (view, settings, build, upload, remove-local, restore).
- `ArchiveService` (tests inject the db, keys, backend and staging folder).
- `sealPack` / `openPack`.

**Rules:**
- **Encryption:** every pack is sealed on top of the vault key (`pack.ts`):
  - its own random 256-bit data key, wrapped by the vault master key (AES-256-GCM);
  - an HMAC-SHA256 key commitment;
  - padding to 1 / 4 / 16 / 48 MB buckets;
  - an authenticated header, so a pack renamed to another id doesn't open.
- **Names:** remote names are keyed hashes. The manifest is a sealed object.
- **Upload:** refused unless GitHub says the repo is private, or the person switched on "allow a public repo" in Settings → Archive (off by default). Pack headers hold only a keyed hash of the pack id, never a site name or month. After upload, the pack is downloaded again, checked byte for byte and opened with our key; only then is it `verified` and the staged file deleted.
- **Local removal:** only on the person's click, and only for a verified pack. Text, versions and observations go; title, address, dates, importance and story stay, so search still finds the item as archived.
- **Restore:** puts everything back with the original times.
- **Never:** secret-class data, plain text in staging, or token values. The token comes from `gh auth token --user <account>` with `GITHUB_TOKEN`/`GH_TOKEN` stripped.

**Test:** `npx vitest run tests/unit/archive.test.ts`
