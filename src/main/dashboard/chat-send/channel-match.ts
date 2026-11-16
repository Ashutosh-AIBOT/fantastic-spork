import type { ProjectSource, ProjectSourceChannel } from '../../../shared/dashboard-contract'
import { clean, matches } from '../channel-permissions'

/** The channel of a source that `ref` (id, #name or name, any case) points at. */
export function findChannel(source: ProjectSource | undefined, ref: string): ProjectSourceChannel | undefined {
  return source?.channels?.find((c) => matches(c, ref))
}

/** First source (optionally only enabled ones) that has the channel. */
export function findSourceWithChannel(
  sources: ProjectSource[] | undefined,
  ref: string,
  onlyEnabled = false
): ProjectSource | undefined {
  return (sources ?? []).find((s) => (!onlyEnabled || s.enabled !== false) && (s.channels ?? []).some((c) => matches(c, ref)))
}

/** A watched channel (monitor) that `ref` points at. */
export function findMonitor<T extends { channelId: string; channelName?: string }>(monitors: T[], ref: string): T | undefined {
  const wanted = clean(ref)
  if (!wanted) return monitors.find((m) => m.channelId === ref) // a bare '#' must not match every nameless monitor
  return monitors.find((m) => m.channelId === ref || clean(m.channelId) === wanted || clean(m.channelName) === wanted)
}
