import React, { useEffect, useState } from 'react'
import { ContactSetting } from '../settings/global/ContactSetting'

/** On the card itself: until a contact address is saved no website is read, so the box to type it is right here (it hides once one is saved). */
export function ContactGate(): React.JSX.Element | null {
  const [ok, setOk] = useState<boolean | null>(null); const [n, setN] = useState(0)
  useEffect(() => { let live = true; void window.api.websiteScrapers.contact().then((r) => { if (live && r.ok) setOk(r.value.ok) }); return () => { live = false } }, [n])
  if (ok !== false) return null
  return (
    <div data-testid="contact-gate" style={{ margin: '0 0 14px', padding: '12px 14px', borderRadius: 12, background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.35)' }}>
      <b>One thing before the websites can be read</b>
      <p className="powers-hint" style={{ margin: '4px 0 8px' }}>The websites are told who is reading them. Type an address that reaches you (like https://your.site/contact, not localhost) and save it; then press Read all.</p>
      <ContactSetting onChange={() => setN((v) => v + 1)} />
    </div>
  )
}
