import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
// Leads Scrapper. A workspace is a kind of lead source, its profile ("All leads") holds CARDS, and every card holds 20 or more WEBSITES.
// Read where a public API or feed allows it (Freelancer.com, Hacker News threads, GitHub bounties, startup and funding news); every other website is a link to open, with the reason.
// Only public pages that allow automated reading are read; LinkedIn and X posts, Upwork, Reddit and the other marketplaces are links only. Never a logged-in page, never a personal profile.
// kind: 'api' | 'feed' | 'link'. `ref` names the reader (src/All-Scrapping/leads-scrapper/shared-lead-readers), is a feed address, or says why a link is only a link.
// Edit this file, then: node scripts/add-board-sources.mjs --board=leads
const S = (rows) => rows.trim().split('\n').map((r) => { const [name, url, kind, ref, use] = r.split('|').map((x) => x.trim()); return { name, url, kind, ref, use } })
const LINK = 'Link only: open it in your browser'
const L = (rows) => rows.trim().split('\n').map((r) => { const [name, url, why = LINK] = r.split('|').map((x) => x.trim()); return { name, url, kind: 'link', ref: 'blocked', use: why === LINK ? LINK : `${LINK} (${why})` } })
const one = (title, cards) => [{ name: 'All leads', role: `${title}: every lead source, in cards of 20 or more websites.`, cards }]

