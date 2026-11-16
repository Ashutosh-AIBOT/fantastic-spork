import type {
  DashboardProject,
  ProjectSource,
  ProjectSourceChannel
} from '../../shared/dashboard-contract'

/**
 * Single place that answers "which channel entry is this, and may an agent write to it?".
 * Used by chat-service (and meant for the action engine) so both give the same answer.
 * Rule (docs/PERMISSIONS_AND_HIERARCHY.md safety invariant, decision D8): `agentWrite` is ALWAYS required;
 * `autoReply` alone never grants write. Missing channel = deny.
 */
export interface ChannelEntry {
  source: ProjectSource
  channel: ProjectSourceChannel
}

export const clean = (v: string | undefined): string => (v ?? '').replace(/^[#@]+/, '').toLowerCase()

export function canAgentWrite(channel: ProjectSourceChannel | undefined | null): boolean {
  return Boolean(channel?.agentWrite)
}

/** True when `ref` (id, #name or name, any case) points at this channel. */
export function matches(channel: ProjectSourceChannel, ref: string): boolean {
  const wanted = clean(ref)
  return channel.id === ref || clean(channel.id) === wanted || clean(channel.name) === wanted
}

/**
 * Finds the entry that OWNS the channel: the preferred source when given and it has the
 * channel, otherwise the first ENABLED source that has it, otherwise any source that has it.
 * Disabled/stale duplicates therefore never decide permissions for a live source.
 */
export function findOwningEntry(
  project: DashboardProject,
  channelRef: string,
  preferSourceId?: string
): ChannelEntry | null {
  const entries: ChannelEntry[] = []
  for (const source of project.sources ?? []) {
    for (const channel of source.channels ?? []) {
      if (matches(channel, channelRef)) entries.push({ source, channel })
    }
  }
  if (entries.length === 0) return null
  return (
    entries.find((e) => preferSourceId && e.source.id === preferSourceId) ??
    entries.find((e) => e.source.enabled !== false) ??
    entries[0]
  )
}

export function checkAgentWrite(
  project: DashboardProject,
  channelRef: string,
  preferSourceId?: string
): { allowed: boolean; entry: ChannelEntry | null } {
  const entry = findOwningEntry(project, channelRef, preferSourceId)
  return { allowed: canAgentWrite(entry?.channel), entry }
}
