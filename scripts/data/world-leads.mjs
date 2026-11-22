// Leads Scrapper: workspaces (kinds of lead sources), each with the websites (profiles) it reads. Every website has two cards:
//   "Latest leads": new requests for work, bounties and companies that need help, newest first, and
//   "Website and links": its pages as links. A site that forbids automated reading, or needs a login, is a link only, with the reason.
// Only public pages that allow automated reading are read; LinkedIn and X posts, Upwork and the other marketplaces are links only. Never a logged-in page, never a personal profile.
// kind: 'api' | 'feed' | 'link'. `ref` names the reader (see src/All-Scrapping/leads-scrapper/shared-lead-readers) or why it is a link.
// Edit this file, then: node scripts/add-board-sources.mjs --board=leads
const S = (rows) => rows.trim().split('\n').map((r) => { const [name, url, kind, ref, use] = r.split('|').map((x) => x.trim()); return { name, url, kind, ref, use } })

export const LEAD_WORKSPACES = [
  { key: 'freelance-marketplaces', title: 'Freelance Marketplaces', about: 'Places where clients post paid work.', sites: S(`
Freelancer.com | https://www.freelancer.com/jobs/ | api | freelancer | New projects with their budget (public projects API)
Upwork | https://www.upwork.com/nx/search/jobs/ | link | blocked | Not read: Upwork shows a human check and its terms forbid scraping
Fiverr | https://www.fiverr.com/ | link | blocked | Not read: shows a human check to automated requests
PeoplePerHour | https://www.peopleperhour.com/freelance-jobs | link | blocked | Not read: shows a human check to automated requests
Guru | https://www.guru.com/d/jobs/ | link | blocked | Not read: shows a human check to automated requests
Toptal | https://www.toptal.com/ | link | login | Not read: clients are matched after an application
`) },
  { key: 'community-requests', title: 'Community Requests', about: 'People and companies asking for help in public communities.', sites: S(`
Hacker News: Freelancer? Seeking freelancer? | https://news.ycombinator.com/ | api | hn-seeking-freelancer | The monthly thread where people post work they need done (Hacker News API)
Hacker News: Who wants to be hired? | https://news.ycombinator.com/ | api | hn-wants-hired | The monthly thread where people offer their work (Hacker News API)
LinkedIn posts | https://www.linkedin.com/feed/ | link | blocked | Not read: LinkedIn's robots.txt forbids all automated reading and its pages need a login
X (Twitter) posts | https://x.com/search?q=hiring%20freelancer | link | blocked | Not read: X forbids automated reading
Reddit: r/forhire | https://www.reddit.com/r/forhire/ | link | blocked | Not read: Reddit's robots.txt forbids automated reading
`) },
  { key: 'developer-bounties', title: 'Developer Bounties', about: 'Open-source issues that pay for a fix.', sites: S(`
GitHub: issues labelled bounty | https://github.com/search?q=label%3Abounty+state%3Aopen&type=issues | api | github-bounty | Open issues with a bounty label, newest first (GitHub API)
GitHub: issues labelled paid | https://github.com/search?q=label%3Apaid+state%3Aopen&type=issues | api | github-paid | Open issues labelled paid, newest first (GitHub API)
Algora | https://algora.io/bounties | link | blocked | Not read: the bounty pages are drawn by scripts
`) },
  { key: 'hiring-and-funding-signals', title: 'Hiring and Funding Signals', about: 'Companies that just raised money or launched: the ones that soon need help.', sites: S(`
TechCrunch: Startups | https://techcrunch.com/category/startups/ | feed | https://techcrunch.com/category/startups/feed/ | Startup news and funding rounds
Crunchbase News | https://news.crunchbase.com/ | feed | https://news.crunchbase.com/feed/ | Funding rounds and launches
YourStory | https://yourstory.com/ | feed | https://yourstory.com/feed | Indian startup news and funding
Inc42 | https://inc42.com/ | feed | https://inc42.com/feed/ | Indian startup funding
Hacker News: Show HN | https://news.ycombinator.com/show | api | hn-show | New products shown by their makers (Hacker News API)
Product Hunt | https://www.producthunt.com/ | link | blocked | Not read: shows a human check to automated requests
`) }
]
