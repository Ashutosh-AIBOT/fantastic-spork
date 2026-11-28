import type { Gateway } from './client'

export type Fetch = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>
const NAME = /^[A-Za-z0-9._-]{1,100}$/
const need = (v: unknown, what: string): string => { const s = String(v ?? '').trim(); if (!NAME.test(s)) throw new Error(`${what} is missing or not valid.`); return s }
const clip = (v: unknown, n: number): string => String(v ?? '').slice(0, n)
const num = (v: unknown): number => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 10_000_000) throw new Error('number is not valid.'); return n }

/** A read-only GitHub gateway built into the app: api.github.com over https only, five read actions, inputs checked, answers cut to short plain records. The token is read only to build the request header and never returned or logged. */
export function githubGateway(token: () => string | null, f: Fetch = (u, i) => fetch(u, i)): Gateway {
  const get = async (path: string): Promise<unknown> => {
    const t = token(); if (!t) throw new Error('No GitHub token is saved. Add it on the Connectors page.')
    const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 15_000)
    try {
      const r = await f(`https://api.github.com${path}`, { headers: { authorization: `Bearer ${t}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'CosmicBrowser-Toolbox' }, signal: ac.signal })
      if (r.status === 401) throw new Error('GitHub refused the token (401). Check it on the Connectors page.')
      if (r.status === 404) throw new Error('GitHub answered 404: not found, or the token has no access to it.')
      if (!r.ok) throw new Error(`GitHub answered ${r.status}.`)
      return await r.json()
    } finally { clearTimeout(timer) }
  }
  const list = (v: unknown): Array<Record<string, unknown>> => (Array.isArray(v) ? (v as Array<Record<string, unknown>>) : []).slice(0, 20)
  return {
    async call(provider, op, input) {
      if (provider !== 'github') throw new Error('Only github is available.')
      const repo = (): string => `${need(input.owner, 'owner')}/${need(input.repo, 'repo')}`
      switch (op) {
        case 'list_issues': return list(await get(`/repos/${repo()}/issues?state=open&per_page=20`)).filter((i) => !i.pull_request).map((i) => ({ number: i.number, title: clip(i.title, 200), state: i.state, url: i.html_url, updated: i.updated_at }))
        case 'get_issue': { const i = (await get(`/repos/${repo()}/issues/${num(input.number)}`)) as Record<string, unknown>; return { number: i.number, title: clip(i.title, 200), state: i.state, body: clip(i.body, 1500), url: i.html_url, comments: i.comments } }
        case 'list_pull_requests': return list(await get(`/repos/${repo()}/pulls?state=open&per_page=20`)).map((p) => ({ number: p.number, title: clip(p.title, 200), state: p.state, url: p.html_url, updated: p.updated_at }))
        case 'get_file': {
          const path = String(input.path ?? '').trim(); if (!path || path.length > 300 || path.includes('..') || path.startsWith('/')) throw new Error('path is not valid.')
          const r = (await get(`/repos/${repo()}/contents/${path.split('/').map(encodeURIComponent).join('/')}`)) as { content?: string; encoding?: string; size?: number; html_url?: string }
          if (r.encoding !== 'base64' || typeof r.content !== 'string') throw new Error('That path is not a file.')
          return { path, size: r.size, url: r.html_url, text: clip(Buffer.from(r.content, 'base64').toString('utf8'), 8000) }
        }
        case 'search_repositories': { const q = String(input.query ?? '').trim().slice(0, 200); if (!q) throw new Error('query is missing.'); const r = (await get(`/search/repositories?per_page=10&q=${encodeURIComponent(q)}`)) as { items?: unknown }; return list(r.items).map((x) => ({ name: x.full_name, description: clip(x.description, 200), stars: x.stargazers_count, url: x.html_url })) }
        default: throw new Error('That action is not available.')
      }
    }
  }
}
