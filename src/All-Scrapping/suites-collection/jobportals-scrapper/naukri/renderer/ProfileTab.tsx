import React, { useState } from 'react'
import { usePerson } from './use-person'

const COMMON = ['current ctc', 'expected ctc', 'notice period', 'current location', 'preferred location', 'willing to relocate']

/** Profile: who the agent thinks you are (read from your resumes) and the answers it will use when a portal asks a question. Everything stays on this computer. */
export function ProfileTab(): React.JSX.Element {
  const { person: p, error, busy, refresh, setAnswer } = usePerson()
  const [label, setLabel] = useState('')
  const [value, setValue] = useState('')
  if (!p) return <p className="nk-empty">{error ?? 'Loading…'}</p>
  const add = (e: React.FormEvent): void => { e.preventDefault(); if (label.trim() && value.trim()) { void setAnswer(label, value); setLabel(''); setValue('') } }
  return (
    <div className="nk-tab" data-testid="naukri-profile-tab">
      <section className="nk-section">
        <div className="nk-row"><h3>👤 {p.name || 'No profile yet'}</h3><button type="button" disabled={busy} onClick={() => void refresh()}>{busy ? 'Reading…' : 'Read my resumes'}</button></div>
        {p.name || p.skills.length ? <>
          <p className="nk-note">{[p.headline, p.email, p.phone, `${p.experienceYears} years of experience`].filter(Boolean).join(' · ')}</p>
          {p.summary ? <p>{p.summary}</p> : null}
          {p.education.length ? <p className="nk-note">🎓 {p.education.join(' · ')}</p> : null}
          <ul className="nk-skills">{p.skills.slice(0, 40).map((s) => <li key={s}>{s}</li>)}</ul>
        </> : <p className="nk-empty">No resume was read. Put your resumes (PDF) in the folder named in job-profile.json (resumeFolder), then press "Read my resumes". PDF reading needs poppler's pdftotext.</p>}
      </section>
      <section className="nk-section">
        <h3>📄 Resumes ({p.resumes.length})</h3>
        <ul className="nk-perms">{p.resumes.map((r) => <li key={r.file}><b>{r.role}</b><small>{r.file}</small></li>)}</ul>
        <p className="nk-note">For each job the agent picks the resume whose role fits the job title best.</p>
      </section>
      <section className="nk-section">
        <h3>💬 Saved answers</h3>
        <p className="nk-note">Used when Naukri asks a question. Nothing is invented: a question without a saved answer is shown to you first.</p>
        <ul className="nk-perms">{Object.entries(p.answers).map(([k, v]) => <li key={k}><b>{k}</b><button type="button" onClick={() => void setAnswer(k, null)} aria-label={`Remove ${k}`}>Remove</button><small>{v}</small></li>)}</ul>
        <form className="nk-row" onSubmit={add}>
          <input list="nk-common" aria-label="Question" placeholder="Question (e.g. notice period)" value={label} onChange={(e) => setLabel(e.target.value)} />
          <datalist id="nk-common">{COMMON.map((c) => <option key={c} value={c} />)}</datalist>
          <input aria-label="Answer" placeholder="Your answer" value={value} onChange={(e) => setValue(e.target.value)} />
          <button type="submit" className="nk-primary">Save answer</button>
        </form>
      </section>
    </div>
  )
}
