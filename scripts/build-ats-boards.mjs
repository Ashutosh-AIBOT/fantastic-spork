// Turns the verified boards (.scratch/ats-verified.jsonl, from verify-ats-boards.mjs) into scripts/data/ats-boards.json: one entry per company (its best board),
// with a group: ai | bigtech | startup | other. Run: node scripts/build-ats-boards.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const norm = (t) => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '')
const AI_NAMES = ['Anthropic', 'OpenAI', 'Databricks', 'Scale AI', 'Cohere', 'Mistral AI', 'Hugging Face', 'Weights and Biases', 'Anyscale', 'Together AI', 'Replicate', 'Runway', 'Stability AI', 'Midjourney', 'Character AI', 'Perplexity', 'Glean', 'Harvey', 'Sierra', 'Decagon', 'Cognition', 'Replit', 'Cursor', 'Cerebras', 'Groq', 'SambaNova', 'Graphcore', 'Lightmatter', 'Tenstorrent', 'Applied Intuition', 'Wayve', 'Skydio', 'Figure AI', 'Agility Robotics', '1X Technologies', 'Sanctuary AI', 'Physical Intelligence', 'Covariant', 'Dexterity', 'Intrinsic', 'DeepMind', 'Inflection AI', 'Adept', 'Imbue', 'Reka', 'Writer', 'Jasper', 'Copy.ai', 'Typeface', 'ElevenLabs', 'Synthesia', 'HeyGen', 'Descript', 'Suno', 'Pika', 'Luma AI', 'Black Forest Labs', 'Lamini', 'Modal', 'Baseten', 'Fireworks AI', 'Pinecone', 'Weaviate', 'Chroma', 'Qdrant', 'LangChain', 'LlamaIndex', 'Arize', 'Labelbox', 'Snorkel AI', 'Cleanlab', 'Uniphore', 'Haptik', 'Observe.AI', 'Nvidia', 'Anysphere', 'Mistral', 'Hugging', 'Samsara'].map(norm)
const extra = new Set(existsSync('scripts/data/ats-extra.txt') ? readFileSync('scripts/data/ats-extra.txt', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map(norm) : [])
const yc = existsSync('/tmp/claude-1000/harvest/yc.json') ? new Map(JSON.parse(readFileSync('/tmp/claude-1000/harvest/yc.json', 'utf8')).map((c) => [norm(c.name), c])) : new Map()
const isAiTag = (c) => [...(c.tags ?? []), ...(c.industries ?? []), c.subindustry ?? ''].some((t) => /\bAI\b|artificial intelligence|machine learning|generative|LLM|computer vision|robotics|deep learning|\bNLP\b/i.test(t))
const best = new Map()
const rank = { greenhouse: 6, lever: 5, ashby: 4, smartrecruiters: 3, workable: 2, recruitee: 1 }
for (const l of readFileSync('.scratch/ats-verified.jsonl', 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x))) {
  if (l.jobs <= 0) continue
  const k = norm(l.name); const cur = best.get(k)
  if (!cur || l.jobs > cur.jobs || (l.jobs === cur.jobs && rank[l.ats] > rank[cur.ats])) best.set(k, l)
}
const out = [...best.entries()].map(([k, l]) => {
  const c = yc.get(k)
  const group = AI_NAMES.includes(k) || (c && isAiTag(c)) ? 'ai' : extra.has(k) ? 'bigtech' : c ? 'startup' : 'other'
  const name = l.name === l.slug ? l.slug.replace(/(^|-)([a-z0-9])/g, (_m, a, b) => `${a ? ' ' : ''}${b.toUpperCase()}`) : l.name
  return { ats: l.ats, slug: l.slug, name, jobs: l.jobs, group }
}).sort((a, b) => a.name.localeCompare(b.name, 'en'))
writeFileSync('scripts/data/ats-boards.json', JSON.stringify(out) + '\n')
const g = {}; for (const o of out) g[o.group] = (g[o.group] ?? 0) + 1
console.log(out.length, 'companies with open jobs', g, 'open roles', out.reduce((n, o) => n + o.jobs, 0))