const freelanceGlobal = [...S(`
Freelancer.com | https://www.freelancer.com/jobs/ | api | freelancer | New projects with their budget (public projects API)
`), ...L(`
Upwork | https://www.upwork.com/nx/search/jobs/ | forbids scraping, human check
Fiverr | https://www.fiverr.com/ | human check
PeoplePerHour | https://www.peopleperhour.com/freelance-jobs | human check
Guru | https://www.guru.com/d/jobs/ | human check
Toptal | https://www.toptal.com/ | clients are matched after an application
Contra | https://contra.com/ | login
Braintrust | https://app.usebraintrust.com/jobs/ | login
Arc.dev | https://arc.dev/remote-jobs | no public feed
Gun.io | https://gun.io/ | no public feed
Codeable | https://codeable.io/ | login
99designs | https://99designs.com/ | login
Dribbble Jobs | https://dribbble.com/jobs | no public feed
Behance Jobs | https://www.behance.net/joblist | no public feed
Topcoder | https://www.topcoder.com/challenges | no public feed
Freelancermap | https://www.freelancermap.com/ | no public feed
Malt | https://www.malt.com/ | login
Upwork Enterprise | https://www.upwork.com/enterprise/ | login
SimplyHired Freelance | https://www.simplyhired.com/search?q=freelance | no public feed
Remote Freelance | https://www.flexjobs.com/remote-jobs/freelance | login
Working Not Working | https://workingnotworking.com/ | login
Hired | https://hired.com/ | login
Wellfound Freelance | https://wellfound.com/jobs | challenge
Catalant | https://gocatalant.com/ | login
Mercor | https://mercor.com/ | login
Outlier | https://outlier.ai/ | login
`)]
const freelanceIndia = L(`
Truelancer | https://www.truelancer.com/freelance-jobs | no public feed
Flexiple | https://flexiple.com/ | login
Internshala Freelancing | https://internshala.com/freelancing-jobs | no public feed
Freelancer India | https://www.freelancer.in/jobs/ | read through Freelancer.com
Fiverr India | https://www.fiverr.com/categories | human check
WorkNHire | https://www.worknhire.com/ | no public feed
Hubstaff Talent | https://talent.hubstaff.com/ | login
Naukri FastForward | https://www.naukri.com/fastforward | login
Kalibrr | https://www.kalibrr.com/ | login
GigIndia | https://www.gigindia.in/ | no public feed
Apna Gigs | https://apna.co/ | login
Skillbit | https://www.skillbit.in/ | no public feed
Instahyre Freelance | https://www.instahyre.com/ | login
Cutshort Freelance | https://cutshort.io/ | login
Jooble Freelance | https://jooble.org/ | key needed
Lancer Hub | https://www.lancerhub.com/ | no public feed
Workana | https://www.workana.com/ | login
Freelance Hub | https://www.freelancehub.in/ | no public feed
Guru India | https://www.guru.com/ | human check
Fiverr Pro | https://pro.fiverr.com/ | login
Upwork India | https://www.upwork.com/hire/india/ | forbids scraping
Remote India Jobs | https://remote.co/remote-jobs/ | human check
Vahan | https://vahan.ai/ | login
Toptal India | https://www.toptal.com/developers/india | login
Freelance Jobs India | https://www.freelancejobsindia.com/ | no public feed
`)
const community = [...S(`
Hacker News: Freelancer? Seeking freelancer? | https://news.ycombinator.com/ | api | hn-seeking-freelancer | The monthly thread where people post work they need done (Hacker News API)
Hacker News: Who wants to be hired? | https://news.ycombinator.com/ | api | hn-wants-hired | The monthly thread where people offer their work (Hacker News API)
Hacker News: Who is hiring (RSS) | https://hnrss.org/whoishiring/jobs | feed | https://hnrss.org/whoishiring/jobs | Monthly Who is Hiring posts with direct founder/CTO contacts (RSS feed)
Hacker News: Jobs | https://hnrss.org/jobs | feed | https://hnrss.org/jobs | Jobs posted to Hacker News (public feed)
Dev.to: hiring | https://dev.to/t/hiring | feed | https://dev.to/feed/tag/hiring | Hiring and project lead posts on Dev.to (RSS feed)
Dev.to: freelance | https://dev.to/t/freelance | feed | https://dev.to/feed/tag/freelance | Freelance work and project leads on Dev.to (RSS feed)
`), ...L(`
Lobsters: Jobs | https://lobste.rs/t/job | robots.txt forbids automated reading
LinkedIn posts | https://www.linkedin.com/feed/ | robots.txt forbids all automated reading, needs a login
LinkedIn Hiring Posts | https://www.linkedin.com/search/results/content/?keywords=hiring | robots.txt forbids all automated reading
X (Twitter) posts | https://x.com/search?q=hiring%20freelancer | X forbids automated reading
Reddit: r/forhire | https://www.reddit.com/r/forhire/ | robots.txt forbids automated reading
Reddit: r/hiring | https://www.reddit.com/r/hiring/ | robots.txt forbids automated reading
Reddit: r/slavelabour | https://www.reddit.com/r/slavelabour/ | robots.txt forbids automated reading
Reddit: r/freelance | https://www.reddit.com/r/freelance/ | robots.txt forbids automated reading
Reddit: r/startups | https://www.reddit.com/r/startups/ | robots.txt forbids automated reading
Indie Hackers | https://www.indiehackers.com/ | no public feed
Hashnode | https://hashnode.com/ | no public feed
Stack Overflow Talent | https://stackoverflow.com/jobs | no public feed
Discord: freelance servers | https://discord.com/ | needs an invitation
Slack communities | https://slack.com/ | needs an invitation
Facebook groups | https://www.facebook.com/groups/ | needs a login
Telegram job channels | https://telegram.org/ | needs an app
WhatsApp communities | https://www.whatsapp.com/ | needs an app
Quora | https://www.quora.com/ | needs a login
Medium | https://medium.com/ | no public feed
Substack | https://substack.com/ | no public feed
Product Hunt Makers | https://www.producthunt.com/makers | human check
Twitter Spaces | https://x.com/i/spaces | X forbids automated reading
Mastodon | https://mastodon.social/ | per-server rules
Bluesky | https://bsky.app/ | no public feed
Threads | https://www.threads.net/ | needs a login
Clubhouse | https://www.clubhouse.com/ | needs an app
`)]
const bounties = [...S(`
GitHub: issues labelled bounty | https://github.com/search?q=label%3Abounty+state%3Aopen&type=issues | api | github-bounty | Open issues with a bounty label, newest first (GitHub API)
GitHub: issues labelled paid | https://github.com/search?q=label%3Apaid+state%3Aopen&type=issues | api | github-paid | Open issues labelled paid, newest first (GitHub API)
GitHub: issues labelled reward | https://github.com/search?q=label%3Areward+state%3Aopen&type=issues | api | github-reward | Open issues labelled reward, newest first (GitHub API)
GitHub: issues labelled grant | https://github.com/search?q=label%3Agrant+state%3Aopen&type=issues | api | github-grant | Open issues labelled grant, newest first (GitHub API)
`), ...L(`
Algora | https://algora.io/bounties | the bounty pages are drawn by scripts
Bountysource | https://www.bountysource.com/ | no public feed
Gitcoin | https://gitcoin.co/ | no public feed
IssueHunt | https://issuehunt.io/ | no public feed
Replit Bounties | https://replit.com/bounties | login
Immunefi | https://immunefi.com/explore/ | no public feed
HackerOne | https://hackerone.com/opportunities/all | login
Bugcrowd | https://bugcrowd.com/engagements | login
Intigriti | https://www.intigriti.com/programs | login
YesWeHack | https://www.yeswehack.com/programs | login
Open Collective | https://opencollective.com/ | no public feed
Superteam Earn | https://earn.superteam.fun/ | no public feed
Layer3 | https://layer3.xyz/ | login
Code4rena | https://code4rena.com/audits | no public feed
Sherlock | https://audits.sherlock.xyz/ | no public feed
Cantina | https://cantina.xyz/ | no public feed
Codeforces Gym | https://codeforces.com/gyms | no public feed
Kaggle Competitions | https://www.kaggle.com/competitions | login
DrivenData | https://www.drivendata.org/competitions/ | no public feed
Zindi | https://zindi.africa/competitions | no public feed
Devpost | https://devpost.com/hackathons | no public feed
MLH | https://mlh.io/seasons/2026/events | no public feed
Unstop Competitions | https://unstop.com/competitions | no public feed
HackerEarth Challenges | https://www.hackerearth.com/challenges/ | no public feed
Good First Issues | https://goodfirstissue.dev/ | no public feed
Up For Grabs | https://up-for-grabs.net/ | no public feed
Google Summer of Code | https://summerofcode.withgoogle.com/ | no public feed
Outreachy | https://www.outreachy.org/ | no public feed
`)]
const signals = [...S(`
TechCrunch: Startups | https://techcrunch.com/category/startups/ | feed | https://techcrunch.com/category/startups/feed/ | Startup news and funding rounds
TechCrunch: Venture | https://techcrunch.com/category/venture/ | feed | https://techcrunch.com/category/venture/feed/ | Venture rounds, the companies that just raised money
Crunchbase News | https://news.crunchbase.com/ | feed | https://news.crunchbase.com/feed/ | Funding rounds and launches
YourStory | https://yourstory.com/ | feed | https://yourstory.com/feed | Indian startup news and funding
Inc42 | https://inc42.com/ | feed | https://inc42.com/feed/ | Indian startup funding
EU-Startups | https://www.eu-startups.com/ | feed | https://www.eu-startups.com/feed/ | European startups and funding
Tech.eu | https://tech.eu/ | feed | https://tech.eu/feed | European tech funding news
Sifted | https://sifted.eu/ | feed | https://sifted.eu/feed | European startup news
BetaKit | https://betakit.com/ | feed | https://betakit.com/feed/ | Canadian startup news and funding
e27 | https://e27.co/ | feed | https://e27.co/feed/ | Southeast Asian startup news and funding
Startup Daily | https://www.startupdaily.net/ | feed | https://www.startupdaily.net/feed/ | Australian startup news and funding
SaaStr | https://www.saastr.com/ | feed | https://www.saastr.com/feed/ | SaaS company news and funding
Product Hunt | https://www.producthunt.com/ | feed | https://www.producthunt.com/feed | Daily new product and AI startup launches (Atom feed)
SiliconANGLE: AI | https://siliconangle.com/category/ai/ | feed | https://siliconangle.com/category/ai/feed/ | AI startup launches, funding, and enterprise deals (RSS feed)
GeekWire | https://www.geekwire.com/ | feed | https://www.geekwire.com/feed/ | Tech startup funding and launches (RSS feed)
InfoQ: AI & ML | https://www.infoq.com/ai-ml-data-eng/ | feed | https://feed.infoq.com/ai-ml-data-eng | AI, ML, and data engineering news (RSS feed)
The New Stack | https://thenewstack.io/ | feed | https://thenewstack.io/feed/ | Cloud, DevOps, and AI infrastructure engineering (RSS feed)
HackerNoon: AI | https://hackernoon.com/tagged/ai | feed | https://hackernoon.com/tagged/ai/feed | AI builder stories and launches (RSS feed)
Hacker News: Show HN | https://news.ycombinator.com/show | api | hn-show | New products shown by their makers (Hacker News API)
`), ...L(`
BetaList | https://betalist.com/ | no public feed
Entrackr | https://entrackr.com/ | no public feed
FinSMEs | https://www.finsmes.com/ | forbids automated requests
Tech in Asia | https://www.techinasia.com/ | forbids automated requests
VentureBeat | https://venturebeat.com/ | did not answer when checked
Tracxn | https://tracxn.com/ | login
Crunchbase | https://www.crunchbase.com/ | login
PitchBook | https://pitchbook.com/ | login
AngelList Venture | https://venture.angellist.com/ | login
CB Insights | https://www.cbinsights.com/ | login
Dealroom | https://dealroom.co/ | login
Startup India | https://www.startupindia.gov.in/ | no public feed
Y Combinator Companies | https://www.ycombinator.com/companies | no public feed
Techstars Companies | https://www.techstars.com/portfolio | no public feed
500 Global Portfolio | https://500.co/companies | no public feed
Sequoia Surge | https://www.surgeahead.com/ | no public feed
`)]
const tendersIndia = L(`
Central Public Procurement Portal | https://eprocure.gov.in/ | tender pages are drawn by scripts
GeM Bids | https://bidplus.gem.gov.in/all-bids | needs a login
IREPS Railway Tenders | https://www.ireps.gov.in/ | no public feed
CPWD Tenders | https://eprocure.gov.in/eprocure/app | tender pages are drawn by scripts
NIC Tenders | https://tendersontime.com/ | no public feed
Tender Tiger | https://www.tendertiger.com/ | login
Tender247 | https://www.tender247.com/ | login
Bid Assist | https://bidassist.com/ | login
Tender Detail | https://www.tenderdetail.com/ | login
Tenders Info | https://www.tendersinfo.com/ | login
Tender Wizard | https://www.tenderwizard.com/ | login
ONGC Tenders | https://tenders.ongc.co.in/ | no public feed
NTPC Tenders | https://eprocurentpc.nic.in/ | no public feed
Coal India Tenders | https://coalindiatenders.nic.in/ | no public feed
Indian Oil Tenders | https://iocl.com/tenders | no public feed
BHEL Tenders | https://www.bhel.com/tenders | no public feed
NHAI Tenders | https://nhai.gov.in/#/tenders | no public feed
DRDO Tenders | https://www.drdo.gov.in/tenders | no public feed
ISRO Tenders | https://www.isro.gov.in/Tenders.html | no public feed
AIIMS Tenders | https://www.aiims.edu/index.php/en/tenders | no public feed
Maharashtra Tenders | https://mahatenders.gov.in/ | no public feed
Karnataka Tenders | https://eproc.karnataka.gov.in/ | no public feed
Tamil Nadu Tenders | https://tntenders.gov.in/ | no public feed
Uttar Pradesh Tenders | https://etender.up.nic.in/ | no public feed
Gujarat Tenders | https://tender.nprocure.com/ | no public feed
Delhi Tenders | https://govtprocurement.delhi.gov.in/ | no public feed
`)
const tendersGlobal = L(`
TED (EU tenders) | https://ted.europa.eu/ | tender pages are drawn by scripts
SAM.gov | https://sam.gov/ | needs a key for its API
Find a Tender (UK) | https://www.find-tender.service.gov.uk/ | no public feed
Contracts Finder (UK) | https://www.contractsfinder.service.gov.uk/ | no public feed
UNGM | https://www.ungm.org/Public/Notice | no public feed
World Bank Procurement | https://projects.worldbank.org/en/projects-operations/procurement | no public feed
Asian Development Bank Tenders | https://www.adb.org/projects/tenders | no public feed
African Development Bank | https://www.afdb.org/en/projects-and-operations/procurement | no public feed
Inter-American Development Bank | https://www.iadb.org/en/projects-search | no public feed
EBRD Procurement | https://www.ebrd.com/work-with-us/procurement.html | no public feed
AusTender | https://www.tenders.gov.au/ | no public feed
CanadaBuys | https://canadabuys.canada.ca/ | no public feed
BidNet Direct | https://www.bidnetdirect.com/ | login
MERX | https://www.merx.com/ | login
DevelopmentAid | https://www.developmentaid.org/ | login
Devex | https://www.devex.com/ | login
Etimad (Saudi Arabia) | https://tenders.etimad.sa/ | no public feed
Tenders.gov.za | https://www.etenders.gov.za/ | no public feed
Philippines PhilGEPS | https://notices.philgeps.gov.ph/ | no public feed
Bangladesh e-GP | https://www.eprocure.gov.bd/ | no public feed
Sri Lanka Procurement | https://www.procurement.gov.lk/ | no public feed
Nepal Public Procurement | https://www.ppmo.gov.np/ | no public feed
Global Tenders | https://www.globaltenders.com/ | login
Tenders Info Global | https://www.tendersinfo.com/ | login
TenderImpulse | https://www.tenderimpulse.com/ | login
`)
const directories = L(`
Clutch | https://clutch.co/ | no public feed
GoodFirms | https://www.goodfirms.co/ | no public feed
DesignRush | https://www.designrush.com/ | no public feed
The Manifest | https://themanifest.com/ | no public feed
Sortlist | https://www.sortlist.com/ | no public feed
UpCity | https://upcity.com/ | no public feed
G2 | https://www.g2.com/ | human check
Capterra | https://www.capterra.com/ | human check
TrustRadius | https://www.trustradius.com/ | no public feed
Software Advice | https://www.softwareadvice.com/ | no public feed
GetApp | https://www.getapp.com/ | no public feed
Owler | https://www.owler.com/ | login
Tracxn Companies | https://tracxn.com/ | login
Crunchbase Companies | https://www.crunchbase.com/ | login
Yellow Pages | https://www.yellowpages.com/ | no public feed
JustDial | https://www.justdial.com/ | no public feed
IndiaMART | https://www.indiamart.com/ | no public feed
TradeIndia | https://www.tradeindia.com/ | no public feed
ExportersIndia | https://www.exportersindia.com/ | no public feed
Alibaba | https://www.alibaba.com/ | no public feed
Thomasnet | https://www.thomasnet.com/ | no public feed
Kompass | https://www.kompass.com/ | login
Dun and Bradstreet | https://www.dnb.com/ | login
MCA Company Search | https://www.mca.gov.in/ | needs a captcha
Zauba Corp | https://www.zaubacorp.com/ | no public feed
Tofler | https://www.tofler.in/ | login
Glassdoor Companies | https://www.glassdoor.com/Explore/ | human check
AmbitionBox | https://www.ambitionbox.com/ | no public feed
Comparably | https://www.comparably.com/ | no public feed
BuiltWith | https://builtwith.com/ | login
`)
const events = L(`
Eventbrite | https://www.eventbrite.com/ | no public feed
Meetup | https://www.meetup.com/ | login
Luma | https://lu.ma/ | no public feed
Allevents | https://allevents.in/ | no public feed
Konfhub | https://konfhub.com/ | no public feed
Townscript | https://www.townscript.com/ | no public feed
Insider | https://insider.in/ | no public feed
10times | https://10times.com/ | no public feed
Conference Index | https://conferenceindex.org/ | no public feed
Dev Events | https://dev.events/ | no public feed
Confs.tech | https://confs.tech/ | no public feed
Lanyrd | https://lanyrd.com/ | no public feed
Devpost Hackathons | https://devpost.com/hackathons | no public feed
MLH Hackathons | https://mlh.io/ | no public feed
Hackathon.com | https://www.hackathon.com/ | no public feed
Unstop Hackathons | https://unstop.com/hackathons | no public feed
HackerEarth Hackathons | https://www.hackerearth.com/challenges/hackathon/ | no public feed
Devfolio | https://devfolio.co/hackathons | no public feed
Major League Hacking Fellowship | https://fellowship.mlh.io/ | no public feed
AI Events | https://www.aieventlist.com/ | no public feed
NeurIPS | https://neurips.cc/ | no public feed
ICML | https://icml.cc/ | no public feed
CVPR | https://cvpr.thecvf.com/ | no public feed
Web Summit | https://websummit.com/ | no public feed
SXSW | https://www.sxsw.com/ | no public feed
Collision | https://collisionconf.com/ | no public feed
TechCrunch Disrupt | https://techcrunch.com/events/ | no public feed
Startup Grind | https://www.startupgrind.com/ | no public feed
Nasscom Events | https://nasscom.in/events | no public feed
Global Startup Ecosystem | https://www.startupblink.com/ | no public feed
`)
const ws = (key, title, about, cards) => ({ key, title, about, sites: [...new Map(cards.flatMap((c) => c.sites).map((s) => [s.name, s])).values()], profiles: one(title, cards) })
// From the old collection (scripts/data/imported-old-collection.json): more freelance and work platforms, opened as links (their rules are checked by hand, nothing is read).
const oldFreelance = (() => { const f = join(dirname(fileURLToPath(import.meta.url)), 'imported-old-collection.json'); if (!existsSync(f)) return []; const k = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, ''); const used = new Set([...freelanceGlobal, ...freelanceIndia].map((x) => k(x.name))); const rows = L(JSON.parse(readFileSync(f, 'utf8')).freelance.filter((x) => !used.has(k(x.name)) && used.add(k(x.name))).map((x) => `${x.name} | ${x.url} | ${x.group.replace(/\s*\(\d+.\d+\)/, '')}: open it in your browser`).join('\n')); const cards = []; for (let i = 0; i < rows.length; i += 26) cards.push(rows.slice(i, i + 26)); if (cards.length > 1 && cards.at(-1).length < 20) cards[cards.length - 2].push(...cards.pop()); return cards.map((sites, i) => ({ section: `${i + 3}. More platforms ${i + 1}`, sites })) })()
export const LEAD_WORKSPACES = [
  ws('freelance-marketplaces', 'Freelance Marketplaces', 'Places where clients post paid work: global and Indian marketplaces. Freelancer.com is read; the others are links.', [{ section: '1. Global freelance marketplaces', sites: freelanceGlobal }, { section: '2. India and regional marketplaces', sites: freelanceIndia }, ...oldFreelance]),
  ws('community-requests', 'Community Requests', 'People and companies asking for help in public communities: Hacker News threads and feeds are read; LinkedIn, X and Reddit are links only.', [{ section: '1. Communities and social posts', sites: community }]),
  ws('developer-bounties', 'Developer Bounties', 'Open-source issues, bug bounties, audits and challenges that pay: GitHub bounties are read; the rest are links.', [{ section: '1. Bounties and paid challenges', sites: bounties }]),
  ws('hiring-and-funding-signals', 'Hiring and Funding Signals', 'Companies that just raised money or launched: the ones that soon need help. Startup and funding news feeds are read.', [{ section: '1. Startup and funding news', sites: signals }]),
  ws('tenders-and-procurement', 'Tenders and Procurement', 'Public tenders of governments and development banks: real buyers with real budgets. Links to the official portals.', [{ section: '1. India tenders', sites: tendersIndia }, { section: '2. Global tenders', sites: tendersGlobal }]),
  ws('company-directories', 'Company Directories', 'Directories of companies and agencies, public pages only: where to find businesses that buy services.', [{ section: '1. Company and agency directories', sites: directories }]),
  ws('events-and-hackathons', 'Events and Hackathons', 'Events, conferences and hackathons where clients and teams gather.', [{ section: '1. Events, conferences and hackathons', sites: events }])
]
