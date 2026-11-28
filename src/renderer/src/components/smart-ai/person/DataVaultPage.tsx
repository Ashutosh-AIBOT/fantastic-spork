import React, { useCallback, useEffect, useState } from 'react'
import type { VaultBackendConfig, VaultStatus } from '../../../../../shared/data-vault'

export function DataVaultPage(): React.JSX.Element {
  const api = window.api?.collections
  const [status, setStatus] = useState<VaultStatus | null>(null)
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null)
  const [wroteItDown, setWroteItDown] = useState(false)
  const [recoverInput, setRecoverInput] = useState('')
  const [ghRepo, setGhRepo] = useState('yamiclaws/cosmic-vault')
  const [ghAccount, setGhAccount] = useState('yamiclaws')
  const [hfRepo, setHfRepo] = useState('')
  const [hfToken, setHfToken] = useState('')
  const [localDir, setLocalDir] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (typeof api?.vaultStatus !== 'function') return
    const res = await api.vaultStatus()
    if (res.ok) setStatus(res.value)
    else setErr(res.error)
  }, [api])

  useEffect(() => { void reload() }, [reload])

  const run = async <T,>(fn: (() => Promise<{ ok: true; value: T } | { ok: false; error: string }>) | undefined, onOk?: (v: T) => void): Promise<void> => {
    if (!fn) return
    setBusy(true); setErr(null); setMsg(null)
    try {
      const res = await fn()
      if (!res.ok) setErr(res.error)
      else { onOk?.(res.value); await reload() }
    } finally { setBusy(false) }
  }

  const saveBackends = async (next: VaultBackendConfig[]): Promise<void> => {
    await run(() => api!.vaultConfigSave(next), () => setMsg('Vault backends saved.'))
  }

  const addGithub = async (): Promise<void> => {
    if (!ghRepo.trim() || !status) return
    await saveBackends([...status.backends.filter((b) => b.id !== `github:${ghRepo.trim()}`), { id: `github:${ghRepo.trim()}`, type: 'github', repo: ghRepo.trim(), account: ghAccount.trim() || 'yamiclaws' }])
  }

  const addHf = async (): Promise<void> => {
    if (!hfRepo.trim() || !status) return
    await saveBackends([...status.backends.filter((b) => b.id !== `hf:${hfRepo.trim()}`), { id: `huggingface:${hfRepo.trim()}`, type: 'huggingface', repo: hfRepo.trim() }])
  }

  const addLocal = async (): Promise<void> => {
    if (!localDir.trim() || !status) return
    await saveBackends([...status.backends.filter((b) => b.id !== `local:${localDir.trim()}`), { id: `local:${localDir.trim()}`, type: 'local', dir: localDir.trim() }])
  }

  return (
    <div data-testid="data-vault-page" className="s-38adf837">
      <header className="page-header s-a902976e">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 className="s-febf4dca">Encrypted Data Vault</h1>
          <p className="u-muted s-dbbc2377">Client-side AES-256-GCM backups to yamiclaws GitHub, private Hugging Face dataset, or local folder. `.ssh`, `.env*`, and keys are never read.</p>
        </div>
        <button type="button" className="u-primary" disabled={busy || !status?.initialized} data-testid="vault-backup-now" onClick={() => void run(() => api!.vaultBackup('manual'), (r) => setMsg(r.ok ? `Backed up ${r.filesCount} file(s) (${r.uploadedObjects} new objects) -> ${r.snapshotId}` : r.errors.join('; ')))}>
          {busy ? 'Working…' : 'Back up now'}
        </button>
      </header>

      {err ? <div data-testid="vault-error" className="u-card u-bdc-bad u-bad">{err}</div> : null}
      {msg ? <div data-testid="vault-message" className="u-card u-bdc-ok u-ok">{msg}</div> : null}

      {recoveryCode ? (
        <section data-testid="vault-recovery-once" className="u-card u-bdc-warn s-5f73fd35">
          <strong>⚠️ Save your recovery code now (shown once)</strong>
          <code data-testid="vault-recovery-code" className="u-s2 u-bd s-c9ab64dd">{recoveryCode}</code>
          <label className="s-ca8dfae5">
            <input type="checkbox" checked={wroteItDown} onChange={(e) => setWroteItDown(e.target.checked)} data-testid="vault-wrote-down-check" />
            I wrote it down in a safe place
          </label>
          <button type="button" className="u-primary" disabled={!wroteItDown} data-testid="vault-recovery-dismiss" onClick={() => { setRecoveryCode(null); setWroteItDown(false) }}>Continue</button>
        </section>
      ) : null}

      {status && !status.initialized ? (
        <section className="u-card s-ef57bf5f">
          <h2 className="s-52448751">First-time Vault Setup</h2>
          <div className="s-f4975994">
            <button type="button" className="u-primary" disabled={busy} data-testid="vault-init-btn" onClick={() => void run(() => api!.vaultInit(), (v) => setRecoveryCode(v.recoveryCode))}>Create Vault Key</button>
          </div>
          <div className="s-5f35d868">
            <input className="u-input s-3ed7d358" placeholder="Restore from recovery code (new laptop)" value={recoverInput} onChange={(e) => setRecoverInput(e.target.value)} data-testid="vault-recover-input" />
            <button type="button" className="u-ghost" disabled={busy || !recoverInput.trim()} data-testid="vault-recover-btn" onClick={() => void run(() => api!.vaultRecover(recoverInput), (v) => { setRecoverInput(''); setMsg(`Vault key restored (key ${v.keyId}).`) })}>Restore from recovery code</button>
          </div>
        </section>
      ) : status ? (
        <section className="u-card s-9dde1686">
          <div><strong>Key ID:</strong> <code data-testid="vault-key-id">{status.keyId}</code></div>
          <div><strong>Last backup:</strong> {status.lastBackupAt ? `${new Date(status.lastBackupAt).toLocaleString()} — ${status.lastBackupOk ? 'OK' : 'Failed'} (${status.lastBackupNote ?? ''})` : 'Never'}</div>
          <div><strong>Hugging Face token:</strong> {status.hasHfToken ? 'Saved in OS secure storage' : 'Not set'}</div>
        </section>
      ) : null}

      {status ? (
        <section className="u-card s-ef57bf5f">
          <h2 className="s-52448751">Backends (No secrets in config.json)</h2>
          <div className="s-aea80b72">
            <input className="u-input s-a9cb68e4" placeholder="GitHub repo (yamiclaws/cosmic-vault)" value={ghRepo} onChange={(e) => setGhRepo(e.target.value)} />
            <input className="u-input s-21b27723" placeholder="gh account" value={ghAccount} onChange={(e) => setGhAccount(e.target.value)} />
            <button type="button" className="u-ghost" disabled={busy} onClick={() => void addGithub()}>Add GitHub</button>
            <button type="button" className="u-ghost" disabled={busy} data-testid="vault-create-gh-repo" onClick={() => void run(() => api!.vaultCreateRepo({ type: 'github', repo: ghRepo, account: ghAccount }), (r) => setMsg(`Created private GitHub repo ${r.repo}`))}>Create private repo</button>
          </div>
          <div className="s-aea80b72">
            <input className="u-input s-a9cb68e4" placeholder="HF dataset (owner/cosmic-vault)" value={hfRepo} onChange={(e) => setHfRepo(e.target.value)} />
            <button type="button" className="u-ghost" disabled={busy || !hfRepo.trim()} onClick={() => void addHf()}>Add Hugging Face</button>
            <button type="button" className="u-ghost" disabled={busy || !hfRepo.trim()} data-testid="vault-create-hf-repo" onClick={() => void run(() => api!.vaultCreateRepo({ type: 'huggingface', repo: hfRepo }), (r) => setMsg(`Created private HF dataset ${r.repo}`))}>Create HF dataset</button>
          </div>
          <div className="s-aea80b72">
            <input type="password" className="u-input s-eb130154" placeholder="Hugging Face token (saved in OS safeStorage, never shown again)" value={hfToken} onChange={(e) => setHfToken(e.target.value)} data-testid="vault-hf-token-input" />
            <button type="button" className="u-ghost" disabled={busy || !hfToken.trim()} data-testid="vault-hf-token-save" onClick={() => void run(() => api!.vaultHfTokenSet(hfToken), () => { setHfToken(''); setMsg('Hugging Face token saved securely.') })}>Save HF token</button>
          </div>
          <div className="s-aea80b72">
            <input className="u-input s-eb130154" placeholder="Local folder path" value={localDir} onChange={(e) => setLocalDir(e.target.value)} />
            <button type="button" className="u-ghost" disabled={busy || !localDir.trim()} onClick={() => void addLocal()}>Add Local</button>
          </div>
          {status.backends.length > 0 ? (
            <ul className="s-7d537c7c">
              {status.backends.map((b) => (
                <li key={b.id} className="s-4997cd3f">
                  <span>{b.type === 'local' ? `local:${b.dir}` : `${b.type}:${b.repo}`}</span>
                  <button type="button" className="u-ghost" onClick={() => void saveBackends(status.backends.filter((x) => x.id !== b.id))}>Remove</button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {status && Object.keys(status.snapshotsByBackend).length > 0 ? (
        <section className="u-card s-5f73fd35">
          <h2 className="s-52448751">Snapshots per Backend</h2>
          {Object.entries(status.snapshotsByBackend).map(([backend, snaps]) => (
            <div key={backend} className="s-9dde1686">
              <strong>{backend} {status.backendErrors?.[backend] ? <span className="u-bad">({status.backendErrors[backend]})</span> : null}</strong>
              {snaps.length === 0 ? <span className="u-muted">No snapshots yet.</span> : snaps.map((s) => (
                <div key={`${backend}:${s.id}`} className="s-248fae78">
                  <code>{s.id}</code>
                  <span className="u-muted">{new Date(s.createdAt).toLocaleString()} · {s.totalFiles} files</span>
                  <button type="button" className="u-ghost" disabled={busy} onClick={() => void run(() => api!.vaultVerify(s.id), (v) => setMsg(v.ok ? `Verified ${s.id}: ${v.checkedObjects} objects OK` : `Verify failed: missing ${v.missing.length}, corrupt ${v.corrupt.length}`))}>Verify</button>
                  <button type="button" className="u-ghost" disabled={busy} onClick={() => void (async () => {
                    const dirRes = await api?.vaultChooseEmptyDir?.()
                    if (!dirRes || !dirRes.ok || !dirRes.value) { if (dirRes && !dirRes.ok) setErr(dirRes.error); return }
                    await run(() => api!.vaultRestore({ snapshotId: s.id, targetDir: dirRes.value! }), (r) => setMsg(`Restored ${r.restoredFiles} files into ${r.targetDir}`))
                  })()}>Restore</button>
                </div>
              ))}
            </div>
          ))}
        </section>
      ) : null}
    </div>
  )
}
