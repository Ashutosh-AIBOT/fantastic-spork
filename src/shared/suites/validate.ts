import { SUITE_CAPABILITIES, SUITE_LOGIN_KINDS, type SiteSuiteManifest } from './types'

const ID = /^[a-z][a-z0-9-]{1,31}$/
const HOST = /^(\*\.)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/
const COLOR = /^#[0-9a-fA-F]{6}$/
const COMMAND = /^[a-z][a-z0-9-]{0,31}$/

/** Every problem with a manifest, in plain words. Empty array = valid. */
export function validateManifest(m: SiteSuiteManifest): string[] {
  const errors: string[] = []
  if (!m || typeof m !== 'object') return ['The manifest is not an object.']
  if (!ID.test(m.id ?? '')) errors.push('id must be 2-32 characters: lower-case letters, digits and dashes, starting with a letter.')
  if (!m.name || m.name.length > 40) errors.push('name is required and at most 40 characters.')
  if (!m.icon || [...m.icon].length > 8) errors.push('icon is required (one emoji or short symbol).')
  if (m.shortName !== undefined && (!m.shortName || m.shortName.length > 40)) errors.push('shortName must be 1-40 characters when given.')
  if (m.accent !== undefined && !COLOR.test(m.accent)) errors.push('accent must be a colour like "#25d366".')
  if (!Array.isArray(m.urlPatterns) || m.urlPatterns.length === 0) {
    errors.push('urlPatterns needs at least one pattern.')
  } else if (m.urlPatterns.length > 10) {
    errors.push('urlPatterns allows at most 10 patterns.')
  } else {
    m.urlPatterns.forEach((p, i) => {
      if (!p || !HOST.test(p.host ?? '')) {
        errors.push(`urlPatterns[${i}].host must be a host like "app.example.com" or "*.example.com" (no scheme, port or path).`)
      } else if (p.host.startsWith('*.') && p.host.split('.').length < 3) {
        errors.push(`urlPatterns[${i}].host "${p.host}" is too broad; a wildcard needs a full domain such as "*.example.com".`)
      }
      if (p?.pathPrefix !== undefined && !/^\/[\w./-]*$/.test(p.pathPrefix)) {
        errors.push(`urlPatterns[${i}].pathPrefix must start with "/" and contain only path characters.`)
      }
    })
  }
  for (const c of m.capabilities ?? []) {
    if (!SUITE_CAPABILITIES.includes(c)) errors.push(`capability "${c}" is not known (use: ${SUITE_CAPABILITIES.join(', ')}).`)
  }
  for (const c of m.commands ?? []) {
    if (!COMMAND.test(c?.name ?? '')) errors.push(`command name "${c?.name}" must be lower-case letters, digits and dashes.`)
    if (!c?.description) errors.push(`command "${c?.name}" needs a description.`)
  }
  if (m.sessionScope !== undefined && m.sessionScope !== 'profile' && m.sessionScope !== 'card') {
    errors.push('sessionScope must be "profile" or "card".')
  }
  if (m.homeUrl !== undefined && !/^https:\/\/\S+$/.test(m.homeUrl)) errors.push('homeUrl must be an https URL.')
  if (m.background !== undefined && !COLOR.test(m.background)) errors.push('background must be a colour like "#111b21".')
  if (m.hasWorkspaces !== undefined && typeof m.hasWorkspaces !== 'boolean') errors.push('hasWorkspaces must be true or false.')
  if (m.workspaceApi !== undefined && typeof m.workspaceApi !== 'boolean') errors.push('workspaceApi must be true or false.')
  if (m.loginKind !== undefined && !SUITE_LOGIN_KINDS.includes(m.loginKind)) {
    errors.push(`loginKind must be one of: ${SUITE_LOGIN_KINDS.join(', ')}.`)
  }
  return errors
}
