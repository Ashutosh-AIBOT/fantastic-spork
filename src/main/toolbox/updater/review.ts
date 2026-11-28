import type { CheckReport, ReviewCard } from './types'
/** The plain-language card shown to the owner: low = all pass and nothing new, medium = new packages or warnings, high = any failure or a licence change. */
export function buildReview(r: CheckReport, name: string): ReviewCard {
  const newDependencies = r.lockfileDiff.added
  const risk: ReviewCard['risk'] = !r.ok || r.licenseChanged ? 'high' : newDependencies.length || r.lockfileDiff.changed.length || r.items.some((i) => i.status === 'warn') ? 'medium' : 'low'
  const fails = r.items.filter((i) => i.status === 'fail').map((i) => i.id); const warns = r.items.filter((i) => i.status === 'warn').map((i) => i.id)
  const summary = risk === 'high' ? `${name}: do not approve yet. ${fails.length ? `Failed: ${fails.join(', ')}. ` : ''}${r.licenseChanged ? 'The licence changed. ' : ''}` : risk === 'medium' ? `${name}: ${newDependencies.length} new package(s)${warns.length ? `, warnings: ${warns.join(', ')}` : ''}. Read before approving.` : `${name}: all checks pass and nothing new was added.`
  return { risk, summary: summary.trim(), newDependencies, needsLicenseConfirm: r.licenseChanged }
}
