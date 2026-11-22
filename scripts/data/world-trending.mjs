// Trending: what the world is talking about right now. A workspace is a field (Tech and AI, World News, Business and Markets, ...), a profile is a way to look at it
// (AI and Machine Learning, Software and Developers, ...), a card holds 10 or more sources: news feeds, live "trending" lists from public APIs and GDELT news searches.
// Edit this file, then: node scripts/probe-feeds.mjs (only for new feeds) && node scripts/add-board-sources.mjs --board=trending
import { A, card, G, LK, profile, workspace } from './board-lib.mjs'
import { AI_NEWS, ARXIV, BUSINESS, CREATORS, CRYPTO_NEWS, DEV, GADGETS, GAMING, HARDWARE, HEALTH, SCIENCE, SECURITY, SPORTS, WORLD_NEWS } from './feeds-catalog.mjs'

/** Cards of about `size` sites (never a short last one): "<section> 1", "<section> 2", ... */
export function split(section, list, size = 20) {
  const n = Math.max(1, Math.round(list.length / size)); const out = []; let at = 0
  for (let i = 0; i < n; i++) { const k = Math.floor((list.length - at) / (n - i)); out.push(list.slice(at, at + k)); at += k }
  return out.map((sites, i) => ({ section: `${section}${n > 1 ? ` ${i + 1}` : ''}`, sites }))
}
const numbered = (cards) => cards.map((c, i) => ({ ...c, section: `${i + 1}. ${c.section}` }))
export const LIVE = {
  hn: A('Hacker News: front page', 'https://news.ycombinator.com/', 'trend:hn-front', 'What the Hacker News community upvotes now (Hacker News search API)', 24),
  hfm: A('Hugging Face: trending models', 'https://huggingface.co/models?sort=trending', 'trend:hf-models', 'The models people are using and liking most right now', 12),
  hfs: A('Hugging Face: trending spaces', 'https://huggingface.co/spaces', 'trend:hf-spaces', 'The demos and apps trending now', 12),
  hfd: A('Hugging Face: trending datasets', 'https://huggingface.co/datasets?sort=trending', 'trend:hf-datasets', 'The datasets trending now', 12),
  gh: A('GitHub: new repositories this week', 'https://github.com/trending', 'trend:github-new', 'New repositories of the last 7 days with the most stars (GitHub search)', 6),
  masto: A('Mastodon: links people share', 'https://mastodon.social/explore/links', 'trend:mastodon-links', 'The links shared most today on Mastodon', 12)
}
const live = (...k) => k.map((x) => LIVE[x])

const ai = profile('AI and Machine Learning', 'AI news and blogs, research papers and what is trending in models, datasets and code.', numbered([
  ...split('AI news and blogs', AI_NEWS, 20), ...split('Research papers (arXiv)', ARXIV.slice(0, 12), 12),
  { section: 'Trending now: models, demos, datasets, code', sites: [...live('hfm', 'hfs', 'hfd', 'gh', 'hn', 'masto'), ...G(['artificial intelligence', 'OpenAI', 'Anthropic', 'Google Gemini', 'AI regulation', 'generative AI', 'AI chips', 'AI startups'], (q) => `News: ${q}`)] }
]))
const dev = profile('Software and Developers', 'Engineering blogs, language and tool news and what developers are reading.', numbered([...split('Developer news and engineering blogs', DEV, 20), { section: 'Trending now with developers', sites: [...live('hn', 'gh', 'masto'), ...G(['open source', 'programming language', 'software engineering', 'cloud computing', 'developer tools', 'GitHub', 'Kubernetes'], (q) => `News: ${q}`)] }]))
const gadgets = profile('Gadgets and Startups', 'Tech news, new products and startup stories.', numbered([...split('Tech news and products', GADGETS, 20), { section: 'Trending now in tech', sites: [...live('hn', 'masto'), ...G(['smartphone launch', 'tech startup', 'tech layoffs', 'tech IPO', 'electric vehicles', 'robotics', 'smart glasses', 'semiconductors'], (q) => `News: ${q}`)] }]))
const security = profile('Cybersecurity', 'Vulnerabilities, breaches and advisories.', numbered([...split('Security news and advisories', SECURITY, 20), { section: 'Trending now in security', sites: [...live('hn'), ...G(['cyber attack', 'data breach', 'ransomware', 'zero-day vulnerability', 'phishing', 'cybersecurity regulation', 'malware campaign'], (q) => `News: ${q}`)] }]))
const hardware = profile('Hardware and Chips', 'Processors, GPUs, devices and electronics.', numbered([{ section: 'Hardware and chip news', sites: [...HARDWARE, ...GADGETS.slice(0, 8)] }, { section: 'Trending now in hardware', sites: [...live('hn'), ...G(['NVIDIA', 'semiconductor', 'GPU', 'quantum computing', 'data center', 'chip export', 'TSMC', 'Intel', 'AMD'], (q) => `News: ${q}`)] }]))

