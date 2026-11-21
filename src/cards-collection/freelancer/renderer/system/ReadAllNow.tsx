import React, { useEffect, useRef, useState } from 'react'

/** Reads all the card's websites now (ahead of the schedule) and shows how far it is: how many have been read since the press. Not read: blocked websites and tools with no public data. */
export function ReadAllNow({ hosts, reads }: { hosts: string[]; reads: Record<string, number | null> }): React.JSX.Element {
  const [since, setSince] = useState<number | null>(null); const [error, setError] = useState<string | null>(null); const [queued, setQueued] = useState(0)
  const done = since === null ? 0 : hosts.filter((h) => (reads[h] ?? 0) >= since).length
  const stop = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { if (since !== null && queued > 0 && done >= queued) { stop.current = setTimeout(() => setSince(null), 4000) } return () => { if (stop.current) clearTimeout(stop.current) } }, [since, queued, done])
  const start = async (): Promise<void> => {
    setError(null); const r = await window.api.websiteScrapers.readNow(hosts)
    if (r.ok) { setSince(Date.now()); setQueued(r.value) } else setError(r.error)
  }
  return (
    <div className="powers-toolbar" data-testid="read-all" style={{ alignItems: 'center', margin: '12px 0' }}>
      <button type="button" disabled={since !== null || hosts.length === 0} onClick={() => void start()}>{since !== null ? 'Reading…' : `Read all ${hosts.length} now`}</button>
      {since !== null ? <span className="powers-hint" role="status" data-testid="read-progress">{done} of {queued} read{done >= queued && queued > 0 ? ' · done' : ''}</span> : null}
      {error ? <span className="powers-error" role="alert">{error}</span> : null}
    </div>
  )
}
