import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

/** A stylesheet with its `@import './x.css'` lines replaced by the imported text, in order (the cascade the app gets). */
export function readCss(file: string): string {
  const text = readFileSync(file, 'utf8')
  return text.replace(/@import\s+'([^']+)';\n?/g, (_m, rel: string) => readCss(resolve(dirname(file), rel)))
}