const top = profile('Top stories right now', 'The front pages of the world\'s news organisations.', numbered(split('World news front pages', WORLD_NEWS, 20)))
const topics = (name, role, groups) => profile(name, role, numbered(groups.map(([section, qs]) => ({ section, sites: G(qs, (q) => `News: ${q}`) }))))
const politics = topics('Politics and Conflict', 'Elections, governments, wars and diplomacy, from news searches.', [['Politics', ['election', 'parliament', 'president', 'prime minister', 'government shutdown', 'protest', 'referendum', 'political party', 'sanctions', 'treaty', 'supreme court', 'coalition government']], ['Conflict and security', ['war', 'ceasefire', 'military', 'missile', 'peace talks', 'refugees', 'terror attack', 'NATO', 'border clash', 'defence budget', 'hostage', 'drone strike']]])
const society = topics('Society and Climate', 'Climate, energy, migration, crime and social issues.', [['Climate and energy', ['climate change', 'heatwave', 'flood', 'wildfire', 'renewable energy', 'oil price', 'carbon emissions', 'electric vehicles', 'drought', 'hurricane', 'earthquake', 'nuclear power']], ['Society', ['inflation', 'unemployment', 'migration', 'crime', 'education', 'poverty', 'housing', 'strike', 'public health', 'food prices', 'water shortage', 'fuel shortage']]])

const biz = profile('Business news', 'Business, finance and company news worldwide and in India.', numbered(split('Business and finance news', BUSINESS.filter((s) => !/Startups|Venture|Crunchbase|SaaStr|Sifted|EU-Startups|BetaKit|e27|Startup Daily/.test(s.name)), 20)))
const startups = profile('Startups and Funding', 'Funding rounds, launches and new companies.', numbered([{ section: 'Startup and funding news', sites: [...BUSINESS.filter((s) => /Startups|Venture|Crunchbase|SaaStr|Sifted|EU-Startups|BetaKit|e27|Startup Daily/.test(s.name)), ...GADGETS.filter((s) => /Inc42|YourStory|Product Hunt|Tech.eu|TechCrunch/.test(s.name))] }, { section: 'Funding searches', sites: G(['startup funding', 'Series A', 'Series B', 'unicorn startup', 'venture capital', 'IPO', 'acquisition', 'layoffs', 'seed round', 'AI startup funding'], (q) => `News: ${q}`) }]))
const crypto = profile('Crypto news', 'Crypto news and the mood of the market.', numbered([...split('Crypto news', CRYPTO_NEWS, 22), { section: 'Crypto market mood and searches', sites: [A('Crypto Fear and Greed index', 'https://alternative.me/crypto/fear-and-greed-index/', 'fear-greed', 'The 0 to 100 mood of the crypto market, last 7 days', 4), ...G(['bitcoin', 'ethereum', 'crypto regulation', 'stablecoin', 'crypto ETF', 'Solana', 'XRP', 'memecoin', 'crypto hack'], (q) => `News: ${q}`)] }]))

const science = profile('Science and Space', 'Discoveries, space missions and research news.', numbered([...split('Science and space news', SCIENCE, 20), { section: 'Science searches', sites: G(['NASA', 'SpaceX', 'ISRO', 'Mars mission', 'quantum physics', 'new species', 'climate science', 'fusion energy', 'telescope discovery', 'asteroid'], (q) => `News: ${q}`) }]))
const health = profile('Health and Biotech', 'Medicine, biotech, drug approvals and public health.', numbered([...split('Health and biotech news', HEALTH, 20), { section: 'Health searches', sites: G(['FDA approval', 'cancer treatment', 'vaccine', 'gene therapy', 'pandemic', 'clinical trial', 'biotech funding', 'obesity drug', 'Alzheimer\'s', 'antibiotic resistance'], (q) => `News: ${q}`) }]))

