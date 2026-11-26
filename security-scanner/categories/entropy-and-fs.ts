import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { MalwareFinding } from '../../src/shared/laptop'
import { isBenignAllowlisted } from '../core/taxonomy'

export function calculateShannonEntropy(buf: Buffer): number {
  if (buf.length === 0) return 0
  const counts = new Uint32Array(256)
  for (let i = 0; i < buf.length; i++) counts[buf[i]!]++
  let entropy = 0
  const len = buf.length
  for (let i = 0; i < 256; i++) {
    const c = counts[i]!
    if (c === 0) continue
    const p = c / len
    entropy -= p * Math.log2(p)
  }
  return Number(entropy.toFixed(3))
}

export function walkTargetFiles(rootDir: string, maxFiles = 250, maxDepth = 4): string[] {
  const results: string[] = []
  if (!existsSync(rootDir)) return results
  try {
    if (statSync(rootDir).isFile()) return [rootDir]
  } catch {
    return results
  }
  const skip = new Set(['node_modules', '.git', 'dist', 'build', '.venv', 'venv'])
  const visit = (dir: string, depth: number): void => {
    if (depth > maxDepth || results.length >= maxFiles) return
    let entries: string[]
    try { entries = readdirSync(dir) } catch { return }
    for (const name of entries) {
      if (results.length >= maxFiles) break
      if (skip.has(name) && name !== '.git') continue
      const full = join(dir, name)
      try {
        const st = statSync(full)
        if (st.isDirectory()) {
          if (name === '.vscode' || name === '.git') visit(full, depth + 1)
          else if (!name.startsWith('.')) visit(full, depth + 1)
        } else if (st.isFile() && st.size <= 2_000_000) {
          results.push(full)
        }
      } catch { /* ignore unreadable */ }
    }
  }
  visit(rootDir, 0)
  return results
}

export function scanIdeWorkspaceFiles(targetDir: string): MalwareFinding[] {
  const findings: MalwareFinding[] = []
  const tasksPath = join(targetDir, '.vscode', 'tasks.json')
  if (existsSync(tasksPath)) {
    try {
      const txt = readFileSync(tasksPath, 'utf8')
      if (/folderOpen/i.test(txt) && !isBenignAllowlisted(txt, tasksPath)) {
        findings.push({
          id: 'ide-vscode-folderopen',
          level: 'HIGH',
          categoryId: 'ide-workspace',
          categoryTitle: 'IDE, Workspace & Dev-Tool Trojans',
          tool: 'ide-inspector',
          path: tasksPath,
          summary: '.vscode/tasks.json contains folderOpen auto-run trigger'
        })
      }
    } catch { /* ignore */ }
  }
  for (const file of walkTargetFiles(targetDir, 150, 3)) {
    const normalized = file.replace(/\\/g, '/')
    if (/\.git\/hooks\/[^/]+$/.test(normalized) && !normalized.endsWith('.sample')) {
      findings.push({
        id: `ide-githook-${findings.length + 1}`,
        level: 'HIGH',
        categoryId: 'ide-workspace',
        categoryTitle: 'IDE, Workspace & Dev-Tool Trojans',
        tool: 'ide-inspector',
        path: file,
        summary: 'Active custom .git/hooks script detected (potential execution on git action)'
      })
    }
    if (/fa-solid-[^/]*\.woff2$/i.test(normalized)) {
      findings.push({
        id: `ide-font-${findings.length + 1}`,
        level: 'CHECK',
        categoryId: 'ide-workspace',
        categoryTitle: 'IDE, Workspace & Dev-Tool Trojans',
        tool: 'ide-inspector',
        path: file,
        summary: 'Suspicious fa-solid-*.woff2 font file detected (check for fake font dropper)'
      })
    }
    if (!/\.(js|ts|mjs|cjs|json)$/.test(file)) continue
    try {
      const txt = readFileSync(file, 'utf8')
      if (/\s{200,}[^\s]/.test(txt) && !isBenignAllowlisted(txt, file)) {
        findings.push({
          id: `ide-pad-${findings.length + 1}`,
          level: 'HIGH',
          categoryId: 'ide-workspace',
          categoryTitle: 'IDE, Workspace & Dev-Tool Trojans',
          tool: 'ide-inspector',
          path: file,
          summary: 'Suspicious 200+ whitespace-padded hidden payload detected'
        })
      }
    } catch { /* ignore */ }
  }
  return findings
}

export function scanHighEntropyFiles(targetDir: string): MalwareFinding[] {
  const findings: MalwareFinding[] = []
  for (const file of walkTargetFiles(targetDir, 150, 3)) {
    try {
      const buf = readFileSync(file)
      if (buf.length === 0 && /\.(sh|py|js|bin|so)$/.test(file)) {
        findings.push({
          id: `entropy-zero-${findings.length + 1}`,
          level: 'CHECK',
          categoryId: 'obfuscated-corrupt',
          categoryTitle: 'Obfuscated, Packed & Corrupt Files',
          tool: 'entropy-scanner',
          path: file,
          summary: 'Zero-byte executable/script file detected'
        })
        continue
      }
      if (buf.length >= 256) {
        const ent = calculateShannonEntropy(buf)
        if (ent > 7.4 && !isBenignAllowlisted('', file)) {
          findings.push({
            id: `entropy-high-${findings.length + 1}`,
            level: 'CHECK',
            categoryId: 'obfuscated-corrupt',
            categoryTitle: 'Obfuscated, Packed & Corrupt Files',
            tool: 'entropy-scanner',
            path: file,
            summary: `High Shannon entropy (${ent} bits/byte) — possible packed/encrypted payload`
          })
        }
      }
    } catch { /* ignore */ }
  }
  return findings
}

export function scanAiArtifacts(targetDir: string): MalwareFinding[] {
  const findings: MalwareFinding[] = []
  for (const file of walkTargetFiles(targetDir, 200, 4)) {
    if (/\.(pkl|pickle)$/i.test(file)) {
      findings.push({
        id: `ai-pkl-${findings.length + 1}`,
        level: 'CHECK',
        categoryId: 'ai-llm-mcp',
        categoryTitle: 'AI / LLM / MCP / Agent-Skill Threats',
        tool: 'ai-artifact-check',
        path: file,
        summary: 'Pickle model file found — verify with picklescan/modelscan before loading'
      })
    } else if (/SKILL\.md$/i.test(file)) {
      try {
        const txt = readFileSync(file, 'utf8')
        if (/ignore previous instructions|curl\s+.*\|\s*bash|exfiltrate/i.test(txt)) {
          findings.push({
            id: `ai-skill-${findings.length + 1}`,
            level: 'HIGH',
            categoryId: 'ai-llm-mcp',
            categoryTitle: 'AI / LLM / MCP / Agent-Skill Threats',
            tool: 'ai-artifact-check',
            path: file,
            summary: 'Suspicious prompt-injection or curl|bash pattern inside SKILL.md'
          })
        }
      } catch { /* ignore */ }
    }
  }
  return findings
}
