// Helpers shared by the data files of Trending, Events, Market and Country News (see add-board-sources.mjs).
// A feed row is kept only if scripts/probe-feeds.mjs found it alive (feeds-verified.json); PROBE=1 keeps every candidate so the probe can test it.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const PROBING = process.env.PROBE === '1'
const verified = existsSync(join(HERE, 'feeds-verified.json')) ? JSON.parse(readFileSync(join(HERE, 'feeds-verified.json'), 'utf8')) : {}
const keep = (r) => PROBING || r.kind !== 'feed' || verified[r.ref] === true
const origin = (u) => `${new URL(u).origin}/`
const cut = (rows) => rows.trim().split('\n').map((r) => r.trim()).filter(Boolean).map((r) => r.split('|').map((x) => x.trim()))

/** Feed rows: "Name | feed address". The website is the feed's own site. */
export const F = (rows) => cut(rows).map(([name, u]) => [name, u.replace(/^http:/, 'https:')]).map(([name, url]) => ({ name, url: origin(url), kind: 'feed', ref: url, use: `${name}: the latest posts (feed)` })).filter(keep)
/** Link rows: "Name | address | why it is a link". Never read. */
export const LK = (rows) => cut(rows).map(([name, url, why = 'open it in your browser']) => ({ name, url, kind: 'link', ref: 'blocked', use: `Link only: ${why}` }))
/** One API row read by a reader of src/All-Scrapping/shared-board-readers: ref is `gdelt:<query>`, `worldbank:<CC>:<indicator>`, `coin:<id>`, ... */
export const A = (name, url, ref, use, perDay) => ({ name, url, kind: 'api', ref, use, ...(perDay ? { perDay } : {}) })
export const card = (section, sites) => ({ section, sites: [...new Map(sites.map((s) => [s.name, s])).values()] })
const VARIANTS = ['', ' news', ' latest', ' today', ' update', ' report', ' analysis', ' this week', ' headlines', ' explained', ' outlook', ' crisis', ' record', ' warning', ' 2026', ' official', ' experts', ' data', ' trend', ' impact']
/** A card never has fewer than `min` websites: when feeds were lost, GDELT searches of the subject are added (the subject is the profile, or the given base). */
export const pad = (sites, base, min = 10) => { const out = [...sites]; for (const v of VARIANTS) { if (out.length >= min) break; out.push(...G([`${base}${v}`], (q) => `${q}: news`)) } return [...new Map(out.map((s) => [s.name, s])).values()] }
export const profile = (name, role, cards, base = name) => ({ name, role, cards: cards.map((c) => ({ ...c, sites: pad(c.sites, base) })) })
export const workspace = (key, title, about, profiles) => ({ key, title, about, sites: [...new Map(profiles.flatMap((p) => p.cards.flatMap((c) => c.sites)).map((s) => [s.name, s])).values()], profiles })
/** GDELT news rows for one subject: one row for each query ("India crime", "India murder", ...), each an English news search. */
export const G = (queries, label = (q) => `${q}: news`) => queries.map((q) => A(label(q), 'https://www.gdeltproject.org/', `gdelt:${q}`, `English news articles about "${q}", newest first (GDELT)`, 3))
