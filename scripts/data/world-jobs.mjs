// Jobs Scrapper. A workspace holds PROFILES (the levels of a job: "Level 1 – Intern and Fresher" ... "Level 6 – Manager and Director", plus "All levels"),
// a profile holds CARDS, and a card holds 20 or more WEBSITES (never one card per website). The same websites sit in every level's cards; a level's card shows only the jobs of that level
// (read from the title, see src/shared/system/job-levels.ts), newest first.
// Workspaces:
//   ai-and-tech-career-pages  the individual career pages of AI, big tech, MNC and startup companies (Greenhouse, Lever, Ashby, Workable, Recruitee and SmartRecruiters boards, each checked to exist with open jobs: scripts/data/ats-boards.json)
//   job-portals               India and global job portals (read where the portal allows it, opened as a link otherwise)
//   remote-jobs               remote job boards
//   sarkari-jobs              government jobs: official recruitment sites and the aggregators (scripts/data/world-sarkari.mjs)
// kind: 'api' | 'feed' | 'ats' | 'link' (not read: the `use` text says why). Edit this file or the data files, then: node scripts/add-board-sources.mjs --board=jobs
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SARKARI_GROUPS } from './world-sarkari.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const S = (rows) => rows.trim().split('\n').map((r) => { const [name, url, kind, ref, use] = r.split('|').map((x) => x.trim()); return { name, url, kind, ref, use } })
export const LEVELS = [
  ['Level 1 – Intern and Fresher', 'Internships, trainees, apprentices and new graduates.'], ['Level 2 – Junior', 'About 0 to 2 years: junior, associate and entry roles.'], ['Level 3 – Mid', 'About 2 to 5 years: the regular role with no seniority word.'],
  ['Level 4 – Senior', 'Senior roles, about 5 years and more.'], ['Level 5 – Lead and Staff', 'Lead, staff, principal and architect roles.'], ['Level 6 – Manager and Director', 'Managers of people, directors, heads and executives.']
]
/** Profiles for every level (and "All levels") with the same cards. */
const byLevel = (cards, allAbout) => [{ name: 'All levels', role: allAbout, cards }, ...LEVELS.map(([name, role]) => ({ name, role, cards }))]
/** Splits a list into cards of 20 to 29 websites (never a short last card): count = round(n / 25). */
export function evenSplit(list, target = 25) {
  const n = Math.max(1, Math.round(list.length / target)); const out = []; let at = 0
  for (let i = 0; i < n; i++) { const size = Math.floor((list.length - at) / (n - i)); out.push(list.slice(at, at + size)); at += size }
  return out
}

const boards = existsSync(join(HERE, 'ats-boards.json')) ? JSON.parse(readFileSync(join(HERE, 'ats-boards.json'), 'utf8')) : []
const HOST = { greenhouse: (s) => `https://boards.greenhouse.io/${s}`, lever: (s) => `https://jobs.lever.co/${s}`, ashby: (s) => `https://jobs.ashbyhq.com/${s}`, workable: (s) => `https://apply.workable.com/${s}`, recruitee: (s) => `https://${s}.recruitee.com`, smartrecruiters: (s) => `https://careers.smartrecruiters.com/${s}` }
const GROUPS = [['ai', 'AI companies'], ['bigtech', 'Big tech and MNC'], ['startup', 'Tech startups'], ['other', 'More tech companies']]
const key = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '')
function careerCards(taken) {
  // a company that has the name of a portal (ZipRecruiter, Monster, ...) is listed as "<name> Careers", so every website has its own name and folder
  const sites = (g) => boards.filter((b) => b.group === g).map((b) => ({ name: taken.has(key(b.name)) ? `${b.name} Careers` : b.name, url: HOST[b.ats](b.slug), kind: 'ats', ref: `${b.ats}:${b.slug}`, use: `Open roles at ${b.name} (${b.jobs} when checked), straight from its own career page` }))
  const lists = GROUPS.map(([g, label]) => [label, sites(g)]); const cards = []
  for (let i = lists.length - 1; i > 0; i--) if (lists[i][1].length < 20) { lists[i - 1][1].push(...lists[i][1]); lists.splice(i, 1) } // a short group joins the one before it
  let no = 1
  for (const [label, list] of lists) for (const chunk of evenSplit(list)) cards.push({ section: `${no++}. ${label}: ${chunk[0].name} to ${chunk.at(-1).name}`.slice(0, 80), sites: chunk })
  return cards
}

