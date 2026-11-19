import { detectChallenge } from '../../../shared-jobportal'

/** What the page shows, collected by `SNAPSHOT_SCRIPT` inside Naukri's own page. */
export interface PageSnapshot {
  url: string; title: string; text: string
  buttons: Array<{ id: string; text: string; disabled: boolean }>
  /** Dialogs, chat layers and pop-ups that are on screen: their text and the inputs in them. */
  overlays: Array<{ cls: string; text: string; inputs: Array<{ type: string; name: string; placeholder: string; label: string; options: string[] }>; buttons: string[] }>
}

/** Runs in the page (read-only): the visible buttons, and every visible dialog or chat layer with its fields. */
export const SNAPSHOT_SCRIPT = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
  const t = (e) => (e.textContent || '').replace(/\\s+/g, ' ').trim()
  const buttons = [...document.querySelectorAll('button, a[role=button], a')].filter(vis).map((e) => ({ id: e.id || '', text: t(e).slice(0, 60), disabled: Boolean(e.disabled) || e.getAttribute('aria-disabled') === 'true' })).filter((b) => b.text).slice(0, 60)
  const roots = [...document.querySelectorAll('[role=dialog], [class*=chatbot], [class*=Chatbot], [class*=modal], [class*=Modal], [class*=layer], [class*=Layer]')].filter(vis)
  const overlays = roots.filter((r) => !roots.some((o) => o !== r && o.contains(r))).slice(0, 4).map((r) => ({
    cls: String(r.className).slice(0, 80), text: t(r).slice(0, 900),
    inputs: [...r.querySelectorAll('input, textarea, select')].filter(vis).map((i) => ({ type: i.type || i.tagName.toLowerCase(), name: i.name || i.id || '', placeholder: i.placeholder || '', label: (i.labels && i.labels[0] ? t(i.labels[0]) : (i.getAttribute('aria-label') || '')), options: i.tagName === 'SELECT' ? [...i.options].map((o) => o.text) : [] })).slice(0, 12),
    buttons: [...r.querySelectorAll('button')].filter(vis).map(t).filter(Boolean).slice(0, 8)
  }))
  return { url: location.href, title: document.title, text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 3000), buttons, overlays }
})()`

export type JobPageState = 'ready' | 'already-applied' | 'company-site' | 'closed' | 'login-needed' | 'check' | 'unknown'
export interface JobPageReport { state: JobPageState; detail: string }

const CLOSED = /no longer accepting|job (has )?(expired|closed)|position (has been )?filled|this job is no longer/i
const APPLIED = /you have already applied|already applied|application (has been )?(sent|submitted)/i

/** What the job page offers before anything is pressed. Pure. */
export function classifyJobPage(s: PageSnapshot, signedIn: boolean): JobPageReport {
  if (detectChallenge({ url: s.url, title: s.title, text: s.text })) return { state: 'check', detail: 'Naukri is showing a check. Solve it in the window yourself, then open the job again.' }
  if (CLOSED.test(s.text)) return { state: 'closed', detail: 'This job is closed.' }
  const apply = s.buttons.find((b) => b.id === 'apply-button')
  if (APPLIED.test(s.text) || s.buttons.some((b) => /^applied$/i.test(b.text))) return { state: 'already-applied', detail: 'You have already applied to this job.' }
  if (!signedIn) return { state: 'login-needed', detail: 'You are not signed in to Naukri in this app. Sign in in the Naukri tab first.' }
  if (s.buttons.some((b) => b.id === 'company-site-button' || /apply on company site/i.test(b.text))) return { state: 'company-site', detail: 'This job applies on the company\'s own site, not through Naukri.' }
  if (apply && !apply.disabled) return { state: 'ready', detail: 'The Apply button is ready.' }
  return { state: 'unknown', detail: 'I could not find the Apply button on this page.' }
}

export type ApplyResultState = 'applied' | 'questions' | 'company-site' | 'check' | 'unknown'
export interface ApplyResult { state: ApplyResultState; detail: string; questions: Array<{ label: string; type: string; options: string[] }> }

const DONE = /applied successfully|successfully applied|application (has been )?(sent|submitted)|thank you for applying|you have applied/i

/** What Naukri shows after Apply was pressed: done, questions to answer (read, not answered), another site, a check, or something new (kept in the log). Pure. */
export function classifyAfterClick(s: PageSnapshot, leftNaukri: string | null): ApplyResult {
  if (leftNaukri) return { state: 'company-site', detail: `Naukri sent you to ${leftNaukri}.`, questions: [] }
  if (detectChallenge({ url: s.url, title: s.title, text: s.text })) return { state: 'check', detail: 'Naukri is showing a check. Solve it in the window yourself.', questions: [] }
  if (DONE.test(s.text) || s.buttons.some((b) => /^applied$/i.test(b.text))) return { state: 'applied', detail: 'Naukri says the application was sent.', questions: [] }
  const asking = s.overlays.filter((o) => o.inputs.length > 0 || /chatbot/i.test(o.cls))
  if (asking.length) return { state: 'questions', detail: 'Naukri is asking questions before it sends the application.', questions: asking.flatMap((o) => o.inputs.map((i) => ({ label: i.label || i.placeholder || i.name || 'question', type: i.type, options: i.options }))) }
  return { state: 'unknown', detail: `Naukri showed something I do not know yet: ${s.overlays[0]?.text.slice(0, 200) || s.text.slice(0, 200)}`, questions: [] }
}
