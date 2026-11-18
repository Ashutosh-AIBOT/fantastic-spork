import type { Draft } from './answers'

/** Runs in Naukri's page: puts each answer into the matching field of the open dialog (by its label, placeholder or name). It never clicks a submit button. Returns how many it filled. */
export function fillScript(drafts: readonly Draft[]): string {
  const items = JSON.stringify(drafts.filter((d) => d.value).map((d) => ({ label: d.label, value: d.value, type: d.type })))
  return `(() => {
    const items = ${items}
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
    const text = (i) => ((i.labels && i.labels[0] ? i.labels[0].textContent : '') || i.getAttribute('aria-label') || i.placeholder || i.name || i.id || '').replace(/\\s+/g, ' ').trim().toLowerCase()
    const set = (el, v) => { const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) }
    const roots = [...document.querySelectorAll('[role=dialog], [class*=chatbot], [class*=modal], [class*=Modal], [class*=layer]')].filter(vis)
    const fields = roots.flatMap((r) => [...r.querySelectorAll('input, textarea, select')].filter(vis))
    let n = 0
    for (const it of items) {
      const want = it.label.toLowerCase()
      const el = fields.find((f) => text(f) === want) || fields.find((f) => text(f) && (text(f).includes(want) || want.includes(text(f))))
      if (!el) continue
      if (el.tagName === 'SELECT') { const o = [...el.options].find((x) => x.text.trim().toLowerCase() === it.value.toLowerCase()); if (o) { el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); n++ } }
      else if (el.type === 'radio' || el.type === 'checkbox') { const group = fields.filter((f) => f.name === el.name); const hit = group.find((f) => text(f) === it.value.toLowerCase()); if (hit) { hit.click(); n++ } }
      else { set(el, it.value); n++ }
    }
    return n
  })()`
}

/** Runs in the page: presses the first visible Save / Submit / Next / Apply / Send button of the open dialog. Only used in auto mode, when every answer is known. */
export const SUBMIT_SCRIPT = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  const roots = [...document.querySelectorAll('[role=dialog], [class*=chatbot], [class*=modal], [class*=Modal], [class*=layer]')].filter(vis)
  const b = roots.flatMap((r) => [...r.querySelectorAll('button')]).filter(vis).find((x) => /^(save|submit|next|apply|send|continue)\\b/i.test((x.textContent || '').trim()))
  if (!b) return false
  b.click(); return true
})()`
