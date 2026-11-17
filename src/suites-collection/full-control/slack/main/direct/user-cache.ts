// In-memory Slack user id -> display name cache, saved to slack-users-cache.json in the app data folder.

/** Global in-memory cache mapping Slack user IDs (e.g. U0C781CFVLK) to display names (e.g. Ashutosh). */
export const slackUserCache = new Map<string, string>()

let userCacheStorageDir: string | null = null

export function initSlackUserStore(dir: string): void {
  userCacheStorageDir = dir
  // Seed known workspace member IDs
  slackUserCache.set('U0C781CFVLK', 'Ashutosh')
  try {
    const fs = require('node:fs')
    const path = require('node:path')
    const cacheFile = path.join(dir, 'slack-users-cache.json')
    if (fs.existsSync(cacheFile)) {
      const data = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'))
      if (data && typeof data === 'object') {
        for (const [k, v] of Object.entries(data)) {
          if (typeof v === 'string' && v.trim()) {
            slackUserCache.set(k, v)
          }
        }
      }
    }
    saveSlackUserStore(dir)
  } catch {
    // ignore
  }
}

export function saveSlackUserStore(dir?: string): void {
  const targetDir = dir || userCacheStorageDir
  if (!targetDir) return
  try {
    const fs = require('node:fs')
    const path = require('node:path')
    const cacheFile = path.join(targetDir, 'slack-users-cache.json')
    const obj: Record<string, string> = {}
    for (const [k, v] of slackUserCache.entries()) {
      obj[k] = v
    }
    fs.writeFileSync(cacheFile, JSON.stringify(obj, null, 2), 'utf-8')
  } catch {
    // ignore
  }
}
