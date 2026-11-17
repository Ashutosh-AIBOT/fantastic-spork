import { validateManifest } from '../suites'
import {
  FULL_CONTROL_REQUIRED, SLOT_TIER, SUITE_GROUPS, SUITE_PROVIDES, SUITE_SLOTS, SUITE_TIERS,
  type CardDescriptor, type CollectionRegistry, type SuiteDescriptor
} from './types'

const SEMVER = /^\d+\.\d+\.\d+$/
const CARD_NAME = /^[a-z][a-z0-9-]{1,31}$/
const SUITE_NAME = new RegExp(`^(${SUITE_GROUPS.join('|')})/[a-z][a-z0-9-]{1,31}$`)
const POWER = new RegExp(`^(${SUITE_GROUPS.join('|')})/([a-z][a-z0-9-]{1,31}|\\*)$`)

/** Every problem with a suite.json, in plain words. Empty array = valid. */
export function validateSuiteDescriptor(d: SuiteDescriptor): string[] {
  if (!d || typeof d !== 'object') return ['suite.json is not an object.']
  const noSite = d.group === 'automation-flows' && (d.urlPatterns ?? []).length === 0
  const base = validateManifest({
    id: d.id, name: d.name, icon: d.icon,
    urlPatterns: noSite ? [{ host: 'example.com' }] : d.urlPatterns
  })
  const errors = [...base]
  if (!SUITE_GROUPS.includes(d.group)) errors.push(`group must be one of: ${SUITE_GROUPS.join(', ')}.`)
  if (!SEMVER.test(d.version ?? '')) errors.push('version must look like 1.0.0.')
  if (typeof d.needsLogin !== 'boolean') errors.push('needsLogin must be true or false.')
  if (!Array.isArray(d.permissions)) errors.push('permissions must be a list.')
  const provides = Array.isArray(d.provides) ? d.provides : []
  for (const p of provides) if (!SUITE_PROVIDES.includes(p)) errors.push(`provides "${p}" is not known.`)
  if (d.group === 'full-control') {
    for (const need of FULL_CONTROL_REQUIRED) {
      if (!provides.includes(need)) errors.push(`a full-control suite must provide "${need}".`)
    }
  }
  errors.push(...validateTier(d))
  return errors
}

/** Problems with `tier`, `modules` and `slots`. A suite that declares none of them is fine. */
function validateTier(d: SuiteDescriptor): string[] {
  const errors: string[] = []
  const modules = d.modules ?? {}
  if (d.tier !== undefined && !SUITE_TIERS.includes(d.tier)) errors.push('tier must be a number from 0 to 4.')
  for (const [name, path] of Object.entries(modules)) {
    if (typeof path !== 'string' || !path || path.startsWith('/') || path.includes('..')) errors.push(`module "${name}" must be a path inside the suite folder.`)
  }
  for (const [slot, how] of Object.entries(d.slots ?? {})) {
    if (!SUITE_SLOTS.includes(slot as never)) errors.push(`slot "${slot}" is not known.`)
    else if (how !== 'generic') errors.push(`slot "${slot}" can only be set to "generic".`)
  }
  if (d.tier !== undefined && d.tier >= SLOT_TIER) {
    for (const slot of SUITE_SLOTS) {
      if (!modules[`slot.${slot}`] && d.slots?.[slot] !== 'generic') {
        errors.push(`a tier ${SLOT_TIER}+ suite must supply slot "${slot}" (module "slot.${slot}") or mark it "generic".`)
      }
    }
  }
  return errors
}

export function validateCardDescriptor(d: CardDescriptor): string[] {
  if (!d || typeof d !== 'object') return ['card.json is not an object.']
  const errors: string[] = []
  if (!CARD_NAME.test(d.id ?? '')) errors.push('id must be 2-32 characters: lower-case letters, digits and dashes.')
  if (!d.name || d.name.length > 40) errors.push('name is required and at most 40 characters.')
  if (!d.icon) errors.push('icon is required.')
  if (!SEMVER.test(d.version ?? '')) errors.push('version must look like 1.0.0.')
  errors.push(...validatePresets(d))
  if (!d.agent?.name) errors.push('agent.name is required.')
  for (const p of d.powers?.allowed ?? []) {
    if (!POWER.test(p)) errors.push(`powers.allowed "${p}" must be "group/folder" or "group/*".`)
  }
  return errors
}

function validatePresets(d: CardDescriptor): string[] {
  if (!Array.isArray(d.presets) || d.presets.length === 0) return ['presets needs at least one preset (it may have no tabs).']
  const errors: string[] = []
  const ids = new Set<string>()
  for (const p of d.presets) {
    if (!p?.id || !p.label) errors.push('every preset needs an id and a label.')
    if (ids.has(p?.id)) errors.push(`preset "${p.id}" is listed twice.`)
    ids.add(p?.id)
    const tabIds = new Set<string>()
    for (const t of p?.tabs ?? []) {
      if (!t.id || !t.name) errors.push(`preset "${p.id}" has a tab without id or name.`)
      if (tabIds.has(t.id)) errors.push(`preset "${p.id}" repeats tab "${t.id}".`)
      tabIds.add(t.id)
      if (t.type === 'link' && !/^https:\/\//.test(t.url ?? '')) errors.push(`preset "${p.id}" tab "${t.id}" needs an https url.`)
      if (t.type === 'app' && !t.appId) errors.push(`preset "${p.id}" tab "${t.id}" needs an appId.`)
    }
  }
  if (!ids.has(d.defaultPreset)) errors.push(`defaultPreset "${d.defaultPreset}" is not one of the presets.`)
  return errors
}

export function validateRegistry(r: CollectionRegistry): string[] {
  if (!r || !Array.isArray(r.cards) || !Array.isArray(r.suites)) return ['registry.json needs "cards" and "suites" lists.']
  const errors: string[] = []
  const seen = new Set<string>()
  for (const c of r.cards) {
    if (!CARD_NAME.test(c)) errors.push(`card "${c}" is not a valid folder name.`)
    if (seen.has(`c:${c}`)) errors.push(`card "${c}" is listed twice.`)
    seen.add(`c:${c}`)
  }
  for (const s of r.suites) {
    if (!SUITE_NAME.test(s)) errors.push(`suite "${s}" must look like "full-control/slack".`)
    if (seen.has(`s:${s}`)) errors.push(`suite "${s}" is listed twice.`)
    seen.add(`s:${s}`)
  }
  return errors
}

/** Does a card's `powers.allowed` permit this suite name? */
export function cardAllowsSuite(card: CardDescriptor, suiteName: string): boolean {
  const group = suiteName.split('/')[0]
  return card.powers.allowed.some((p) => p === suiteName || p === `${group}/*`)
}