const remote = S(`
Remote OK | https://remoteok.com/ | api | remoteok | Remote jobs, newest first (official API)
Remotive | https://remotive.com/ | feed | https://remotive.com/remote-jobs/feed | Remote jobs by category (RSS; Remotive's robots.txt forbids its API)
We Work Remotely | https://weworkremotely.com/ | feed | weworkremotely | Remote jobs (RSS feed)
Himalayas | https://himalayas.app/jobs | api | himalayas | Remote jobs with pay and timezone (public API)
Jobicy | https://jobicy.com/ | api | jobicy | Remote jobs (public API)
Working Nomads | https://www.workingnomads.com/jobs | api | workingnomads | Remote jobs (public API)
Arbeitnow | https://www.arbeitnow.com/ | api | arbeitnow | Jobs in Europe, many remote (public API)
NoDesk | https://nodesk.co/remote-jobs/ | feed | https://nodesk.co/remote-jobs/index.xml | Remote jobs (RSS feed)
Jobspresso | https://jobspresso.co/ | feed | https://jobspresso.co/feed/ | Remote tech and marketing jobs (RSS feed)
Python.org Jobs | https://www.python.org/jobs/ | feed | https://www.python.org/jobs/feed/rss/ | Python jobs (RSS feed)
Lobsters Jobs | https://lobste.rs/t/job | feed | https://lobste.rs/t/job.rss | Jobs posted to Lobsters (RSS feed)
LaraJobs | https://larajobs.com/ | feed | https://larajobs.com/feed | Laravel and PHP remote/tech jobs (RSS feed)
Authentic Jobs | https://authenticjobs.com/ | feed | https://authenticjobs.com/feed/ | Design, product, and web engineering jobs (RSS feed)
WordPress Jobs | https://jobs.wordpress.net/ | feed | https://jobs.wordpress.net/feed/ | WordPress engineering and design jobs (RSS feed)
FOSS Jobs | https://www.fossjobs.net/ | feed | https://www.fossjobs.net/rss/all/ | Free and open-source software jobs (RSS feed)
Real Work From Anywhere | https://www.realworkfromanywhere.com/ | feed | https://www.realworkfromanywhere.com/rss.xml | Remote tech and engineering jobs (RSS feed)
We Work Remotely Full-Stack | https://weworkremotely.com/categories/remote-full-stack-programming-jobs | feed | https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss | Remote full-stack programming jobs (RSS feed)
We Work Remotely Back-End | https://weworkremotely.com/categories/remote-back-end-programming-jobs | feed | https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss | Remote back-end programming jobs (RSS feed)
CryptoJobsList | https://cryptojobslist.com/ | feed | https://cryptojobslist.com/rss | Web3, backend, and security engineering jobs (RSS feed)
Remote.co | https://remote.co/remote-jobs/ | link | blocked | Link only: the site does not answer automated requests
FlexJobs | https://www.flexjobs.com/ | link | login | Link only: listings need a paid account
JustRemote | https://justremote.co/ | link | blocked | Link only: no public feed
Pangian | https://pangian.com/ | link | blocked | Link only: no public feed
RemoteLeaf | https://remoteleaf.com/ | link | blocked | Link only: no public feed
Dynamite Jobs | https://dynamitejobs.com/ | link | blocked | Link only: no public feed
Virtual Vocations | https://www.virtualvocations.com/ | link | login | Link only: listings need an account
Jobgether | https://jobgether.com/ | link | blocked | Link only: no public feed
Skip The Drive | https://skipthedrive.com/ | link | blocked | Link only: no public feed
EU Remote Jobs | https://euremotejobs.com/ | link | blocked | Link only: no public feed
Remotees | https://remotees.com/ | link | blocked | Link only: no public feed
Remote Rocketship | https://www.remoterocketship.com/ | link | blocked | Link only: no public feed
Built In Remote | https://builtin.com/jobs/remote | link | blocked | Link only: shows a human check to automated requests
Wellfound Remote | https://wellfound.com/remote | link | blocked | Link only: answers automated requests with a challenge
`)
const india = S(`
Naukri | https://www.naukri.com/ | link | naukri | India's largest portal: needs your login, so it is read by the Naukri suite (Add Power), not here
Internshala | https://internshala.com/ | feed | internshala | Internships and fresher jobs in India (listing page)
foundit (Monster India) | https://www.foundit.in/ | link | blocked | Link only: shows a human check to automated requests
Shine | https://www.shine.com/ | link | blocked | Link only: shows a human check to automated requests
TimesJobs | https://www.timesjobs.com/ | link | blocked | Link only: no public feed
Apna | https://apna.co/jobs | link | login | Link only: needs a login
WorkIndia | https://www.workindia.in/ | link | blocked | Link only: no public feed
Hirect | https://www.hirect.in/ | link | login | Link only: needs a login
Instahyre | https://www.instahyre.com/ | link | login | Link only: needs a login
iimjobs | https://www.iimjobs.com/ | link | blocked | Link only: no public feed
Hirist | https://www.hirist.tech/ | link | blocked | Link only: no public feed
Cutshort | https://cutshort.io/ | link | login | Link only: needs a login
Freshersworld | https://www.freshersworld.com/ | link | blocked | Link only: no public feed
Indeed India | https://in.indeed.com/ | link | blocked | Link only: shows a human check to automated requests
LinkedIn Jobs India | https://www.linkedin.com/jobs/ | link | blocked | Link only: LinkedIn's robots.txt forbids all automated reading
Glassdoor India | https://www.glassdoor.co.in/Job/ | link | blocked | Link only: shows a human check to automated requests
Quikr Jobs | https://www.quikr.com/jobs | link | blocked | Link only: no public feed
Job Hai | https://jobhai.com/ | link | blocked | Link only: no public feed
Placement India | https://www.placementindia.com/ | link | blocked | Link only: no public feed
Naukri Campus | https://www.naukri.com/campus | link | login | Link only: needs a login
Unstop | https://unstop.com/jobs | link | blocked | Link only: no public feed
Internshala Jobs | https://internshala.com/jobs/ | link | blocked | Link only: the listing is read through the main Internshala entry
`)
const global = S(`
Hacker News: Who is hiring | https://news.ycombinator.com/jobs | api | hn-hiring | The monthly "Who is hiring?" thread (Hacker News API)
LinkedIn Jobs | https://www.linkedin.com/jobs/ | link | blocked | Link only: LinkedIn's robots.txt forbids all automated reading
Indeed | https://www.indeed.com/ | link | blocked | Link only: shows a human check to automated requests
Glassdoor | https://www.glassdoor.com/Job/ | link | blocked | Link only: shows a human check to automated requests
ZipRecruiter | https://www.ziprecruiter.com/ | link | blocked | Link only: shows a human check to automated requests
SimplyHired | https://www.simplyhired.com/ | link | blocked | Link only: no public feed
CareerBuilder | https://www.careerbuilder.com/ | link | blocked | Link only: no public feed
Dice | https://www.dice.com/ | link | blocked | Link only: no public feed
Wellfound | https://wellfound.com/jobs | link | blocked | Link only: answers automated requests with a challenge
Y Combinator: Work at a Startup | https://www.workatastartup.com/ | link | login | Link only: needs a login
Product Hunt Jobs | https://www.producthunt.com/jobs | link | blocked | Link only: not read
Built In | https://builtin.com/jobs | link | blocked | Link only: shows a human check to automated requests
Welcome to the Jungle | https://www.welcometothejungle.com/en/jobs | link | blocked | Link only: no public feed
Jooble | https://jooble.org/ | link | login | Link only: its API needs a key
Adzuna | https://www.adzuna.com/ | link | login | Link only: its API needs a key
Talent.com | https://www.talent.com/ | link | blocked | Link only: no public feed
Reed | https://www.reed.co.uk/ | link | login | Link only: its API needs a key
Totaljobs | https://www.totaljobs.com/ | link | blocked | Link only: no public feed
StepStone | https://www.stepstone.com/ | link | blocked | Link only: no public feed
Seek | https://www.seek.com.au/ | link | blocked | Link only: no public feed
Bayt | https://www.bayt.com/ | link | blocked | Link only: no public feed
Naukri Gulf | https://www.naukrigulf.com/ | link | blocked | Link only: no public feed
Monster | https://www.monster.com/ | link | blocked | Link only: shows a human check to automated requests
Otta | https://app.otta.com/ | link | login | Link only: needs a login
Levels.fyi Jobs | https://www.levels.fyi/jobs | link | blocked | Link only: no public feed
`)
const sarkari = SARKARI_GROUPS.map((g, i) => ({ section: `${i + 1}. ${g.title}`, sites: g.sites.map((s) => ({ name: s.name, url: s.url, kind: s.kind, ref: s.ref, use: s.kind === 'feed' ? `New posts of ${s.name} (RSS feed)` : `Link only: the official site of ${s.name}; open it for the latest notices` })) }))
const flat = (cards) => [...new Map(cards.flatMap((c) => c.sites).map((s) => [s.name, s])).values()]

