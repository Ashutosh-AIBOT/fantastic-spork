import { useEffect, useState } from 'react'
import { DEFAULT_JOB_LAYOUT, type JobLayoutKey } from '../../../shared/base-app-presets'
import type { AppSettings } from '../../../shared/ipc-contract'

/** The Auto Job Apply starting layout (Option 0-4) from Global Settings; follows changes at once. */
export function useJobLayout(): JobLayoutKey {
  const [layout, setLayout] = useState<JobLayoutKey>(DEFAULT_JOB_LAYOUT)
  useEffect(() => {
    const take = (s?: Partial<AppSettings> | null): void => { if (s?.jobCardLayout) setLayout(s.jobCardLayout) }
    void window.api?.app?.getSettings?.().then(take)
    const off = window.api?.app?.onSettingsChanged?.(take)
    const custom = (e: Event): void => take((e as CustomEvent<AppSettings>).detail)
    window.addEventListener('orbit:settings-changed', custom)
    return () => { off?.(); window.removeEventListener('orbit:settings-changed', custom) }
  }, [])
  return layout
}
