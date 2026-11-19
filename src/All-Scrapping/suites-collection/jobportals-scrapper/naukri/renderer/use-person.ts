import { useCallback, useEffect, useState } from 'react'
import type { NaukriPerson } from '../../../../../shared/contracts/ipc/naukri-api'

/** The person profile (built from the resumes) and their saved answers: load, read the resumes again, save or remove one answer. */
export function usePerson(): { person: NaukriPerson | null; error: string | null; busy: boolean; refresh: () => Promise<void>; setAnswer: (label: string, value: string | null) => Promise<void> } {
  const [person, setPerson] = useState<NaukriPerson | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const take = useCallback((r: Awaited<ReturnType<NonNullable<NonNullable<typeof window.api>['naukri']>['person']>> | undefined) => {
    if (!r) setError('The Naukri service is not available.'); else if (r.ok) { setPerson(r.value); setError(null) } else setError(r.error)
  }, [])
  useEffect(() => { void window.api?.naukri?.person().then(take) }, [take])
  const refresh = useCallback(async () => { setBusy(true); try { take(await window.api?.naukri?.refreshPerson()) } finally { setBusy(false) } }, [take])
  const setAnswer = useCallback(async (label: string, value: string | null) => { take(await window.api?.naukri?.setAnswer(label, value)) }, [take])
  return { person, error, busy, refresh, setAnswer }
}
