import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const path = { type: 'string' as const, maxLength: 2000, description: 'Absolute path of a file or folder.' }

/** "Never delete this": the protected list, a deletability check, and the 7-day Cosmic trash. */
export function protectionTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'list_protected_items', title: 'List protected items', tier: 'read',
      description: 'Everything that can never be deleted (keys, agents, personal folders, the Cosmic code, and what the person marked important).',
      input: { type: 'object', properties: {} }, run: async () => d.protection.list()
    },
    {
      name: 'protect_item', title: 'Protect a file or folder', tier: 'write',
      description: 'Mark a path as important: nothing inside it, and no folder containing it, can be deleted by any cleanup. Use when the person says "never delete …".',
      input: { type: 'object', properties: { path, reason: { type: 'string', maxLength: 300 } }, required: ['path'] },
      run: async (a) => d.protection.add(String(a.path), typeof a.reason === 'string' ? a.reason : '')
    },
    {
      name: 'unprotect_item', title: 'Remove protection', tier: 'approve',
      description: 'Take a path the person protected off the protected list (default items cannot be removed).',
      input: { type: 'object', properties: { path }, required: ['path'] },
      run: async (a) => d.protection.remove(String(a.path))
    },
    {
      name: 'check_deletable', title: 'Can this be deleted?', tier: 'read',
      description: 'Whether a path may be deleted, and if not, why (protected, system folder, home folder…).',
      input: { type: 'object', properties: { path }, required: ['path'] },
      run: async (a) => { const why = d.protection.check(String(a.path)); return { path: a.path, deletable: why === null, ...(why ? { why } : {}) } }
    },
    {
      name: 'list_trash', title: 'List the Cosmic trash', tier: 'read',
      description: 'Items removed by cleanups, restorable until their purge date (7 days).',
      input: { type: 'object', properties: {} }, run: async () => d.protection.listTrash()
    },
    {
      name: 'restore_from_trash', title: 'Restore from the trash', tier: 'write',
      description: 'Put a trashed item back where it was (refuses if something is there now).',
      input: { type: 'object', properties: { id: { type: 'string', maxLength: 80 } }, required: ['id'] },
      run: async (a) => d.protection.restore(String(a.id))
    },
    {
      name: 'purge_trash', title: 'Empty the trash for good', tier: 'approve',
      description: 'Delete trashed items permanently: the given ids, or everything older than 7 days when no ids are given.',
      input: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' }, maxItems: 200 } } },
      run: async (a) => d.protection.purge(Array.isArray(a.ids) ? (a.ids as string[]) : undefined)
    }
  ]
}
