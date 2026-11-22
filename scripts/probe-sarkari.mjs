// Checks that each Sarkari portal answers (one request each, 12 s limit): node scripts/probe-sarkari.mjs -> .scratch/sarkari-probe.json { url: status|"dns"|"timeout" }
import { writeFileSync } from 'node:fs'
import { SARKARI_GROUPS } from './data/world-sarkari.mjs'
const urls = [...new Set(SARKARI_GROUPS.flatMap((g) => g.sites.map((s) => s.url)))]
const res = {}; let i = 0
async function worker() { while (i < urls.length) { const u = urls[i++]
  try { const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'CosmicBrowserResearch/1.0 (reachability check)' }, signal: AbortSignal.timeout(12000) }); res[u] = r.status }
  catch (e) { res[u] = /timeout|abort/i.test(String(e)) ? 'timeout' : /ENOTFOUND|EAI_AGAIN/.test(String(e.cause ?? e)) ? 'dns' : 'error:' + (e.cause?.code ?? e.name) } } }
await Promise.all(Array.from({ length: 8 }, worker))
writeFileSync('.scratch/sarkari-probe.json', JSON.stringify(res, null, 1))
const c = {}; for (const v of Object.values(res)) c[v] = (c[v] ?? 0) + 1
console.log(c)
