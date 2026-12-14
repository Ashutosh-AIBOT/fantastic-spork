import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * The built-in cards, profiles and countries (about 6 MB) live in resources/seed/*.json. They are read only when a
 * store must fill an empty or incomplete table, and dropped right after, so a normal start neither parses them nor
 * keeps them in memory.
 */
export type SeedName = 'cards' | 'profiles' | 'countries'

function seedFile(name: SeedName): string {
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath
  const roots = [
    join(__dirname, '..', '..', 'resources'), // the built app (out/main) and the package (app.asar/out/main)
    join(process.cwd(), 'resources'), // tests and scripts run from the project folder
    resourcesPath ? join(resourcesPath, 'app.asar.unpacked', 'resources') : ''
  ].filter(Boolean)
  const files = roots.map((root) => join(root, 'seed', `${name}.json`))
  return files.find((file) => existsSync(file)) ?? files[0]!
}

export function readSeed<T>(name: SeedName): T[] {
  return JSON.parse(readFileSync(seedFile(name), 'utf8')) as T[]
}