const gaming = profile('Gaming', 'Game news, releases, esports and the industry.', numbered([...split('Gaming news', GAMING, 25), { section: 'Gaming searches', sites: G(['video game release', 'esports', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Steam', 'GTA 6', 'game studio layoffs', 'mobile gaming', 'game awards'], (q) => `News: ${q}`) }]))
const creators = profile('Content Creation and Media', 'Creator economy, social media, film, music and marketing.', numbered([...split('Creator, media and marketing news', CREATORS, 28), { section: 'Creator searches', sites: G(['YouTube creators', 'TikTok', 'Instagram', 'streaming', 'podcast', 'influencer', 'box office', 'music release', 'social media algorithm', 'creator economy'], (q) => `News: ${q}`) }]))
const sports = profile('Sports', 'Scores, transfers and results across sports.', numbered([...split('Sports news', SPORTS, 20), { section: 'Sports searches', sites: G(['cricket', 'football transfer', 'Premier League', 'NBA', 'Formula 1', 'tennis', 'Olympics', 'IPL', 'World Cup', 'Champions League'], (q) => `News: ${q}`) }]))
const links = profile('Where to look next', 'Pages that show what is trending, opened as links (they forbid automated reading or have no feed).', [card('1. Trend pages', LK(`
Google Trends | https://trends.google.com/trending | no public feed
X (Twitter) Trending | https://x.com/explore/tabs/trending | X forbids automated reading
YouTube Trending | https://www.youtube.com/feed/trending | no public feed
Reddit Popular | https://www.reddit.com/r/popular/ | robots.txt forbids automated reading
TikTok Discover | https://www.tiktok.com/discover | forbids automated reading
GitHub Trending | https://github.com/trending | no public feed
Product Hunt (trending page) | https://www.producthunt.com/ | human check
Wikipedia: Top Read | https://en.wikipedia.org/wiki/Wikipedia:Top_25_Report | read by hand
Steam Charts | https://steamdb.info/charts/ | no public feed
Spotify Charts | https://charts.spotify.com/ | login
Apple Top Apps | https://apps.apple.com/us/charts/iphone | no public feed
Google Play Top Charts | https://play.google.com/store/apps/top | no public feed
Letterboxd Popular | https://letterboxd.com/films/popular/ | no public feed
IMDb Trending | https://www.imdb.com/chart/moviemeter/ | forbids automated reading
Twitch Top | https://www.twitch.tv/directory | no public feed
Polymarket | https://polymarket.com/ | no public feed
CoinMarketCap Trending | https://coinmarketcap.com/trending-cryptocurrencies/ | forbids automated reading
CoinGecko Trending | https://www.coingecko.com/en/trending-cryptocurrencies | forbids automated reading
Exploding Topics | https://explodingtopics.com/ | login
BuzzSumo | https://buzzsumo.com/ | login
`))])

export const TRENDING_WORKSPACES = [
  workspace('trending-tech-and-ai', 'Tech and AI', 'What is trending in AI, software, gadgets, security and hardware: news, research and live lists.', [ai, dev, gadgets, security, hardware]),
  workspace('trending-world-news', 'World News', 'Top stories right now, and politics, conflict, climate and society from news searches.', [top, politics, society]),
  workspace('trending-business-and-markets', 'Business and Markets', 'Business news, startup funding and crypto news.', [biz, startups, crypto]),
  workspace('trending-science-and-health', 'Science and Health', 'Science, space, medicine and biotech.', [science, health]),
  workspace('trending-gaming-and-creators', 'Gaming and Creators', 'Games and esports; the creator economy, film, music and marketing.', [gaming, creators]),
  workspace('trending-sports', 'Sports', 'Sports news and results.', [sports]),
  workspace('trending-where-to-look', 'Where to Look Next', 'The pages that show what is trending, as links.', [links])
]
