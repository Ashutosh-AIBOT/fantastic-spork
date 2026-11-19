// One-time fix at start-up: rewrites the seeded user id in stored channel history files to its display name.

export function normalizeHistoricalDeltaUsers(dashboardRoot: string): void {
  try {
    const fs = require('node:fs')
    const path = require('node:path')
    const channelsDir = path.join(dashboardRoot, 'channels')
    if (!fs.existsSync(channelsDir)) return

    const walk = (d: string): string[] => {
      let results: string[] = []
      const list = fs.readdirSync(d)
      for (const file of list) {
        const full = path.join(d, file)
        const stat = fs.statSync(full)
        if (stat.isDirectory()) {
          results = results.concat(walk(full))
        } else if (file.endsWith('.json')) {
          results.push(full)
        }
      }
      return results
    }

    const files = walk(channelsDir)
    for (const f of files) {
      try {
        const content = fs.readFileSync(f, 'utf-8')
        if (content.includes('U0C781CFVLK')) {
          const parsed = JSON.parse(content)
          let modified = false
          if (Array.isArray(parsed.messages)) {
            for (const m of parsed.messages) {
              if (m.user === 'U0C781CFVLK') {
                m.user = 'Ashutosh'
                modified = true
              }
            }
          }
          if (modified) {
            fs.writeFileSync(f, JSON.stringify(parsed, null, 2), 'utf-8')
          }
        }
      } catch {
        // ignore individual file errors
      }
    }
  } catch {
    // ignore
  }
}