// From the old collection (scripts/data/imported-old-collection.json): more portals, in cards of 20 or more websites. A name that is already used keeps its first entry.
const oldPortals = (() => { const f = join(HERE, 'imported-old-collection.json'); if (!existsSync(f)) return []; const used = new Set([...india, ...global, ...remote, ...flat(sarkari)].map((x) => key(x.name))); const rows = JSON.parse(readFileSync(f, 'utf8')).jobs.filter((x) => !used.has(key(x.name)) && used.add(key(x.name))).map((x) => ({ name: x.name, url: x.url, kind: x.kind, ref: x.ref, use: x.kind === 'feed' ? `New posts of ${x.name} (feed)` : `Link only: ${x.why}` })); const cards = []; for (let i = 0; i < rows.length; i += 26) cards.push(rows.slice(i, i + 26)); if (cards.length > 1 && cards.at(-1).length < 20) cards[cards.length - 2].push(...cards.pop()); return cards.map((sites, i) => ({ section: `${i + 3}. More portals ${i + 1}`, sites })) })()
const portalCards = [{ section: '1. India portals', sites: india }, { section: '2. Global portals', sites: global }, ...oldPortals]
const remoteCards = [{ section: '1. Remote job boards', sites: remote }]
const careerList = careerCards(new Set([...flat(portalCards), ...flat(remoteCards), ...flat(sarkari)].map((x) => key(x.name))))
export const JOB_WORKSPACES = [
  { key: 'ai-and-tech-career-pages', title: 'AI and Tech Career Pages', about: 'The individual career pages of AI, big tech, MNC and startup companies: every open role straight from the company, one request each. Pick a level to see that level\'s newest roles.', sites: flat(careerList), profiles: byLevel(careerList, 'Newest roles of every level, from the career pages.') },
  { key: 'job-portals', title: 'Job Portals', about: 'India and global job portals: together they publish hundreds of new jobs a day. Read where the portal allows it, opened as a link where it does not.', sites: flat(portalCards), profiles: byLevel(portalCards, 'Newest jobs of every level, from the portals.') },
  { key: 'remote-jobs', title: 'Remote Jobs', about: 'Boards that list only remote work, read through their public APIs and feeds.', sites: flat(remoteCards), profiles: byLevel(remoteCards, 'Newest remote jobs of every level.') },
  { key: 'sarkari-jobs', title: 'Sarkari Jobs (Government)', about: 'Official recruitment sites of the central and state governments, railways, banks, PSUs, defence and research bodies, and the aggregators that list them. Opened as links; the aggregators with a feed are read.', sites: flat(sarkari), profiles: [{ name: 'All government portals', role: 'Every Sarkari portal, in cards of 20 or more websites.', cards: sarkari }] }
]
