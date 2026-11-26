# Data vault (main/data-vault)

**Purpose:** Back up the card's logs, scan reports and card data to storage the person owns (a private GitHub repo on the `yamiclaws` data account, a private Hugging Face dataset, or a folder/disk), so nothing is lost when this laptop is. Our own code; the design borrows ideas only (content-addressed chunks like restic/kopia), no third-party code.

**Interface (`index.ts`):** `new DataVault(keys, backends).backup(items, label)` → snapshot; `snapshotsOn(backend)`, `restore(id, emptyDir)`, `verify(id)`. Backends: `LocalBackend(dir)`, `GitHubBackend('owner/repo', token, fetch)`, `HuggingFaceBackend('owner/repo', token, fetch)`. `VaultKeyStore(dir, osVault)` holds the master key.

**Rules:**
- Everything is encrypted on this laptop before it leaves (AES-256-GCM, a fresh nonce per object) and named by a keyed hash: a storage place sees no file names, contents or equality with known files. Restore verifies every object.
- Never stored, encrypted or not: `.env*`, SSH/GPG/PEM keys, credential files, browser session data, anything under `.ssh`/`.gnupg`/`.config/gh`. Live credentials in text are replaced by `[REDACTED]` before encryption.
- Tokens are never written by this module: GitHub tokens come from the `gh` keyring at call time; the Hugging Face token lives in OS secure storage.
- The master key exists only encrypted by OS secure storage; the recovery code is shown once at creation. Without it a lost laptop means lost backups.
- Restore writes only into an empty folder and refuses paths that climb out of it.

**Test:** `npx vitest run tests/unit/data-vault`
