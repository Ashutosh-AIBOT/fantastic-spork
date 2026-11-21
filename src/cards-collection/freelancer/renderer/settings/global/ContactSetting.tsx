import React, { useEffect, useState } from 'react'

/** The address that identifies the scrapers to the websites they read. Nothing is read until a real one is saved; it is kept in the app, and the environment variable works too. */
export function ContactSetting({ onChange }: { onChange?: () => void }): React.JSX.Element {
  const [url, setUrl] = useState(''); const [ok, setOk] = useState<boolean | null>(null); const [source, setSource] = useState('none')
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  useEffect(() => { void window.api.websiteScrapers.contact().then((r) => { if (r.ok) { setUrl(r.value.url); setOk(r.value.ok); setSource(r.value.source) } }) }, [])
  const save = async (): Promise<void> => {
    setBusy(true); setError(null)
    try { const r = await window.api.websiteScrapers.setContact(url.trim()); if (r.ok) { setOk(r.value.ok); setSource(r.value.source); setUrl(r.value.url); onChange?.() } else setError(r.error) } finally { setBusy(false) }
  }
  return (
    <form className="powers-toolbar" data-testid="contact-setting" onSubmit={(e) => { e.preventDefault(); void save() }} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <span aria-hidden>📮</span><b>Contact address</b>
      <input aria-label="Contact address of the scrapers" placeholder="https://your.site/contact" value={url} onChange={(e) => setUrl(e.target.value)} style={{ minWidth: 260, flex: '1 1 260px' }} />
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button>
      {ok === true ? <span className="powers-pill" data-testid="contact-ok">Ready{source === 'env' ? ' (from the environment)' : ''}</span> : ok === false ? <span className="powers-pill powers-pill--warn" data-testid="contact-missing">Needed before any website is read</span> : null}
      {error ? <span className="powers-error" role="alert">{error}</span> : null}
    </form>
  )
}
