import React from 'react'
import { suiteIcon, suiteName } from '../../../../../shared/suites'
import { surfaceSlot } from '../../../lib/suite-slots'

const TEXT = { apis: 'the calls it makes', storage: 'what it keeps', security: 'its permissions and blocked calls' } as const

/**
 * The suite's own facts for the page that is open (APIs, Storage or Security), shown inside the Tab Observability page. One page for everyone: the live data of the tab
 * below, and above it what the suite itself documents about the site. A tab whose suite supplies nothing for this page shows nothing here.
 */
export function SuiteFactsPanel({ suiteId, slot, projectId }: { suiteId?: string | null; slot: keyof typeof TEXT; projectId?: string | null }): React.JSX.Element | null {
  const Page = suiteId ? surfaceSlot(suiteId, slot) : undefined
  if (!suiteId || !Page) return null
  return (
    <details open className="suite-facts-panel" data-testid="suite-facts-panel">
      <summary><span aria-hidden>{suiteIcon(suiteId, '🧩')}</span> About the {suiteName(suiteId, suiteId)} suite <em>— {TEXT[slot]}</em></summary>
      <div className="suite-facts-body"><Page suiteId={suiteId} projectId={projectId ?? undefined} onClose={() => undefined} /></div>
    </details>
  )
}
