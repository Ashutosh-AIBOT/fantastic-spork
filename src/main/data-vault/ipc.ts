import { dialog } from 'electron'
import { readdirSync, existsSync } from 'node:fs'
import { IpcChannels } from '../../shared/ipc-contract'
import type {
  VaultBackendConfig,
  VaultBackupRunResult,
  VaultConfigFile,
  VaultRestoreRunResult,
  VaultStatus,
  VaultVerifyRunResult
} from '../../shared/data-vault'
import { handleInvoke } from '../ipc/handle'
import { getAppVaultService } from './service'

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

async function wrap<T>(fn: () => Promise<T> | T): Promise<Result<T>> {
  try {
    return { ok: true, value: await fn() }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}

function needService() {
  const svc = getAppVaultService()
  if (!svc) throw new Error('Data vault service is not initialized yet.')
  return svc
}

/** Registers IPC handlers for the encrypted Data Vault UI (key setup, backends, backup, verify, restore). */
export function registerVaultIpc(): void {
  handleInvoke(IpcChannels.VaultStatus, (): Promise<Result<VaultStatus>> => wrap(() => needService().status()))
  handleInvoke(IpcChannels.VaultInit, (): Promise<Result<{ recoveryCode: string; keyId: string }>> => wrap(() => needService().init()))
  handleInvoke(IpcChannels.VaultRecover, (code: string): Promise<Result<{ keyId: string }>> => wrap(() => needService().recover(String(code ?? ''))))
  handleInvoke(IpcChannels.VaultConfigSave, (backends: VaultBackendConfig[]): Promise<Result<VaultConfigFile>> => wrap(() => needService().saveBackends(Array.isArray(backends) ? backends : [])))
  handleInvoke(IpcChannels.VaultHfTokenSet, (token: string): Promise<Result<{ saved: true }>> => wrap(() => { needService().setHfToken(String(token ?? '')); return { saved: true as const } }))
  handleInvoke(IpcChannels.VaultCreateRepo, (req: { type: 'github' | 'huggingface'; repo: string; account?: string }): Promise<Result<{ repo: string; url: string }>> => wrap(() => needService().createRepo(req)))
  handleInvoke(IpcChannels.VaultBackup, (label?: string): Promise<Result<VaultBackupRunResult>> => wrap(() => needService().backup(label)))
  handleInvoke(IpcChannels.VaultVerify, (snapshotId: string): Promise<Result<VaultVerifyRunResult>> => wrap(() => needService().verify(String(snapshotId ?? ''))))
  handleInvoke(IpcChannels.VaultRestore, (req: { snapshotId: string; targetDir: string }): Promise<Result<VaultRestoreRunResult>> => wrap(() => needService().restore(String(req?.snapshotId ?? ''), String(req?.targetDir ?? ''))))
  handleInvoke(IpcChannels.VaultChooseEmptyDir, (): Promise<Result<string | null>> => wrap(async () => {
    const res = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'], title: 'Choose an empty folder for vault restore' })
    if (res.canceled || res.filePaths.length === 0) return null
    const chosen = res.filePaths[0]!
    if (existsSync(chosen) && readdirSync(chosen).length > 0) {
      throw new Error('Chosen folder is not empty. Please select or create an empty folder.')
    }
    return chosen
  }))
}
