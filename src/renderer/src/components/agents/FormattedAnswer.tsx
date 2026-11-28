import React from 'react'

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<>)\]]+)/g
const domain = (u: string): string => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
const clean = (u: string): string => u.replace(/[.,;:!?]+$/, '')

function Inline({ text }: { text: string }): React.JSX.Element {
  return <>{text.split(INLINE).map((part, i) => {
    if (!part) return null
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    const md = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part); if (md) return <a key={i} href={md[2]} target="_blank" rel="noreferrer noopener">{md[1]}</a>
    if (/^https?:\/\//.test(part)) { const u = clean(part); return <a key={i} href={u} target="_blank" rel="noreferrer noopener">{domain(u)}</a> }
    return <React.Fragment key={i}>{part}</React.Fragment>
  })}</>
}

/** An answer as the agents write it (short markdown): a heading line, bullets, and an item with a link as a row with its title, source and link; nothing else is interpreted. */
export function FormattedAnswer({ text }: { text: string }): React.JSX.Element {
  const rows = text.split('\n').map((l) => l.trimEnd()).filter((l, i, a) => l.trim() || (i > 0 && a[i - 1]!.trim()))
  return (
    <div className="pa-ans" data-testid="formatted-answer">
      {rows.map((line, i) => {
        const t = line.trim(); if (!t) return <div key={i} className="s-2f623bbd" />
        const group = /^▸\s*(.+)$/.exec(t); if (group) return <div key={i} className="pa-grp">{group[1]}</div>
        const bullet = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(t)
        if (bullet) {
          const body = bullet[1]!; const url = /https?:\/\/[^\s<>)\]]+/.exec(body)?.[0]
          if (url) {
            const without = body.replace(/\[[^\]]*\]\(https?:\/\/[^)\s]+\)/g, (m) => /^\[([^\]]+)\]/.exec(m)![1]!).replace(/https?:\/\/[^\s<>)\]]+/g, '').replace(/\s*[—–·|-]\s*$/, '').replace(/\(\s*\)/g, '').trim()
            const [title, ...rest] = without.split(/\s+[—–]\s+/)
            return <a key={i} className="pa-link" href={clean(url)} target="_blank" rel="noreferrer noopener"><span className="pa-link-t"><Inline text={title || without || clean(url)} /></span>{rest.length ? <span className="pa-link-d"><Inline text={rest.join(' — ')} /></span> : null}<span className="pa-link-s">{domain(clean(url))} ↗</span></a>
          }
          return <div key={i} className="pa-li"><span aria-hidden>•</span><span><Inline text={body} /></span></div>
        }
        return <p key={i} className="pa-p"><Inline text={t} /></p>
      })}
    </div>
  )
}
