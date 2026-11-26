import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

/** Agent tools for the encrypted Data Vault. Restore and backend/token changes are UI-only. */
export function vaultTools(d: CardControlDeps): CardTool[] {
  const need = () => {
    if (!d.vault) throw new Error('Data vault is not available here.')
    return d.vault
  }
  return [
    {
      name: 'vault_status',
      title: 'Vault status',
      tier: 'read',
      description: 'Read Data Vault status: key id, configured backends, last backup time, and snapshots per backend.',
      input: { type: 'object', properties: {} },
      run: async () => need().status()
    },
    {
      name: 'vault_list_snapshots',
      title: 'List vault snapshots',
      tier: 'read',
      description: 'List encrypted backup snapshots stored on configured vault backends.',
      input: { type: 'object', properties: {} },
      run: async () => need().listSnapshots()
    },
    {
      name: 'vault_backup',
      title: 'Run vault backup',
      tier: 'act',
      description: 'Encrypt and back up card activity logs, card data, security reports, and app logs to configured backends.',
      input: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Optional label for this backup snapshot.' }
        }
      },
      run: async (a) => need().backup(typeof a.label === 'string' && a.label.trim() ? a.label.trim() : undefined)
    },
    {
      name: 'vault_verify',
      title: 'Verify vault snapshot',
      tier: 'act',
      description: 'Verify every encrypted chunk and manifest of a vault snapshot across backends.',
      input: {
        type: 'object',
        properties: {
          snapshotId: { type: 'string', description: 'Snapshot ID to verify.' }
        },
        required: ['snapshotId']
      },
      run: async (a) => {
        const id = typeof a.snapshotId === 'string' ? a.snapshotId.trim() : ''
        if (!id) throw new Error('snapshotId is required.')
        return need().verify(id)
      }
    }
  ]
}
