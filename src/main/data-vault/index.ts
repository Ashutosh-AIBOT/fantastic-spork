/** Data vault: encrypted, deduplicated backups of logs, reports and card data to GitHub, Hugging Face or a disk. See AGENTS.md. */
export { DataVault, CHUNK, type BackupResult, type Manifest, type SnapshotRef, type VaultItem } from './vault'
export { GitHubBackend, HuggingFaceBackend, LocalBackend, type Backend, type Fetch } from './backends'
export { VaultKeyStore, type KeyVault } from './key-store'
export { prepare, redact, refusedPath } from './guard'
export { recoveryCode, fromRecoveryCode, deriveKeys } from './crypto'
