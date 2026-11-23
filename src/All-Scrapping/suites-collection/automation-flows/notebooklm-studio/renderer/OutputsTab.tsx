import React, { useState } from 'react'
import { OUTPUTS, defaultOptions, instructionsFor, outputOf } from '../shared/recipes'
import type { Notebook, OutputKind } from '../shared/types'
import { useStudio } from './store'

/** What NotebookLM can make: pick one, set its choices, read the instructions that will go into its Customise box, and add it to the queue. */
export function OutputsTab({ nb, onQueued }: { nb: Notebook; onQueued: () => void }): React.JSX.Element {
  const addJob = useStudio((s) => s.addJob); const [kind, setKind] = useState<OutputKind>('audio'); const [opts, setOpts] = useState<Record<string, string>>(() => defaultOptions('audio', nb.language))
  const pick = (k: OutputKind): void => { setKind(k); setOpts({ ...defaultOptions(k, nb.language), ...(nb.audience ? { audience: nb.audience } : {}) }) }
  const def = outputOf(kind)
  return (
    <>
      <section className="nl-grid" aria-label="Outputs">{OUTPUTS.map((o) => <button key={o.kind} type="button" className={`nl-pick${kind === o.kind ? ' on' : ''}`} data-testid={`output-${o.kind}`} onClick={() => pick(o.kind)}><b>{o.icon} {o.label}</b><span>{o.what}</span></button>)}</section>
      <section className="nl-box" aria-label={`${def.label} recipe`}>
        <h3>{def.icon} {def.label}</h3><p className="nl-sub">{def.what} Choose how it should come out; the instructions below are what you paste into NotebookLM's Customise box.</p>
        <div className="nl-grid">{def.options.map((o) => (
          <label key={o.key}>{o.label}
            {o.choices ? <select aria-label={o.label} value={opts[o.key] ?? ''} onChange={(e) => setOpts({ ...opts, [o.key]: e.target.value })}>{o.choices.map((c) => <option key={c}>{c}</option>)}</select>
              : <input aria-label={o.label} value={opts[o.key] ?? ''} placeholder={o.hint} onChange={(e) => setOpts({ ...opts, [o.key]: e.target.value })} />}</label>))}</div>
        <pre className="nl-code" data-testid="recipe-instructions" style={{ marginTop: 12 }}>{instructionsFor(kind, opts, nb.topic)}</pre>
        <div className="nl-row" style={{ marginTop: 10 }}><button type="button" className="nl-btn primary" data-testid="add-job" onClick={() => { addJob(nb.id, kind, opts); onQueued() }}>Add to the queue</button><button type="button" className="nl-btn" onClick={() => void navigator.clipboard?.writeText(instructionsFor(kind, opts, nb.topic))}>Copy instructions</button></div>
      </section>
    </>
  )
}
