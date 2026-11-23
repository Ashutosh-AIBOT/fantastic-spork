import { useEffect, useState } from 'react'
import type { LaptopStatus } from '../../../../shared/laptop'

/** A live reading of this laptop and the agents found on it, repeated while the Dashboard is open. */
export function useLaptopStatus(everyMs = 4000): { status: LaptopStatus | null; error: string } {
  const [status, setStatus] = useState<LaptopStatus | null>(null); const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    const read = (): void => { void window.api.collections.laptopStatus().then((r) => { if (!alive) return; if (r.ok) { setStatus(r.value); setError('') } else setError(r.error) }).catch((e) => { if (alive) setError(String(e)) }) }
    read(); const t = setInterval(read, everyMs); return () => { alive = false; clearInterval(t) }
  }, [everyMs])
  return { status, error }
}
