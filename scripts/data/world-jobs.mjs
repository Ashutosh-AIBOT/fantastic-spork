// Jobs Scrapper: workspaces (kinds of job sources), each with the websites (profiles) it reads. Every website has two cards:
//   "Latest jobs": what it publishes now, newest first (read by an API, a feed or its own reader), and
//   "Website and links": its pages (home, search, careers) as links, so you can open them. A page that forbids automated reading, or needs a login, is a link only, with the reason.
// kind: 'api' | 'feed' | 'ats' (a company's own board through Greenhouse, Lever or Ashby) | 'link' (not read). `reader` names a ready-made reader in jobs-scrapper/sites.
// Checked with one polite request each (2026-11-22); only public, robots-friendly sources are read. Edit this file, then: node scripts/add-board-sources.mjs --board=jobs
const S = (rows) => rows.trim().split('\n').map((r) => { const [name, url, kind, ref, use] = r.split('|').map((x) => x.trim()); return { name, url, kind, ref, use } })

export const JOB_WORKSPACES = [
  { key: 'remote-job-boards', title: 'Remote Job Boards', about: 'Boards that list only remote work, read through their public APIs and feeds.', sites: S(`
Remote OK | https://remoteok.com/ | api | remoteok | Remote jobs, newest first (official API)
Remotive | https://remotive.com/ | feed | https://remotive.com/remote-jobs/feed | Remote jobs by category (RSS feed; Remotive's robots.txt forbids its API)
We Work Remotely | https://weworkremotely.com/ | feed | weworkremotely | Remote jobs (RSS feed)
Himalayas | https://himalayas.app/jobs | api | himalayas | Remote jobs with pay and timezone (public API)
Jobicy | https://jobicy.com/ | api | jobicy | Remote jobs (public API)
Working Nomads | https://www.workingnomads.com/jobs | api | workingnomads | Remote jobs (public API)
Arbeitnow | https://www.arbeitnow.com/ | api | arbeitnow | Jobs in Europe, many remote (public API)
`) },
  { key: 'greenhouse-company-boards', title: 'Company Boards (Greenhouse)', about: 'The career boards of well-known companies on Greenhouse: every open role, in one request each.', sites: S(`
Stripe | https://boards.greenhouse.io/stripe | ats | greenhouse:stripe | Open roles at Stripe
Airbnb | https://boards.greenhouse.io/airbnb | ats | greenhouse:airbnb | Open roles at Airbnb
Cloudflare | https://boards.greenhouse.io/cloudflare | ats | greenhouse:cloudflare | Open roles at Cloudflare
Datadog | https://boards.greenhouse.io/datadog | ats | greenhouse:datadog | Open roles at Datadog
Coinbase | https://boards.greenhouse.io/coinbase | ats | greenhouse:coinbase | Open roles at Coinbase
Pinterest | https://boards.greenhouse.io/pinterest | ats | greenhouse:pinterest | Open roles at Pinterest
Reddit | https://boards.greenhouse.io/reddit | ats | greenhouse:reddit | Open roles at Reddit
Figma | https://boards.greenhouse.io/figma | ats | greenhouse:figma | Open roles at Figma
Robinhood | https://boards.greenhouse.io/robinhood | ats | greenhouse:robinhood | Open roles at Robinhood
Discord | https://boards.greenhouse.io/discord | ats | greenhouse:discord | Open roles at Discord
Instacart | https://boards.greenhouse.io/instacart | ats | greenhouse:instacart | Open roles at Instacart
Lyft | https://boards.greenhouse.io/lyft | ats | greenhouse:lyft | Open roles at Lyft
Twilio | https://boards.greenhouse.io/twilio | ats | greenhouse:twilio | Open roles at Twilio
Okta | https://boards.greenhouse.io/okta | ats | greenhouse:okta | Open roles at Okta
MongoDB | https://boards.greenhouse.io/mongodb | ats | greenhouse:mongodb | Open roles at MongoDB
GitLab | https://boards.greenhouse.io/gitlab | ats | greenhouse:gitlab | Open roles at GitLab
Anthropic | https://boards.greenhouse.io/anthropic | ats | greenhouse:anthropic | Open roles at Anthropic
`) },
  { key: 'lever-and-ashby-company-boards', title: 'Company Boards (Lever and Ashby)', about: 'Career boards on Lever and Ashby: open roles of fast-growing companies, one request each.', sites: S(`
Spotify | https://jobs.lever.co/spotify | ats | lever:spotify | Open roles at Spotify
Palantir | https://jobs.lever.co/palantir | ats | lever:palantir | Open roles at Palantir
Perplexity | https://jobs.ashbyhq.com/perplexity | ats | ashby:perplexity | Open roles at Perplexity
Cursor | https://jobs.ashbyhq.com/cursor | ats | ashby:cursor | Open roles at Cursor
ElevenLabs | https://jobs.ashbyhq.com/elevenlabs | ats | ashby:elevenlabs | Open roles at ElevenLabs
Notion | https://jobs.ashbyhq.com/notion | ats | ashby:notion | Open roles at Notion
Ramp | https://jobs.ashbyhq.com/ramp | ats | ashby:ramp | Open roles at Ramp
Linear | https://jobs.ashbyhq.com/linear | ats | ashby:linear | Open roles at Linear
Supabase | https://jobs.ashbyhq.com/supabase | ats | ashby:supabase | Open roles at Supabase
Ashby | https://jobs.ashbyhq.com/ashby | ats | ashby:ashby | Open roles at Ashby
`) },
  { key: 'startup-and-community-jobs', title: 'Startup and Community Jobs', about: 'Jobs posted by startups and communities.', sites: S(`
Hacker News: Who is hiring | https://news.ycombinator.com/jobs | api | hn-hiring | The monthly "Who is hiring?" thread (Hacker News API)
Y Combinator: Work at a Startup | https://www.workatastartup.com/ | link | login | Startup jobs from Y Combinator companies (needs a login to read)
Wellfound | https://wellfound.com/jobs | link | blocked | Startup jobs (answers automated requests with a challenge)
Product Hunt Jobs | https://www.producthunt.com/jobs | link | blocked | Jobs at new products (not read)
`) },
  { key: 'india-and-general-portals', title: 'India and General Portals', about: 'The large portals: Internshala is read; Naukri has its own suite; the rest are links.', sites: S(`
Internshala | https://internshala.com/ | feed | internshala | Internships and fresher jobs in India (listing page)
Naukri | https://www.naukri.com/ | link | naukri | India's largest portal: needs your login, so it is read by the Naukri suite (Add Power), not here
LinkedIn Jobs | https://www.linkedin.com/jobs/ | link | blocked | Not read: LinkedIn's robots.txt forbids all automated reading
Indeed | https://www.indeed.com/ | link | blocked | Not read: shows a human check to automated requests
Glassdoor | https://www.glassdoor.com/Job/ | link | blocked | Not read: shows a human check to automated requests
foundit (Monster India) | https://www.foundit.in/ | link | blocked | Not read: shows a human check to automated requests
Instahyre | https://www.instahyre.com/ | link | login | Not read: needs a login
Shine | https://www.shine.com/ | link | blocked | Not read: shows a human check to automated requests
`) }
]
