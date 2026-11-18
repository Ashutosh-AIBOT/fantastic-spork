import type { ApplicantProfile, FillPlan, FillRule, FormField } from './types'

const FROM_PROFILE = (p: ApplicantProfile, from: FillRule['from'], coverNote: string): string => {
  if (typeof from === 'object') return p.answers[from.answer] ?? ''
  if (from === 'coverNote') return coverNote
  if (from === 'linkedin' || from === 'github' || from === 'portfolio') return p.links[from] ?? ''
  return p[from]
}

/**
 * Decide what goes into each field of an application form, before anything is typed. A field with no matching rule or no value is a blocker
 * if it is required (the person is told what to add), and is simply left empty if it is optional. File fields (the resume) are never filled by text.
 */
export function planFill(fields: readonly FormField[], profile: ApplicantProfile, rules: readonly FillRule[], coverNote = ''): FillPlan {
  const plan: FillPlan = { fills: [], blockers: [] }
  for (const f of fields) {
    if (f.type === 'file') { if (f.required) plan.blockers.push({ fieldId: f.id, label: f.label, reason: 'Attach your resume yourself; the app never uploads files for you.' }); continue }
    const rule = rules.find((r) => r.match.test(f.label) || r.match.test(f.name))
    const value = rule ? FROM_PROFILE(profile, rule.from, coverNote).trim() : ''
    if (value) {
      const fits = f.type !== 'select' || !f.options || f.options.some((o) => o.toLowerCase() === value.toLowerCase())
      if (fits) { plan.fills.push({ fieldId: f.id, label: f.label, value, source: typeof rule!.from === 'object' ? `answer: ${rule!.from.answer}` : String(rule!.from) }); continue }
      if (f.required) { plan.blockers.push({ fieldId: f.id, label: f.label, reason: `"${value}" is not one of the choices.` }); continue }
    }
    if (f.required) plan.blockers.push({ fieldId: f.id, label: f.label, reason: rule ? 'Your profile has no value for this yet.' : 'The app does not know this question; answer it yourself.' })
  }
  return plan
}
