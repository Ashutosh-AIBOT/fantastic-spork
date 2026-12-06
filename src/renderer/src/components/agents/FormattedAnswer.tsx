import React, { useState } from 'react'
import { splitAnswerBlocks, type AnswerBlock } from '../../lib/chats/format-blocks'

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

/** The plain-paragraph case: a heading line, bullets, a todo checkbox, or a link item as a title/source row. */
function renderLines(lines: string[], keyPrefix: string): React.JSX.Element[] {
  const rows = lines.filter((l, i, a) => l.trim() || (i > 0 && a[i - 1]!.trim()))
  return rows.map((line, i) => {
    const key = `${keyPrefix}-${i}`
    const t = line.trim(); if (!t) return <div key={key} className="pa-spacer" />
    const group = /^▸\s*(.+)$/.exec(t); if (group) return <div key={key} className="pa-grp">{group[1]}</div>
    const todo = /^(?:[-*]\s+)?\[( |x|X)\]\s+(.*)$/.exec(t)
    if (todo) return <div key={key} className={todo[1] === ' ' ? 'pa-todo' : 'pa-todo pa-todo-done'}><input type="checkbox" readOnly checked={todo[1] !== ' '} /><span><Inline text={todo[2]!} /></span></div>
    const bullet = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(t)
    if (bullet) {
      const body = bullet[1]!; const url = /https?:\/\/[^\s<>)\]]+/.exec(body)?.[0]
      if (url) {
        const without = body.replace(/\[[^\]]*\]\(https?:\/\/[^)\s]+\)/g, (m) => /^\[([^\]]+)\]/.exec(m)![1]!).replace(/https?:\/\/[^\s<>)\]]+/g, '').replace(/\s*[—–·|-]\s*$/, '').replace(/\(\s*\)/g, '').trim()
        const [title, ...rest] = without.split(/\s+[—–]\s+/)
        return <a key={key} className="pa-link" href={clean(url)} target="_blank" rel="noreferrer noopener"><span className="pa-link-t"><Inline text={title || without || clean(url)} /></span>{rest.length ? <span className="pa-link-d"><Inline text={rest.join(' — ')} /></span> : null}<span className="pa-link-s">{domain(clean(url))} ↗</span></a>
      }
      return <div key={key} className="pa-li"><span aria-hidden>•</span><span><Inline text={body} /></span></div>
    }
    return <p key={key} className="pa-p"><Inline text={t} /></p>
  })
}

function TableBlock({ header, rows }: { header: string[]; rows: string[][] }): React.JSX.Element {
  return (
    <table className="pa-table">
      <thead><tr>{header.map((h, i) => <th key={i}><Inline text={h} /></th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}><Inline text={cell} /></td>)}</tr>)}</tbody>
    </table>
  )
}

function SectionBlock({ label, bodyLines, category, open, onToggle }: { label: string; bodyLines: string[]; category: string; open: boolean; onToggle: () => void }): React.JSX.Element {
  return (
    <div className={`pa-section pa-section-${category}${open ? ' pa-section-open' : ''}`}>
      <button type="button" className="pa-section-toggle" onClick={onToggle} aria-expanded={open}>
        <span className="pa-section-chevron" aria-hidden>{open ? '▾' : '▸'}</span>
        <span className="pa-section-label">{label}</span>
      </button>
      {open ? <div className="pa-section-body">{renderLines(bodyLines, 'sec')}</div> : null}
    </div>
  )
}

/** An answer as the agents write it: headings/bullets/todos/link-rows, plus GFM tables, fenced code,
 * and labelled process sections (Reasoning/Browser search/Reading, …) rendered as collapsible blocks
 * with a message-level show-all/collapse-all toggle. */
export function FormattedAnswer({ text }: { text: string }): React.JSX.Element {
  const blocks = splitAnswerBlocks(text)
  const sectionCount = blocks.filter((b) => b.kind === 'section').length
  const [openSet, setOpenSet] = useState<Set<number>>(new Set())
  const toggleOne = (i: number): void => setOpenSet((cur) => { const next = new Set(cur); if (next.has(i)) next.delete(i); else next.add(i); return next })
  const allOpen = sectionCount > 0 && blocks.every((b, i) => b.kind !== 'section' || openSet.has(i))
  const toggleAll = (): void => setOpenSet(allOpen ? new Set() : new Set(blocks.map((_, i) => i).filter((i) => blocks[i]!.kind === 'section')))

  const renderBlock = (block: AnswerBlock, i: number): React.JSX.Element => {
    if (block.kind === 'table') return <TableBlock key={i} header={block.header} rows={block.rows} />
    if (block.kind === 'code') return (
      <pre key={i} className="pa-code-block"><code data-lang={block.lang || undefined}>{block.code}</code></pre>
    )
    if (block.kind === 'section') return <SectionBlock key={i} label={block.label} bodyLines={block.bodyLines} category={block.category} open={openSet.has(i)} onToggle={() => toggleOne(i)} />
    return <React.Fragment key={i}>{renderLines(block.lines, `l${i}`)}</React.Fragment>
  }

  return (
    <div className="pa-ans" data-testid="formatted-answer">
      {sectionCount > 1 ? (
        <button type="button" className="pa-section-toggle-all" onClick={toggleAll}>{allOpen ? 'Collapse all' : 'Show all'}</button>
      ) : null}
      {blocks.map((block, i) => renderBlock(block, i))}
    </div>
  )
}
