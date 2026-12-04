const TOP_KEY_RE = /^[A-Za-z0-9_.-]+:/
const MCP_SERVERS_RE = /^mcp_servers:\s*(?:\{\s*\}|null|~)?\s*(#.*)?$/
const PLATFORMS_RE = /^platforms:\s*(#.*)?$/

const escRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export interface HermesMcpEntry {
  key: string
  args: string[]
}

function renderHermesMcpEntry(key: string, args: string[], indent = '  '): string[] {
  return [
    `${indent}${key}:`,
    `${indent}  command: node`,
    `${indent}  args:`,
    ...args.map((a) => `${indent}    - ${JSON.stringify(a)}`)
  ]
}

function findTopSectionEnd(lines: string[], startIdx: number): number {
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (TOP_KEY_RE.test(lines[i]!)) return i
  }
  return lines.length
}

function stripStrayCosmicUnderPlatforms(lines: string[], _key: string): string[] {
  const platIdx = lines.findIndex((l) => PLATFORMS_RE.test(l))
  if (platIdx < 0) return lines
  const platEnd = findTopSectionEnd(lines, platIdx)
  const keyRe = /^(\s+)(cosmic_card[a-zA-Z0-9_]*):\s*(?:#.*)?$/
  const out = [...lines]
  for (let i = platIdx + 1; i < platEnd; ) {
    const curPlatEnd = findTopSectionEnd(out, platIdx)
    if (i >= curPlatEnd) break
    const m = keyRe.exec(out[i]!)
    if (!m) { i++; continue }
    const indentLen = m[1]!.length
    let end = curPlatEnd
    for (let j = i + 1; j < curPlatEnd; j++) {
      const l = out[j]!
      if (!l.trim() || l.trim().startsWith('#')) continue
      const lead = l.length - l.trimStart().length
      if (lead <= indentLen) { end = j; break }
    }
    const block = out.slice(i, end).join('\n')
    if (block.includes('cosmic-card-mcp.mjs')) {
      out.splice(i, end - i)
    } else {
      i = end
    }
  }
  return out
}

/** Inserts or updates `<key>:` inside the top-level `mcp_servers:` block of Hermes config.yaml (never under `platforms:`). */
export function upsertHermesMcpConfig(yamlText: string, key: string, args: string[]): string {
  let lines = yamlText ? yamlText.split(/\r?\n/) : []
  if (lines.length && lines[lines.length - 1] === '') lines.pop()
  lines = stripStrayCosmicUnderPlatforms(lines, key)

  const mcpIdx = lines.findIndex((l) => MCP_SERVERS_RE.test(l))
  if (mcpIdx < 0) {
    const platIdx = lines.findIndex((l) => PLATFORMS_RE.test(l))
    const block = ['mcp_servers:', ...renderHermesMcpEntry(key, args, '  ')]
    const out = platIdx >= 0
      ? [...lines.slice(0, platIdx), ...block, ...lines.slice(platIdx)]
      : [...lines, ...(lines.length ? [''] : []), ...block]
    return `${out.join('\n')}\n`
  }

  lines[mcpIdx] = 'mcp_servers:'
  const mcpEnd = findTopSectionEnd(lines, mcpIdx)
  const keyRe = new RegExp(`^(\\s+)${escRe(key)}:\\s*(?:#.*)?$`)

  for (let i = mcpIdx + 1; i < mcpEnd; i++) {
    const m = keyRe.exec(lines[i]!)
    if (!m) continue
    const indent = m[1]!
    let entryEnd = mcpEnd
    for (let j = i + 1; j < mcpEnd; j++) {
      const l = lines[j]!
      if (!l.trim() || l.trim().startsWith('#')) continue
      if (l.length - l.trimStart().length <= indent.length) { entryEnd = j; break }
    }
    const next = [...lines.slice(0, i), ...renderHermesMcpEntry(key, args, indent), ...lines.slice(entryEnd)]
    return `${next.join('\n')}\n`
  }

  let childIndent = '  '
  let insertAt = mcpIdx + 1
  for (let i = mcpIdx + 1; i < mcpEnd; i++) {
    const l = lines[i]!
    if (l.trim() && !l.trim().startsWith('#')) {
      if (insertAt === mcpIdx + 1) {
        const m = /^(\s+)/.exec(l)
        if (m) childIndent = m[1]!
      }
      insertAt = i + 1
    }
  }
  const next = [...lines.slice(0, insertAt), ...renderHermesMcpEntry(key, args, childIndent), ...lines.slice(insertAt)]
  return `${next.join('\n')}\n`
}

/** Extracts cosmic_card* entries from a Hermes config.yaml so profile re-sync preserves registered card MCPs. */
export function extractHermesCosmicMcpEntries(yamlText: string): HermesMcpEntry[] {
  const lines = yamlText.split(/\r?\n/)
  const mcpIdx = lines.findIndex((l) => MCP_SERVERS_RE.test(l))
  if (mcpIdx < 0) return []
  const mcpEnd = findTopSectionEnd(lines, mcpIdx)
  const out: HermesMcpEntry[] = []
  for (let i = mcpIdx + 1; i < mcpEnd; i++) {
    const m = /^(\s+)(cosmic_card[a-zA-Z0-9_]*):\s*(?:#.*)?$/.exec(lines[i]!)
    if (!m) continue
    const indentLen = m[1]!.length
    const args: string[] = []
    let inArgs = false
    for (let j = i + 1; j < mcpEnd; j++) {
      const l = lines[j]!
      if (!l.trim() || l.trim().startsWith('#')) continue
      const lead = l.length - l.trimStart().length
      if (lead <= indentLen) break
      if (/^\s+args:\s*$/.test(l)) { inArgs = true; continue }
      if (inArgs) {
        const item = /^\s+-\s+(.+)$/.exec(l)
        if (item) {
          const raw = item[1]!.trim()
          try { args.push(String(JSON.parse(raw))) } catch { args.push(raw.replace(/^['"]|['"]$/g, '')) }
        } else {
          inArgs = false
        }
      }
    }
    if (args.length > 0) out.push({ key: m[2]!, args })
  }
  return out
}

export function mergeHermesMcpEntries(yamlText: string, entries: HermesMcpEntry[]): string {
  let next = yamlText
  for (const e of entries) next = upsertHermesMcpConfig(next, e.key, e.args)
  return next
}

/** Strips // and /* * / comments and trailing commas outside string literals so JSONC parses cleanly. */
export function stripJsonc(raw: string): string {
  let out = ''
  let inStr = false
  let esc = false
  let i = 0
  while (i < raw.length) {
    const ch = raw[i]!
    const nx = raw[i + 1]
    if (inStr) {
      out += ch
      if (esc) esc = false
      else if (ch === '\\') esc = true
      else if (ch === '"') inStr = false
      i++
      continue
    }
    if (ch === '"') { inStr = true; out += ch; i++; continue }
    if (ch === '/' && nx === '/') { while (i < raw.length && raw[i] !== '\n') i++; continue }
    if (ch === '/' && nx === '*') { i += 2; while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i++; i += 2; continue }
    out += ch
    i++
  }
  return out.replace(/,\s*([}\]])/g, '$1')
}

export const OPENCODE_FREE_MODEL = 'opencode/deepseek-v4.1-flash-free'

/** Registers `cosmic-card` MCP and sets free default model (if unset) in OpenCode's opencode.jsonc. */
export function upsertOpencodeMcpConfig(rawJsonc: string, args: string[], serverKey = 'cosmic-card', defaultModel = OPENCODE_FREE_MODEL): string {
  let cfg: Record<string, unknown> = { $schema: 'https://opencode.ai/config.json' }
  if (rawJsonc.trim()) {
    try {
      const parsed = JSON.parse(stripJsonc(rawJsonc))
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) cfg = parsed as Record<string, unknown>
    } catch { /* fallback to fresh object */ }
  }
  if (typeof cfg.model !== 'string' || !cfg.model.trim()) {
    cfg.model = defaultModel
  }
  const mcp = cfg.mcp && typeof cfg.mcp === 'object' && !Array.isArray(cfg.mcp) ? (cfg.mcp as Record<string, unknown>) : {}
  mcp[serverKey] = {
    type: 'local',
    command: ['node', ...args],
    enabled: true
  }
  cfg.mcp = mcp
  return `${JSON.stringify(cfg, null, 2)}\n`
}

/** Upserts a stdio MCP server entry into mcpServers JSON configs (~/.gemini/antigravity/mcp_config.json or ~/.claude.json). */
export function upsertJsonMcpServer(rawJson: string, serverKey: string, command: string, args: string[]): string {
  let cfg: Record<string, unknown> = {}
  if (rawJson.trim()) {
    try {
      const parsed = JSON.parse(rawJson)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) cfg = parsed as Record<string, unknown>
    } catch { /* fallback */ }
  }
  const servers = cfg.mcpServers && typeof cfg.mcpServers === 'object' && !Array.isArray(cfg.mcpServers)
    ? (cfg.mcpServers as Record<string, unknown>) : {}
  servers[serverKey] = { command, args }
  cfg.mcpServers = servers
  return `${JSON.stringify(cfg, null, 2)}\n`
}
