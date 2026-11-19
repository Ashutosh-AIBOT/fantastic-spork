import React, { useState } from 'react'
import type { NaukriSettings } from '../../../../../shared/contracts/ipc/naukri-api'

/** The Naukri search words the scraper runs, how many pages of each, and how many jobs to keep. */
export function SearchesTab({ s, onSave }: { s: NaukriSettings; onSave: (p: Partial<NaukriSettings>) => Promise<void> }): React.JSX.Element {
  const [text, setText] = useState(s.searches.join('\n'))
  return (
    <div className="nk-tab nk-section" data-testid="naukri-searches-tab"><h3>🔎 Naukri searches</h3>
      <p className="nk-note">One Naukri search per line, written like the address (for example <code>python-developer</code>). Each run reads them newest first, slowly, one page at a time.</p>
      <textarea aria-label="Search words" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="nk-row">
        <label>Pages per search <select value={s.pagesPerSearch} onChange={(e) => void onSave({ pagesPerSearch: Number(e.target.value) })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label>Keep newest <select value={s.keep} onChange={(e) => void onSave({ keep: Number(e.target.value) })}>{[50, 100, 200, 500].map((n) => <option key={n} value={n}>{n} jobs</option>)}</select></label>
        <label>Save jobs that fit <select value={s.minFit} onChange={(e) => void onSave({ minFit: Number(e.target.value) })}>{[0, 30, 40, 50, 60, 70].map((n) => <option key={n} value={n}>{n === 0 ? 'any (no filter)' : `${n}+`}</option>)}</select></label>
        <button type="button" className="nk-primary" onClick={() => void onSave({ searches: text.split('\n') })}>Save searches</button>
      </div>
    </div>
  )
}
