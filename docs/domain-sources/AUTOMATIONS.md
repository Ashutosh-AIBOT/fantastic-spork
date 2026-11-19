# ⚙️ AUTOMATIONS — 468 numbered automations

**468 numbered automations** for your 100 domains (about 15,000 sources), your 8 money options, stock trading, crypto, and your own career and study.

Each entry says what it does, which sources it reads, which tools to build it with, how often it runs, and what you get.

## How this works (read first)

Almost everything here runs on one shared **core engine** (#1–#20). Build it once and each new automation is just a new filter, source list or prompt on top of it.

```
Sources (RSS · APIs · page watchers)  →  Collector (#1, #3, #4)
        →  Postgres/Supabase news table  →  Spam filter (#16) · Dedupe
        →  AI summariser (#5) · Ranker (#6) · Clusterer (#7)
        →  Daily digest (#8) · Keyword alerts (#10) · Telegram bot (#11)
        →  Search (#12) · Dashboard (#13) · Knowledge base / RAG (#15)
```

### Starter stack (free or almost free)

| Job | Tool |
|---|---|
| Schedule jobs | GitHub Actions cron (free) or n8n on a ₹400–500/month VPS |
| Workflows without much code | n8n (self-hosted, free) |
| Scripts | Python (feedparser, requests, httpx, pandas); Rust for fast long-running collectors |
| Page-change watching | changedetection.io (self-hosted) |
| Database | Supabase/Postgres with pgvector for search and RAG |
| Summaries | Any LLM API, or a small local model via Ollama for cheap bulk work |
| Alerts | Telegram bot (free, instant, works on phone) |
| Dashboard | Streamlit, or your own Next.js / Leptos app |
| Search | Meilisearch or Postgres full-text search |

### Build order (do it in this order)

| Week | Build | Result |
|---|---|---|
| 1 | #2 source registry + #1 RSS collector + #20 health monitor | All feeds flowing into one database |
| 2 | #5 summariser + #8 daily digest + #11 Telegram bot | One morning news message on your phone |
| 3 | #10 keyword alerts + #4 page watcher | Instant pings for jobs, exams, tenders, schemes |
| 4 | Personal automations (ME section) | Job hunt and GATE DA prep on autopilot |
| 5–6 | The automations for the money option you are doing now | Leads, proposals and invoices without manual work |
| 7+ | Domain automations for your top 10 interest domains, then trading/crypto data (read the honest note first) | Personal intelligence feed |

### Rules for collecting data (important)

- Prefer, in this order: official API → RSS/Atom feed → newsletter-to-inbox → page-change watcher → scraping. Most sites in your files have RSS.
- Respect each site's robots.txt and terms. Scrape slowly (one request every few seconds), cache results and never log in to scrape.
- Do not scrape LinkedIn or similar sites that ban it; use their alerts/email or official tools instead.
- Store links and short summaries, not full copied articles; do not republish other people's content.
- Personal data (leads, emails) must follow India's DPDP Act and anti-spam rules: only business contact data, opt-out in every email.
- Keep API keys in environment variables or GitHub Secrets, never in code.

## Is trading and crypto automation really helpful? (short, honest answer)

**Yes for information and discipline. No as a money machine.**

- **Helpful:** market data collection, price and news alerts, portfolio tracking, tax and P&L reports, trade journals, risk rules (stop-loss, max daily loss), backtesting ideas, and learning. These save hours and stop emotional mistakes.
- **Not helpful as a "set and forget profit bot":** SEBI's own studies found that more than 9 out of 10 individual F&O traders lost money. A bot does not change that; it only makes losses faster if the strategy has no real edge. Paid "algo" or "auto-profit" tools and Telegram tip groups are a common scam.
- **Rules:** In India, retail algo trading must go through your broker's approved API setup under SEBI's retail algo framework (registered algos, API limits, static IP). Rules changed in 2025, so check the latest SEBI circular and your broker's docs before placing any automated order. Crypto gains are taxed at 30% with 1% TDS and losses can't be set off; use FIU-registered Indian exchanges.
- **Right path:** automate data and alerts first → backtest → paper trade for 2–3 months → only then small real money you can afford to lose. For a fresher, long-term SIP/index investing plus these tracking automations beats day-trading bots.
- **Best use for you:** these automations are great **portfolio projects** (a market dashboard or backtesting engine in Rust/Python impresses fintech employers) and fit your GATE DA stats/ML learning.

## Contents

- [Core engine — build these first (they power everything else)](#core) — #1–#20 (20)
- [Stock market (India) automations — data, alerts and discipline (not "auto-profit")](#trade) — #21–#40 (20)
- [Crypto automations — prices, on-chain data, alerts and safety](#crypto) — #41–#55 (15)
- [Option 1 · AI freelancing](#o1) — #56–#67 (12)
- [Option 2 · AI automation agency](#o2) — #68–#79 (12)
- [Option 3 · Lead generation](#o3) — #80–#90 (11)
- [Option 4 · White-label AI chatbot (Xomni)](#o4) — #91–#102 (12)
- [Option 5 · Micro-SaaS](#o5) — #103–#114 (12)
- [Option 6 · Digital products](#o6) — #115–#126 (12)
- [Option 7 · Content creation](#o7) — #127–#138 (12)
- [Option 8 · Funded startup](#o8) — #139–#150 (12)
- [Personal career, study and life automations](#me) — #151–#165 (15)
- Domains 1–100 — #166–#468
  - 🌌 Group A — Universe and the Physical World (Domains 1–7): Domains 1–7
  - 🌱 Group B — Life on Earth (Domains 8–15): Domains 8–15
  - 🩺 Group C — Health and the Human Body (Domains 16–20): Domains 16–20
  - 🌾 Group D — Food and Agriculture (Domains 21–24): Domains 21–24
  - 📚 Group E — Knowledge and Thinking (Domains 25–30): Domains 25–30
  - 💻 Group F — Technology (Domains 31–39): Domains 31–39
  - 💼 Group G — Business and Money (Domains 40–43): Domains 40–43
  - ⚖️ Group H — Society and Governance (Domains 44–47): Domains 44–47
  - 🎨 Group I — Culture and Life (Domains 48–50): Domains 48–50
  - 🆕 Group J — Markets, Lifestyle and Society (Domains 51–60): Domains 51–60
  - 📱 Group K — Media, Digital and Emerging Fields (Domains 61–81): Domains 61–81
  - 🧩 Group L — Specialised Life, Work and Knowledge Areas (Domains 82–100): Domains 82–100

## Quick index (all automations at a glance)

| # | Automation | Section | Runs |
|---|---|---|---|
| 1 | Master RSS/Atom news collector | Core engine | Every 30–60 min |
| 2 | Source registry sync | Core engine | On change |
| 3 | Feed auto-discovery | Core engine | Weekly |
| 4 | Page-change watcher | Core engine | Every 6–24 h |
| 5 | AI summariser | Core engine | On each new item |
| 6 | Importance ranker | Core engine | Hourly |
| 7 | Story clusterer | Core engine | Hourly |
| 8 | Daily morning digest | Core engine | Daily 7:00 AM IST |
| 9 | Weekly deep-dive report | Core engine | Weekly |
| 10 | Keyword and entity alerts | Core engine | Real-time |
| 11 | Telegram command bot | Core engine | On demand |
| 12 | Search engine over everything | Core engine | Always on |
| 13 | Personal dashboard | Core engine | Live |
| 14 | Read-later and highlights sync | Core engine | On save |
| 15 | Knowledge base builder (RAG) | Core engine | Continuous |
| 16 | Duplicate and spam filter | Core engine | On ingest |
| 17 | Broken-link checker | Core engine | Monthly |
| 18 | Translation layer | Core engine | On ingest |
| 19 | Backup and archive | Core engine | Daily |
| 20 | Health monitor | Core engine | Continuous |
| 21 | Market open/close brief | Stock market (India) automations | Daily 8:45 AM & 4:00 PM |
| 22 | Watchlist price alerts | Stock market (India) automations | Real-time |
| 23 | Corporate announcements tracker | Stock market (India) automations | Hourly |
| 24 | Quarterly results summariser | Stock market (India) automations | On filing |
| 25 | Screener runner | Stock market (India) automations | Daily |
| 26 | Technical scanner | Stock market (India) automations | Daily after close |
| 27 | Mutual fund NAV tracker | Stock market (India) automations | Daily |
| 28 | Portfolio and P&L dashboard | Stock market (India) automations | Daily |
| 29 | Trade journal auto-logger | Stock market (India) automations | On trade |
| 30 | Risk-rule guard | Stock market (India) automations | Real-time |
| 31 | IPO tracker | Stock market (India) automations | Daily |
| 32 | Economic calendar alerts | Stock market (India) automations | Event-based |
| 33 | SEBI and exchange circulars | Stock market (India) automations | Daily |
| 34 | Options chain snapshot | Stock market (India) automations | Every 15 min in market hours |
| 35 | Backtesting pipeline | Stock market (India) automations | On demand |
| 36 | Paper-trading bot | Stock market (India) automations | Market hours |
| 37 | Earnings-call transcript digest | Stock market (India) automations | On release |
| 38 | Insider and bulk deal tracker | Stock market (India) automations | Daily |
| 39 | News sentiment meter | Stock market (India) automations | Hourly |
| 40 | Tax-harvest and capital-gains helper | Stock market (India) automations | Monthly / March |
| 41 | Crypto price and dominance brief | Crypto automations | Daily + on big moves |
| 42 | Price and % move alerts | Crypto automations | Real-time |
| 43 | Portfolio tracker | Crypto automations | Hourly |
| 44 | Indian crypto tax tracker | Crypto automations | Monthly |
| 45 | Whale and large-transfer alerts | Crypto automations | Real-time |
| 46 | DeFi yield and TVL tracker | Crypto automations | Hourly |
| 47 | Hack and exploit watcher | Crypto automations | Real-time |
| 48 | Token unlock calendar | Crypto automations | Daily |
| 49 | Gas fee notifier | Crypto automations | Every 10 min |
| 50 | Funding rate and open-interest monitor | Crypto automations | Hourly |
| 51 | Airdrop and scam filter | Crypto automations | Daily |
| 52 | Approval (allowance) cleaner reminder | Crypto automations | Weekly |
| 53 | On-chain metrics digest | Crypto automations | Weekly |
| 54 | Regulation watcher (India and global) | Crypto automations | Daily |
| 55 | Crypto backtest and paper bot | Crypto automations | On demand |
| 56 | Upwork job radar | AI freelancing | Every 10–15 min |
| 57 | Job fit scorer | AI freelancing | On new job |
| 58 | Proposal first-draft writer | AI freelancing | On demand |
| 59 | Portfolio auto-updater | AI freelancing | On push |
| 60 | Proposal tracker | AI freelancing | Daily |
| 61 | Follow-up reminders | AI freelancing | Daily |
| 62 | Invoice and payment reminders | AI freelancing | On milestone |
| 63 | Weekly client update | AI freelancing | Weekly |
| 64 | Review and testimonial request | AI freelancing | On completion |
| 65 | Rate benchmark watcher | AI freelancing | Monthly |
| 66 | Foreign payment and FIRC log | AI freelancing | On payment |
| 67 | Skill-trend radar | AI freelancing | Weekly |
| 68 | Local business lead finder | AI automation agency | Weekly |
| 69 | Website audit bot | AI automation agency | On new lead |
| 70 | Personalised outreach sequencer | AI automation agency | Daily |
| 71 | Discovery-call booking | AI automation agency | On booking |
| 72 | Proposal generator | AI automation agency | After call |
| 73 | Contract and advance invoice | AI automation agency | On deal won |
| 74 | Client onboarding flow | AI automation agency | On payment |
| 75 | Delivery QA checklist bot | AI automation agency | Before launch |
| 76 | Monthly ROI report to client | AI automation agency | Monthly |
| 77 | Retainer billing and dunning | AI automation agency | Monthly |
| 78 | Agency KPI dashboard | AI automation agency | Live |
| 79 | SOP recorder | AI automation agency | On recording |
| 80 | ICP list builder | Lead generation | Weekly |
| 81 | Trigger-event finder | Lead generation | Daily |
| 82 | Email verifier | Lead generation | Before each campaign |
| 83 | First-line personaliser | Lead generation | Per lead |
| 84 | Domain and inbox health monitor | Lead generation | Daily |
| 85 | Sequence launcher | Lead generation | Daily |
| 86 | Reply classifier | Lead generation | On reply |
| 87 | Meeting booker | Lead generation | On interest |
| 88 | Unsubscribe and compliance guard | Lead generation | On opt-out |
| 89 | Client performance dashboard | Lead generation | Live |
| 90 | A/B test tracker | Lead generation | Weekly |
| 91 | Self-serve bot creation | White-label AI chatbot (Xomni) | On sign-up |
| 92 | Scheduled knowledge refresh | White-label AI chatbot (Xomni) | Daily/weekly |
| 93 | Unanswered-question report | White-label AI chatbot (Xomni) | Weekly |
| 94 | Answer quality evaluator | White-label AI chatbot (Xomni) | Daily |
| 95 | Human handover alerts | White-label AI chatbot (Xomni) | Real-time |
| 96 | Lead capture to CRM | White-label AI chatbot (Xomni) | Real-time |
| 97 | Usage and cost monitor | White-label AI chatbot (Xomni) | Hourly |
| 98 | Plan-limit and upgrade nudges | White-label AI chatbot (Xomni) | On threshold |
| 99 | Reseller monthly statements | White-label AI chatbot (Xomni) | Monthly |
| 100 | Dunning and churn saver | White-label AI chatbot (Xomni) | On event |
| 101 | Status page and uptime alerts | White-label AI chatbot (Xomni) | Continuous |
| 102 | Competitor feature tracker | White-label AI chatbot (Xomni) | Weekly |
| 103 | Pain-point miner | Micro-SaaS | Weekly |
| 104 | Competitor revenue and launch watcher | Micro-SaaS | Daily |
| 105 | Waitlist and pre-sale tracker | Micro-SaaS | Real-time |
| 106 | Onboarding email sequence | Micro-SaaS | Event-based |
| 107 | Product analytics digest | Micro-SaaS | Daily |
| 108 | Feedback collector | Micro-SaaS | Daily |
| 109 | Changelog publisher | Micro-SaaS | On release |
| 110 | SEO page generator | Micro-SaaS | Weekly |
| 111 | Rank tracker | Micro-SaaS | Weekly |
| 112 | Failed-payment recovery | Micro-SaaS | On failure |
| 113 | Churn reason survey | Micro-SaaS | On cancel |
| 114 | Error and uptime monitor | Micro-SaaS | Real-time |
| 115 | Product demand finder | Digital products | Monthly |
| 116 | Sale notification and CRM | Digital products | On sale |
| 117 | Delivery and access | Digital products | On sale |
| 118 | Welcome and upsell sequence | Digital products | Event-based |
| 119 | Review request | Digital products | 7 days after sale |
| 120 | Affiliate payouts report | Digital products | Monthly |
| 121 | Launch-day poster | Digital products | Launch day |
| 122 | Sales dashboard | Digital products | Daily |
| 123 | Dependency update bot | Digital products | Weekly |
| 124 | Piracy and link-leak check | Digital products | Weekly |
| 125 | Coupon and sale scheduler | Digital products | Seasonal |
| 126 | Price-localisation tester | Digital products | Monthly |
| 127 | Idea capture pipeline | Content creation | On save |
| 128 | Trending-topic finder | Content creation | Daily |
| 129 | Video-to-everything repurposer | Content creation | On upload |
| 130 | Post scheduler | Content creation | Daily |
| 131 | Comment and DM triage | Content creation | Daily |
| 132 | Analytics weekly report | Content creation | Weekly |
| 133 | Newsletter builder | Content creation | Weekly |
| 134 | Thumbnail and title tester | Content creation | Per video |
| 135 | Caption and transcript generator | Content creation | On upload |
| 136 | Collaboration and sponsor finder | Content creation | Monthly |
| 137 | Competitor channel watcher | Content creation | Daily |
| 138 | Content calendar reminder | Content creation | Daily |
| 139 | Investor and accelerator deadline tracker | Funded startup | Daily |
| 140 | Funding news radar | Funded startup | Daily |
| 141 | Investor CRM | Funded startup | On meeting |
| 142 | Monthly investor update | Funded startup | Monthly |
| 143 | KPI dashboard | Funded startup | Live |
| 144 | Runway alert | Funded startup | Weekly |
| 145 | Compliance calendar | Funded startup | Monthly |
| 146 | Hiring pipeline | Funded startup | Continuous |
| 147 | Competitor and market watcher | Funded startup | Weekly |
| 148 | Grant and scheme finder | Funded startup | Weekly |
| 149 | Customer interview repository | Funded startup | Per interview |
| 150 | Data-room builder | Funded startup | Monthly |
| 151 | Job search aggregator | Personal career, study and life automations | Daily |
| 152 | Application tracker | Personal career, study and life automations | Daily |
| 153 | Resume tailor | Personal career, study and life automations | On demand |
| 154 | GATE DA study tracker | Personal career, study and life automations | Daily |
| 155 | GATE and exam notice watcher | Personal career, study and life automations | Daily |
| 156 | Paper-of-the-day | Personal career, study and life automations | Daily |
| 157 | GitHub activity digest | Personal career, study and life automations | Daily |
| 158 | Hackathon and competition radar | Personal career, study and life automations | Daily |
| 159 | Scholarship and fellowship radar | Personal career, study and life automations | Weekly |
| 160 | Personal finance tracker | Personal career, study and life automations | Daily |
| 161 | Bill and renewal reminders | Personal career, study and life automations | As due |
| 162 | Habit and health log | Personal career, study and life automations | Daily |
| 163 | Weather and AQI for Kanpur | Personal career, study and life automations | Daily 7 AM |
| 164 | Learning-course deal tracker | Personal career, study and life automations | Weekly |
| 165 | Weekly life review | Personal career, study and life automations | Sunday |
| 166 | Tonight's sky alert | D1 Astronomy and cosmos | Daily 6 PM |
| 167 | New discoveries digest | D1 Astronomy and cosmos | Daily |
| 168 | Astronomy Picture of the Day saver | D1 Astronomy and cosmos | Daily |
| 169 | Launch schedule tracker | D2 Space exploration and aerospace | Daily + 1h before launch |
| 170 | ISRO and Indian space-startup news | D2 Space exploration and aerospace | Daily |
| 171 | Satellite and ISS tracker | D2 Space exploration and aerospace | On demand / daily |
| 172 | Physics breakthroughs digest | D3 Physics | Daily |
| 173 | Nobel and major prize watcher | D3 Physics | Seasonal |
| 174 | Concept-of-the-day card | D3 Physics | Daily |
| 175 | Materials and battery research radar | D4 Chemistry and materials | Daily |
| 176 | Chemical safety and regulation alerts | D4 Chemistry and materials | Weekly |
| 177 | Compound lookup bot | D4 Chemistry and materials | On demand |
| 178 | Earthquake alert (India and world) | D5 Earth science and geology | Every 5 min |
| 179 | Volcano and landslide weekly | D5 Earth science and geology | Weekly |
| 180 | Mining and minerals news | D5 Earth science and geology | Weekly |
| 181 | Ocean state and tsunami alerts | D6 Oceans and oceanography | Every 30 min |
| 182 | Marine heatwave and coral bleaching watch | D6 Oceans and oceanography | Monthly |
| 183 | Ocean exploration live-dive notifier | D6 Oceans and oceanography | Real-time |
| 184 | Kanpur weather + monsoon tracker | D7 Weather and climate | Daily + on warnings |
| 185 | Cyclone tracker | D7 Weather and climate | Every 3 h in season |
| 186 | Global climate monthly | D7 Weather and climate | Monthly |
| 187 | Biology paper digest | D8 Biology and genetics | Daily |
| 188 | Protein structure lookup bot | D8 Biology and genetics | On demand |
| 189 | Biotech funding and approvals | D8 Biology and genetics | Daily |
| 190 | Plant ID helper | D9 Plants and botany | On demand |
| 191 | Crop disease early warning | D9 Plants and botany | Weekly |
| 192 | Botany news digest | D9 Plants and botany | Weekly |
| 193 | Wildlife news digest | D10 Animals and zoology | Daily |
| 194 | Local bird sightings | D10 Animals and zoology | Weekly |
| 195 | IUCN status change watcher | D10 Animals and zoology | Monthly |
| 196 | Marine species news | D11 Marine life | Weekly |
| 197 | Fisheries and aquaculture updates | D11 Marine life | Weekly |
| 198 | Whale/turtle migration tracker | D11 Marine life | Monthly |
| 199 | Outbreak alert system | D12 Microbiology and viruses | Every 6 h |
| 200 | Variant and genomic surveillance digest | D12 Microbiology and viruses | Weekly |
| 201 | Antimicrobial resistance news | D12 Microbiology and viruses | Weekly |
| 202 | Neuroscience digest | D13 Neuroscience and the brain | Daily |
| 203 | BCI industry tracker | D13 Neuroscience and the brain | Weekly |
| 204 | Brain-data dataset watcher | D13 Neuroscience and the brain | Monthly |
| 205 | Fossil discovery digest | D14 Evolution and paleontology | Weekly |
| 206 | Ancient DNA paper tracker | D14 Evolution and paleontology | Weekly |
| 207 | Museum event notifier | D14 Evolution and paleontology | Monthly |
| 208 | Air-quality alert (AQI) | D15 Environment and ecology | Hourly |
| 209 | Environment policy watcher | D15 Environment and ecology | Daily |
| 210 | Deforestation and fire alerts | D15 Environment and ecology | Daily |
| 211 | Medical research digest | D16 Medicine and diseases | Daily |
| 212 | Drug approval and recall tracker | D16 Medicine and diseases | Weekly |
| 213 | Clinical trial watcher | D16 Medicine and diseases | Weekly |
| 214 | Health policy and scheme updates | D17 Public health and healthcare | Daily |
| 215 | Health statistics dashboard | D17 Public health and healthcare | Monthly |
| 216 | Health-tech funding tracker | D17 Public health and healthcare | Weekly |
| 217 | Psychology research digest | D18 Mental health and psychology | Weekly |
| 218 | Daily mood and focus check-in | D18 Mental health and psychology | Daily |
| 219 | Mindfulness reminder | D18 Mental health and psychology | During study blocks |
| 220 | Meal and protein logger | D19 Nutrition and diet | Per meal |
| 221 | Food safety and FSSAI alerts | D19 Nutrition and diet | Weekly |
| 222 | Nutrition science digest | D19 Nutrition and diet | Weekly |
| 223 | Workout auto-log | D20 Fitness and sports science | Daily |
| 224 | Training science digest | D20 Fitness and sports science | Weekly |
| 225 | Race and event finder | D20 Fitness and sports science | Monthly |
| 226 | Mandi price tracker | D21 Agriculture and farming | Daily |
| 227 | Farmer scheme alerts | D21 Agriculture and farming | Weekly |
| 228 | Agri-tech news | D21 Agriculture and farming | Weekly |
| 229 | Vegetable price watch (Kanpur) | D22 Fruits and vegetables | Daily |
| 230 | Seasonal produce calendar | D22 Fruits and vegetables | Monthly |
| 231 | Horticulture exports and policy | D22 Fruits and vegetables | Monthly |
| 232 | Weekly meal planner | D23 Food and cooking | Weekly |
| 233 | Recipe saver | D23 Food and cooking | On demand |
| 234 | Food industry news | D23 Food and cooking | Weekly |
| 235 | Livestock disease alerts | D24 Veterinary and livestock | Weekly |
| 236 | Dairy price and industry tracker | D24 Veterinary and livestock | Weekly |
| 237 | Livestock scheme updates | D24 Veterinary and livestock | Monthly |
| 238 | Maths paper and problem digest | D25 Mathematics | Daily |
| 239 | GATE DA maths practice bot | D25 Mathematics | Daily |
| 240 | Formal maths (Lean) updates | D25 Mathematics | Weekly |
| 241 | Daily philosophy card | D26 Philosophy and ethics | Daily |
| 242 | AI ethics news | D26 Philosophy and ethics | Weekly |
| 243 | New essay alert | D26 Philosophy and ethics | Daily |
| 244 | On-this-day in history | D27 History and archaeology | Daily |
| 245 | Archaeology discovery digest | D27 History and archaeology | Weekly |
| 246 | Archive new-upload watcher | D27 History and archaeology | Monthly |
| 247 | Word-of-the-day (multi-language) | D28 Languages and linguistics | Daily |
| 248 | Indian language AI tracker | D28 Languages and linguistics | Weekly |
| 249 | Language learning streak bot | D28 Languages and linguistics | Daily |
| 250 | Exam and admission notices | D29 Education and learning | Daily |
| 251 | Free course radar | D29 Education and learning | Weekly |
| 252 | EdTech industry digest | D29 Education and learning | Weekly |
| 253 | Festival and panchang calendar | D30 Religion and spirituality | Monthly |
| 254 | Daily verse or teaching | D30 Religion and spirituality | Daily |
| 255 | Religion news digest | D30 Religion and spirituality | Weekly |
| 256 | AI news firehose → top 10 | D31 Artificial intelligence | Daily |
| 257 | New model tracker | D31 Artificial intelligence | Daily |
| 258 | AI paper radar (your topics) | D31 Artificial intelligence | Daily |
| 259 | AI tool and API price tracker | D31 Artificial intelligence | Weekly |
| 260 | Critical CVE alerts for your stack | D32 Cybersecurity and hacking | Hourly |
| 261 | Security news digest | D32 Cybersecurity and hacking | Daily |
| 262 | Bug bounty programme watcher | D32 Cybersecurity and hacking | Daily |
| 263 | Breach check for your emails | D32 Cybersecurity and hacking | Weekly |
| 264 | Release notes watcher | D33 Software and programming | Daily |
| 265 | Dependency update bot | D33 Software and programming | Weekly |
| 266 | Dev news digest | D33 Software and programming | Daily |
| 267 | Semiconductor India tracker | D34 Electronics and semiconductors | Weekly |
| 268 | Chip industry digest | D34 Electronics and semiconductors | Daily |
| 269 | Component price and stock alert | D34 Electronics and semiconductors | Weekly |
| 270 | Robotics research digest | D35 Robotics and automation | Weekly |
| 271 | ROS package release watcher | D35 Robotics and automation | Weekly |
| 272 | Drone rules alert (India) | D35 Robotics and automation | Monthly |
| 273 | Indian power and renewables dashboard | D36 Energy | Daily |
| 274 | Fuel price tracker | D36 Energy | Daily |
| 275 | Clean-energy policy digest | D36 Energy | Weekly |
| 276 | Infrastructure project tracker | D37 Engineering and infrastructure | Weekly |
| 277 | Government tender alerts | D37 Engineering and infrastructure | Daily |
| 278 | Engineering standards updates | D37 Engineering and infrastructure | Monthly |
| 279 | Train status and ticket helper | D38 Transport and mobility | On travel |
| 280 | EV market tracker | D38 Transport and mobility | Monthly |
| 281 | Flight price tracker | D38 Transport and mobility | Daily |
| 282 | Internet outage monitor | D39 Telecom and internet | Real-time |
| 283 | Telecom policy digest | D39 Telecom and internet | Weekly |
| 284 | Speed test logger | D39 Telecom and internet | Hourly |
| 285 | Funding deal tracker (India) | D40 Startups and founders | Daily |
| 286 | New product launch digest | D40 Startups and founders | Daily |
| 287 | Accelerator deadline calendar | D40 Startups and founders | Weekly |
| 288 | Founder essay reader | D40 Startups and founders | Weekly |
| 289 | Business news digest | D41 Business and management | Daily |
| 290 | Company annual report summariser | D41 Business and management | On release |
| 291 | Competitor watch | D41 Business and management | Weekly |
| 292 | Macro dashboard (India) | D42 Finance and economics | Weekly |
| 293 | RBI and budget alerts | D42 Finance and economics | Event-based |
| 294 | Personal-finance rule changes | D42 Finance and economics | Quarterly |
| 295 | Job aggregator (your profile) | D43 Jobs and careers | Daily |
| 296 | Layoff and hiring-trend tracker | D43 Jobs and careers | Weekly |
| 297 | Salary benchmark updater | D43 Jobs and careers | Monthly |
| 298 | Supreme Court and HC judgment digest | D44 Law and justice | Daily |
| 299 | New laws and rules tracker | D44 Law and justice | Weekly |
| 300 | Case status checker | D44 Law and justice | Weekly |
| 301 | Parliament tracker | D45 Politics and government | Weekly (daily in session) |
| 302 | Balanced news digest | D45 Politics and government | Daily |
| 303 | Government scheme finder | D45 Politics and government | Weekly |
| 304 | Defence news digest | D46 Defence and military | Daily |
| 305 | Defence tender and iDEX tracker | D46 Defence and military | Weekly |
| 306 | Conflict monitor | D46 Defence and military | Weekly |
| 307 | Social data watcher | D47 Society and human rights | Monthly |
| 308 | Rights and society news digest | D47 Society and human rights | Weekly |
| 309 | NGO opportunity radar | D47 Society and human rights | Weekly |
| 310 | Book and literature digest | D48 Arts and literature | Weekly |
| 311 | Event and exhibition alerts | D48 Arts and literature | Monthly |
| 312 | Daily poem or art card | D48 Arts and literature | Daily |
| 313 | Cricket live score alerts | D49 Entertainment and sports | Live during matches |
| 314 | OTT release tracker | D49 Entertainment and sports | Weekly |
| 315 | Box office tracker | D49 Entertainment and sports | Weekly |
| 316 | Flight and train deal alerts | D50 Travel, geography and cultures | Daily |
| 317 | Visa and travel advisory watcher | D50 Travel, geography and cultures | Weekly |
| 318 | Weekend getaway suggester | D50 Travel, geography and cultures | Weekly |
| 319 | Daily market brief | D51 Trading and investing | Twice daily |
| 320 | Learning-first strategy lab | D51 Trading and investing | On demand |
| 321 | Scam-tip filter | D51 Trading and investing | Weekly |
| 322 | Property price tracker | D52 Real estate and property | Monthly |
| 323 | RERA project checker | D52 Real estate and property | On demand |
| 324 | Home-loan rate tracker | D52 Real estate and property | Monthly |
| 325 | Ad library spy | D53 Marketing and advertising | Weekly |
| 326 | SEO rank and traffic tracker | D53 Marketing and advertising | Weekly |
| 327 | Marketing news digest | D53 Marketing and advertising | Weekly |
| 328 | Game release and deal tracker | D54 Gaming and esports | Weekly |
| 329 | Esports schedule (India) | D54 Gaming and esports | Weekly |
| 330 | Game-dev tech digest | D54 Gaming and esports | Weekly |
| 331 | Price-drop alerts | D55 Fashion and beauty | Daily |
| 332 | Skincare ingredient checker | D55 Fashion and beauty | On demand |
| 333 | Fashion business digest | D55 Fashion and beauty | Weekly |
| 334 | Design inspiration feed | D56 Architecture and design | Weekly |
| 335 | UI pattern saver | D56 Architecture and design | On save |
| 336 | Accessibility checker for your sites | D56 Architecture and design | On deploy |
| 337 | Family birthday and event reminders | D57 Parenting, family and relationships | As due |
| 338 | Elder-care check-in | D57 Parenting, family and relationships | Weekly |
| 339 | Family finance and documents vault | D57 Parenting, family and relationships | Monthly |
| 340 | Cyber-fraud and scam alerts | D58 Crime and forensics | Weekly |
| 341 | Local safety news (Kanpur) | D58 Crime and forensics | Daily |
| 342 | Forensics and OSINT learning feed | D58 Crime and forensics | Weekly |
| 343 | Disaster early-warning hub | D59 Disasters and emergency management | Real-time |
| 344 | Global disaster digest | D59 Disasters and emergency management | Daily |
| 345 | Heatwave/health advisory | D59 Disasters and emergency management | Summer daily |
| 346 | Daily plan generator | D60 Personal development and productivity | Daily 7 AM |
| 347 | Focus-time tracker | D60 Personal development and productivity | Daily |
| 348 | Book-notes reviewer | D60 Personal development and productivity | Daily |
| 349 | Episode and chapter release alerts | D61 Anime, manga and comics | Daily |
| 350 | Seasonal anime chart | D61 Anime, manga and comics | Seasonal |
| 351 | Anime industry news | D61 Anime, manga and comics | Weekly |
| 352 | Creator platform update tracker | D62 Content creation and the creator economy | Weekly |
| 353 | Channel analytics digest | D62 Content creation and the creator economy | Weekly |
| 354 | Viral format finder | D62 Content creation and the creator economy | Weekly |
| 355 | Trend radar | D63 Market research and consumer trends | Weekly |
| 356 | Review miner | D63 Market research and consumer trends | Monthly |
| 357 | Survey response analyser | D63 Market research and consumer trends | On survey close |
| 358 | Competitor price tracker | D64 E-commerce and retail | Daily |
| 359 | Marketplace policy watcher | D64 E-commerce and retail | Weekly |
| 360 | Order and inventory sync | D64 E-commerce and retail | Real-time |
| 361 | Crypto market brief | D65 Crypto, blockchain and Web3 | Daily |
| 362 | Web3 dev and bounty radar | D65 Crypto, blockchain and Web3 | Daily |
| 363 | Crypto regulation India | D65 Crypto, blockchain and Web3 | Weekly |
| 364 | Trend and meme watcher | D66 Social media and internet culture | Daily |
| 365 | Platform policy tracker | D66 Social media and internet culture | Weekly |
| 366 | Fact-check alerts | D66 Social media and internet culture | Daily |
| 367 | Multi-source headline board | D67 News media and journalism | Hourly |
| 368 | Press freedom and media business digest | D67 News media and journalism | Weekly |
| 369 | Story-follow tracker | D67 News media and journalism | Real-time |
| 370 | Quantum research digest | D68 Quantum technology | Weekly |
| 371 | India National Quantum Mission tracker | D68 Quantum technology | Monthly |
| 372 | Quantum learning challenge alerts | D68 Quantum technology | Monthly |
| 373 | XR news digest | D69 AR, VR and the metaverse | Weekly |
| 374 | XR SDK release watcher | D69 AR, VR and the metaverse | Monthly |
| 375 | Gaussian splatting / 3D AI tracker | D69 AR, VR and the metaverse | Weekly |
| 376 | New dataset alerts | D70 Data science and big data | Weekly |
| 377 | Kaggle competition tracker | D70 Data science and big data | Daily |
| 378 | Data engineering tool digest | D70 Data science and big data | Weekly |
| 379 | Industrial output tracker | D71 Manufacturing and industry | Monthly |
| 380 | PLI and MSME scheme alerts | D71 Manufacturing and industry | Monthly |
| 381 | Manufacturing tech digest | D71 Manufacturing and industry | Weekly |
| 382 | Freight rate tracker | D72 Supply chain and logistics | Weekly |
| 383 | Shipment tracking bot | D72 Supply chain and logistics | On demand |
| 384 | Supply chain disruption alerts | D72 Supply chain and logistics | Daily |
| 385 | Longevity research digest | D73 Longevity and ageing science | Weekly |
| 386 | Health checkup reminder | D73 Longevity and ageing science | Yearly |
| 387 | Supplement evidence checker | D73 Longevity and ageing science | On demand |
| 388 | Rural scheme tracker | D74 Rural development | Monthly |
| 389 | Village data lookup | D74 Rural development | On demand |
| 390 | Rural innovation stories | D74 Rural development | Weekly |
| 391 | Culture story digest | D75 Anthropology and human cultures | Weekly |
| 392 | Festival and cultural event calendar | D75 Anthropology and human cultures | Monthly |
| 393 | Language and tribe data explorer | D75 Anthropology and human cultures | On demand |
| 394 | Accessibility audit bot | D76 Disability and accessibility | On demand |
| 395 | Disability scheme alerts | D76 Disability and accessibility | Monthly |
| 396 | Assistive-tech news | D76 Disability and accessibility | Monthly |
| 397 | Plant-watering reminders | D77 Home, DIY and gardening | Daily |
| 398 | Home-automation hub | D77 Home, DIY and gardening | Continuous |
| 399 | Appliance deal tracker | D77 Home, DIY and gardening | Daily |
| 400 | Chess puzzle and game review | D78 Hobbies and collecting | Daily |
| 401 | Collector price tracker | D78 Hobbies and collecting | Monthly |
| 402 | Hobby event finder | D78 Hobbies and collecting | Weekly |
| 403 | UAP/UFO report digest | D79 Mysteries and the unexplained | Monthly |
| 404 | Skeptic check bot | D79 Mysteries and the unexplained | On demand |
| 405 | Unsolved-mystery reading list | D79 Mysteries and the unexplained | Weekly |
| 406 | Emerging tech radar | D80 Futurism and emerging trends | Weekly |
| 407 | Forecast tracker | D80 Futurism and emerging trends | Weekly |
| 408 | Gartner-style hype tracker | D80 Futurism and emerging trends | Monthly |
| 409 | CSR and grant opportunity alerts | D81 Philanthropy and social impact | Weekly |
| 410 | Impact startup digest | D81 Philanthropy and social impact | Weekly |
| 411 | Donation tracker (80G) | D81 Philanthropy and social impact | On donation |
| 412 | Tax deadline calendar | D82 Accounting and taxation | As due |
| 413 | Expense and invoice auto-bookkeeping | D82 Accounting and taxation | Daily |
| 414 | Tax rule change digest | D82 Accounting and taxation | Weekly |
| 415 | Policy renewal reminders | D83 Insurance | As due |
| 416 | IRDAI rule updates | D83 Insurance | Monthly |
| 417 | Claim settlement ratio tracker | D83 Insurance | Yearly |
| 418 | Car/bike launch and price tracker | D84 Automobiles and motorsport | Weekly |
| 419 | F1 and MotoGP race alerts | D84 Automobiles and motorsport | Race weekends |
| 420 | Vehicle challan and PUC reminder | D84 Automobiles and motorsport | Monthly |
| 421 | Trek weather and permit alerts | D85 Adventure and outdoor activities | Before treks |
| 422 | Trek batch opening alerts | D85 Adventure and outdoor activities | Weekly |
| 423 | Outdoor safety digest | D85 Adventure and outdoor activities | Monthly |
| 424 | Event discovery (tech and startup) | D86 Events and weddings | Weekly |
| 425 | Event reminder + ticket saver | D86 Events and weddings | On booking |
| 426 | Wedding/event budget tracker | D86 Events and weddings | On update |
| 427 | Coffee/tea price tracker | D87 Beverages | Weekly |
| 428 | Beverage industry digest | D87 Beverages | Weekly |
| 429 | Brew log | D87 Beverages | On brew |
| 430 | Gold and silver rate alert | D88 Jewellery, watches and luxury | Daily |
| 431 | Sovereign Gold Bond / gold ETF tracker | D88 Jewellery, watches and luxury | Monthly |
| 432 | Luxury market digest | D88 Jewellery, watches and luxury | Monthly |
| 433 | Panchang and festival card | D89 Astrology and traditional beliefs | Daily |
| 434 | Real sky vs astrology card | D89 Astrology and traditional beliefs | Weekly |
| 435 | Claim evaluation reader | D89 Astrology and traditional beliefs | Monthly |
| 436 | Research funding and fellowship alerts | D90 Science and research ecosystem | Weekly |
| 437 | Citation and paper tracker for you | D90 Science and research ecosystem | Weekly |
| 438 | Retraction and research-integrity watch | D90 Science and research ecosystem | Weekly |
| 439 | Visa bulletin and processing-time tracker | D91 Immigration, visas and the diaspora | Monthly |
| 440 | Scholarship and study-abroad deadlines | D91 Immigration, visas and the diaspora | Monthly |
| 441 | Immigration rule change alerts | D91 Immigration, visas and the diaspora | Weekly |
| 442 | Satellite imagery watcher | D92 Geospatial technology and mapping | Weekly |
| 443 | OSM edit tracker for Kanpur | D92 Geospatial technology and mapping | Weekly |
| 444 | GIS tool release digest | D92 Geospatial technology and mapping | Monthly |
| 445 | Sea-ice and glacier tracker | D93 Polar regions and extreme environments | Monthly |
| 446 | Indian Antarctic expedition updates | D93 Polar regions and extreme environments | Monthly |
| 447 | Extreme environment science digest | D93 Polar regions and extreme environments | Monthly |
| 448 | Declassified document alerts | D94 Intelligence and espionage | Monthly |
| 449 | OSINT tool digest | D94 Intelligence and espionage | Monthly |
| 450 | Security policy briefing | D94 Intelligence and espionage | Weekly |
| 451 | Women's health research digest | D95 Women's and reproductive health | Monthly |
| 452 | Screening and vaccine reminders for family | D95 Women's and reproductive health | As due |
| 453 | Maternal health scheme updates | D95 Women's and reproductive health | Monthly |
| 454 | Pet care reminders | D96 Pets and pet care | As due |
| 455 | Pet food recall alerts | D96 Pets and pet care | Monthly |
| 456 | Adoption listing alerts | D96 Pets and pet care | Weekly |
| 457 | STEM competition alerts for students | D97 Kids, toys and youth | Monthly |
| 458 | Toy and product safety recalls | D97 Kids, toys and youth | Monthly |
| 459 | Kids learning content picker | D97 Kids, toys and youth | Weekly |
| 460 | Labour law and PF updates | D98 Work, labour and workplace | Monthly |
| 461 | Workplace trend digest | D98 Work, labour and workplace | Weekly |
| 462 | PF passbook checker | D98 Work, labour and workplace | Monthly |
| 463 | New book alerts from favourite authors | D99 Books and publishing | Monthly |
| 464 | Reading tracker and notes | D99 Books and publishing | Weekly |
| 465 | Publishing industry digest | D99 Books and publishing | Monthly |
| 466 | Golden-hour and weather planner | D100 Photography and filmmaking | Daily |
| 467 | Photo backup and organiser | D100 Photography and filmmaking | Continuous |
| 468 | Film festival and contest deadlines | D100 Photography and filmmaking | Monthly |

---

<a id="core"></a>
# Core engine — build these first (they power everything else)  (#1–#20)

### #1 · Master RSS/Atom news collector

Pulls every RSS/Atom feed from your 15,000-source files (news sites, blogs, journals, YouTube channels via their RSS) into one database, removes duplicates by URL and title similarity.

- **Sources:** All sites with RSS; YouTube channel RSS (youtube.com/feeds/videos.xml?channel_id=…); Substack /feed; Medium /feed
- **Tools / how:** n8n RSS node or Python feedparser + Postgres/Supabase; run on GitHub Actions cron (free)
- **Runs:** Every 30–60 min  ·  **You get:** News table in Postgres

### #2 · Source registry sync

Reads all 101 domain .md files, extracts each source (name, URL, section, domain) into a database so every other automation knows what to watch.

- **Sources:** Your Domain_Sources_v2 files
- **Tools / how:** Python regex parser → Postgres/SQLite; re-run on every file update
- **Runs:** On change  ·  **You get:** Sources table

### #3 · Feed auto-discovery

For sites without a known feed, checks /feed, /rss, /atom.xml and HTML link tags to find hidden RSS feeds; flags sites that need an API or page-change tracker instead.

- **Sources:** All 15,000 sources
- **Tools / how:** Python requests + BeautifulSoup; respects robots.txt
- **Runs:** Weekly  ·  **You get:** Feed URL list

### #4 · Page-change watcher

Tracks pages with no RSS (government notices, scheme pages, pricing pages) and alerts you when the content changes, with a highlighted diff.

- **Sources:** Gov portals, pricing pages, exam and scheme pages
- **Tools / how:** changedetection.io (self-hosted) or Visualping; n8n webhook
- **Runs:** Every 6–24 h  ·  **You get:** Diff alert on Telegram

### #5 · AI summariser

Takes each new article and writes a 2–3 line summary, tags it with domain number, topic and importance score (1–5).

- **Sources:** Output of the collector
- **Tools / how:** LLM API (Claude/GPT/Gemini) or a local model via Ollama; n8n AI node
- **Runs:** On each new item  ·  **You get:** Summaries + tags

### #6 · Importance ranker

Scores items by source trust, number of outlets covering the same story, keyword match to your interests and recency, so only the top items reach you.

- **Sources:** Summarised items
- **Tools / how:** Python scoring + embeddings similarity (sentence-transformers)
- **Runs:** Hourly  ·  **You get:** Ranked feed

### #7 · Story clusterer

Groups articles about the same event from different sources into one story card so you read it once, with links to all versions.

- **Sources:** News table
- **Tools / how:** Embeddings + HDBSCAN/cosine similarity
- **Runs:** Hourly  ·  **You get:** Story clusters

### #8 · Daily morning digest

Sends one clean digest per morning: top 10 world stories, top 3 per chosen domain, key numbers (markets, weather, AQI) and deadlines.

- **Sources:** All pipelines
- **Tools / how:** n8n → Telegram bot, email (Resend/Gmail) and Notion page
- **Runs:** Daily 7:00 AM IST  ·  **You get:** Telegram + email digest

### #9 · Weekly deep-dive report

Every Sunday, builds a longer report per domain: biggest stories, new papers, new tools, trends up/down vs last week.

- **Sources:** News, papers, repos tables
- **Tools / how:** Python + LLM → Markdown/PDF → email
- **Runs:** Weekly  ·  **You get:** PDF/Markdown report

### #10 · Keyword and entity alerts

Instant alert when your watch-words appear (e.g. "Rust", "GATE 2027", "Startup India Seed Fund", company names, "layoffs").

- **Sources:** All feeds
- **Tools / how:** Postgres full-text search or Meilisearch + n8n
- **Runs:** Real-time  ·  **You get:** Telegram alert

### #11 · Telegram command bot

Ask your system from your phone: "/news ai", "/papers rag", "/price btc", "/jobs rust" returns the latest items instantly.

- **Sources:** Your database
- **Tools / how:** python-telegram-bot or teloxide (Rust)
- **Runs:** On demand  ·  **You get:** Chat replies

### #12 · Search engine over everything

Full-text + semantic search over every saved article, paper and post, so you can find anything you've ever collected.

- **Sources:** Database
- **Tools / how:** Meilisearch/Typesense + pgvector
- **Runs:** Always on  ·  **You get:** Search UI

### #13 · Personal dashboard

One web page showing live digest, markets, weather, deadlines, habit and business metrics.

- **Sources:** All tables
- **Tools / how:** Streamlit or your own Next.js/Leptos app
- **Runs:** Live  ·  **You get:** Web dashboard

### #14 · Read-later and highlights sync

Anything you star goes to a reading list; your highlights sync to Notion/Obsidian for revision.

- **Sources:** Digest, Readwise/Omnivore alternatives
- **Tools / how:** n8n + Notion/Obsidian API
- **Runs:** On save  ·  **You get:** Notes

### #15 · Knowledge base builder (RAG)

Stores all summaries and papers in a vector database so you can chat with your own news archive ("what happened in Indian EV policy this year?").

- **Sources:** Database
- **Tools / how:** pgvector/Qdrant + LLM
- **Runs:** Continuous  ·  **You get:** Personal RAG chatbot

### #16 · Duplicate and spam filter

Removes reposts, clickbait, sponsored posts and low-quality sources automatically.

- **Sources:** News table
- **Tools / how:** Rules + small classifier
- **Runs:** On ingest  ·  **You get:** Clean feed

### #17 · Broken-link checker

Checks every source URL in your 101 files monthly and reports dead or moved links so your lists stay clean.

- **Sources:** Source registry
- **Tools / how:** Python async HTTP HEAD/GET
- **Runs:** Monthly  ·  **You get:** Broken-link report

### #18 · Translation layer

Translates Hindi and other-language sources to English (or English to Hindi) in summaries.

- **Sources:** Hindi news, regional sources
- **Tools / how:** LLM or IndicTrans2 (AI4Bharat)
- **Runs:** On ingest  ·  **You get:** Translated summaries

### #19 · Backup and archive

Nightly backup of database and snapshots of important pages to the Wayback Machine.

- **Sources:** Database, key pages
- **Tools / how:** pg_dump → cloud storage; archive.org Save Page Now API
- **Runs:** Daily  ·  **You get:** Backups

### #20 · Health monitor

Alerts you if any automation fails, a feed stops updating or API quota is near.

- **Sources:** All workflows
- **Tools / how:** n8n error workflow + Uptime Kuma
- **Runs:** Continuous  ·  **You get:** Failure alerts

---

<a id="trade"></a>
# Stock market (India) automations — data, alerts and discipline (not "auto-profit")  (#21–#40)

### #21 · Market open/close brief

Before 9:15 AM and after 3:30 PM IST sends Nifty/Sensex/Bank Nifty levels, top gainers/losers, FII/DII flows, global cues (US futures, crude, USD/INR).

- **Sources:** NSE/BSE data via broker API (Kite Connect/Upstox/Dhan), Moneycontrol/ET Markets RSS, FRED
- **Tools / how:** Python + broker API + n8n → Telegram
- **Runs:** Daily 8:45 AM & 4:00 PM  ·  **You get:** Market brief

### #22 · Watchlist price alerts

Alerts when your watchlist stocks cross price levels, % moves or 52-week highs/lows.

- **Sources:** Broker WebSocket (Kite Ticker/Upstox)
- **Tools / how:** Python/Rust WebSocket client
- **Runs:** Real-time  ·  **You get:** Telegram alert

### #23 · Corporate announcements tracker

Pulls results, dividends, bonus, splits, buybacks, board meetings for your watchlist and summarises them.

- **Sources:** BSE/NSE corporate announcement RSS, Trendlyne
- **Tools / how:** Feed collector + LLM summary
- **Runs:** Hourly  ·  **You get:** Announcement digest

### #24 · Quarterly results summariser

When a company posts results, extracts revenue, profit, margins, YoY growth from the filing PDF and compares with last year.

- **Sources:** BSE filings PDFs, Screener.in
- **Tools / how:** PDF parser (pdfplumber) + LLM
- **Runs:** On filing  ·  **You get:** Results card

### #25 · Screener runner

Runs your saved fundamental screens (ROE > 15%, low debt, growth) daily and shows new names entering/leaving.

- **Sources:** Screener.in, Tickertape, Chartink
- **Tools / how:** Screener exports/Chartink alerts + Sheets
- **Runs:** Daily  ·  **You get:** New screen hits

### #26 · Technical scanner

Scans Nifty 500 for your chart setups (breakouts, moving-average crossovers, RSI levels) end-of-day.

- **Sources:** Broker historical data API
- **Tools / how:** Python pandas-ta/TA-Lib
- **Runs:** Daily after close  ·  **You get:** Setup list

### #27 · Mutual fund NAV tracker

Tracks NAVs of your funds and SIP returns (XIRR) automatically.

- **Sources:** AMFI NAV text file (amfiindia.com)
- **Tools / how:** Python + Sheets
- **Runs:** Daily  ·  **You get:** Portfolio sheet

### #28 · Portfolio and P&L dashboard

Pulls holdings and trades, shows allocation, P&L, XIRR vs Nifty benchmark.

- **Sources:** Broker holdings API, Groww/Zerodha console exports
- **Tools / how:** Python + Streamlit
- **Runs:** Daily  ·  **You get:** Dashboard

### #29 · Trade journal auto-logger

Every executed trade is logged with entry, exit, reason, screenshot link and emotion tag; weekly win-rate and mistakes report.

- **Sources:** Broker order API
- **Tools / how:** n8n + Notion/Sheets
- **Runs:** On trade  ·  **You get:** Journal + weekly review

### #30 · Risk-rule guard

Warns you if a position exceeds your max % of capital, if daily loss limit is hit, or if you trade F&O beyond your plan.

- **Sources:** Broker positions API
- **Tools / how:** Python rules engine → Telegram
- **Runs:** Real-time  ·  **You get:** Risk alert

### #31 · IPO tracker

Upcoming IPOs, dates, price band, subscription status, grey-market chatter flagged as unofficial.

- **Sources:** NSE/BSE IPO pages, Chittorgarh, Moneycontrol IPO RSS
- **Tools / how:** Page watcher + summary
- **Runs:** Daily  ·  **You get:** IPO calendar

### #32 · Economic calendar alerts

RBI policy, CPI/WPI, GDP, US Fed, US CPI — reminders plus actual vs expected after release.

- **Sources:** RBI, MoSPI, Investing.com calendar, FRED API
- **Tools / how:** n8n + page watcher
- **Runs:** Event-based  ·  **You get:** Macro alerts

### #33 · SEBI and exchange circulars

Alerts on new SEBI circulars and exchange rule changes (F&O rules, margin rules, algo rules).

- **Sources:** sebi.gov.in, NSE circulars
- **Tools / how:** Page watcher + LLM summary
- **Runs:** Daily  ·  **You get:** Regulation digest

### #34 · Options chain snapshot

Saves option chain snapshots (OI, PCR, max pain) for Nifty/Bank Nifty to study later — for learning, not blind signals.

- **Sources:** Broker option chain API / NSE (respect terms)
- **Tools / how:** Python + Postgres
- **Runs:** Every 15 min in market hours  ·  **You get:** OI history

### #35 · Backtesting pipeline

Tests a trading idea on 5–10 years of historical data with costs and slippage before any real money.

- **Sources:** Broker historical data, yfinance (.NS symbols)
- **Tools / how:** Backtrader/vectorbt/QuantConnect
- **Runs:** On demand  ·  **You get:** Backtest report

### #36 · Paper-trading bot

Runs your strategy with fake money on live data for 1–3 months to see if it really works.

- **Sources:** Broker API sandbox or your own simulator
- **Tools / how:** Python/Rust
- **Runs:** Market hours  ·  **You get:** Paper P&L

### #37 · Earnings-call transcript digest

Summarises management commentary from concall transcripts for your watchlist.

- **Sources:** Company IR pages, Trendlyne, Screener docs
- **Tools / how:** PDF + LLM
- **Runs:** On release  ·  **You get:** Concall notes

### #38 · Insider and bulk deal tracker

Tracks promoter buying/selling, bulk and block deals.

- **Sources:** NSE/BSE bulk deal pages, SAST disclosures
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Deals list

### #39 · News sentiment meter

Scores daily news sentiment for each watchlist stock from headlines (informational only).

- **Sources:** News collector
- **Tools / how:** FinBERT or LLM classifier
- **Runs:** Hourly  ·  **You get:** Sentiment score

### #40 · Tax-harvest and capital-gains helper

Estimates short/long-term capital gains for the year and flags tax-loss harvesting chances (confirm with a CA).

- **Sources:** Broker tax P&L export
- **Tools / how:** Python
- **Runs:** Monthly / March  ·  **You get:** Tax sheet

---

<a id="crypto"></a>
# Crypto automations — prices, on-chain data, alerts and safety  (#41–#55)

### #41 · Crypto price and dominance brief

BTC, ETH, SOL and your coins: price, 24h change, market cap, BTC dominance, fear & greed index.

- **Sources:** CoinGecko API, alternative.me Fear & Greed API
- **Tools / how:** Python + n8n → Telegram
- **Runs:** Daily + on big moves  ·  **You get:** Crypto brief

### #42 · Price and % move alerts

Alerts on price levels or sudden % moves in your watchlist.

- **Sources:** Binance/CoinDCX WebSocket, CoinGecko
- **Tools / how:** Python/Rust WebSocket
- **Runs:** Real-time  ·  **You get:** Alert

### #43 · Portfolio tracker

Pulls balances from exchanges and wallets, shows total value, P&L and allocation.

- **Sources:** Exchange read-only APIs, Etherscan/Solscan APIs, DeBank
- **Tools / how:** Python + dashboard
- **Runs:** Hourly  ·  **You get:** Portfolio view

### #44 · Indian crypto tax tracker

Calculates 30% tax on gains and 1% TDS per trade record for Indian rules (confirm with a CA).

- **Sources:** Exchange trade exports
- **Tools / how:** Python/KoinX-style logic
- **Runs:** Monthly  ·  **You get:** Tax report

### #45 · Whale and large-transfer alerts

Alerts when very large transfers move to/from exchanges for coins you hold.

- **Sources:** Whale Alert API, Etherscan API, Arkham
- **Tools / how:** API polling
- **Runs:** Real-time  ·  **You get:** Whale alert

### #46 · DeFi yield and TVL tracker

Tracks TVL and yields of protocols you use; alerts on sudden TVL drops (possible risk).

- **Sources:** DefiLlama API
- **Tools / how:** Python
- **Runs:** Hourly  ·  **You get:** TVL chart

### #47 · Hack and exploit watcher

Alerts if a protocol, bridge or exchange you use is hacked or paused.

- **Sources:** Rekt News, DeFiLlama hacks, X accounts via RSS bridges
- **Tools / how:** Feed + keyword alerts
- **Runs:** Real-time  ·  **You get:** Security alert

### #48 · Token unlock calendar

Warns before big token unlocks that can move prices.

- **Sources:** Token Unlocks/CoinGecko pages
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Unlock calendar

### #49 · Gas fee notifier

Tells you when Ethereum gas is low enough to transact cheaply.

- **Sources:** Etherscan Gas Tracker API
- **Tools / how:** API poll
- **Runs:** Every 10 min  ·  **You get:** Gas alert

### #50 · Funding rate and open-interest monitor

Tracks perpetual funding rates and OI as a sentiment/leverage gauge (learning use).

- **Sources:** Binance/Bybit public APIs, Coinglass
- **Tools / how:** Python
- **Runs:** Hourly  ·  **You get:** Leverage chart

### #51 · Airdrop and scam filter

Flags new tokens in your wallet or DMs that look like scams (fake airdrops, approval drainers).

- **Sources:** Wallet address, token lists, Revoke.cash
- **Tools / how:** Python checks + alerts
- **Runs:** Daily  ·  **You get:** Scam warning

### #52 · Approval (allowance) cleaner reminder

Lists risky unlimited token approvals in your wallets and reminds you to revoke.

- **Sources:** Etherscan/Revoke.cash
- **Tools / how:** API check
- **Runs:** Weekly  ·  **You get:** Revoke list

### #53 · On-chain metrics digest

Weekly active addresses, exchange flows, stablecoin supply trends.

- **Sources:** Glassnode free charts, DefiLlama stablecoins API, Dune queries
- **Tools / how:** Dune API + Python
- **Runs:** Weekly  ·  **You get:** On-chain report

### #54 · Regulation watcher (India and global)

Alerts on RBI, SEBI, FIU-IND, tax and global (SEC, EU MiCA) crypto rule changes.

- **Sources:** Government sites, CoinDesk/The Block RSS
- **Tools / how:** Feed + keywords
- **Runs:** Daily  ·  **You get:** Regulation digest

### #55 · Crypto backtest and paper bot

Test and paper-trade crypto strategies before any real money.

- **Sources:** Exchange historical klines API
- **Tools / how:** Freqtrade/Backtrader in dry-run mode
- **Runs:** On demand  ·  **You get:** Backtest/paper P&L

---

<a id="o1"></a>
# Option 1 · AI freelancing  (#56–#67)

### #56 · Upwork job radar

Watches Upwork searches (RAG, LLM, FastAPI, Rust, Next.js) and pings you within minutes of a matching post, with budget and client history.

- **Sources:** Upwork saved-search RSS/alerts, Contra, Freelancer
- **Tools / how:** n8n RSS + filter → Telegram
- **Runs:** Every 10–15 min  ·  **You get:** Job alert

### #57 · Job fit scorer

Scores each job 1–10 on skill match, budget, client rating and spend so you only bid on the best.

- **Sources:** Job radar output
- **Tools / how:** LLM + rules
- **Runs:** On new job  ·  **You get:** Ranked job list

### #58 · Proposal first-draft writer

Drafts a tailored proposal opening (their problem + your matching demo link); you edit and send.

- **Sources:** Job text, your portfolio list
- **Tools / how:** LLM prompt template in n8n
- **Runs:** On demand  ·  **You get:** Draft proposal

### #59 · Portfolio auto-updater

When you push a new demo repo, updates your portfolio site and profile project list.

- **Sources:** GitHub API
- **Tools / how:** GitHub Actions → site rebuild
- **Runs:** On push  ·  **You get:** Updated portfolio

### #60 · Proposal tracker

Logs every proposal, reply and outcome; computes reply and win rate weekly.

- **Sources:** Your sent proposals
- **Tools / how:** Google Sheets + n8n
- **Runs:** Daily  ·  **You get:** Win-rate report

### #61 · Follow-up reminders

Reminds you to follow up on proposals and quiet clients after 3 and 7 days.

- **Sources:** Tracker sheet
- **Tools / how:** n8n schedule
- **Runs:** Daily  ·  **You get:** Reminder

### #62 · Invoice and payment reminders

Creates invoices at each milestone and nudges unpaid ones.

- **Sources:** Project milestones
- **Tools / how:** Razorpay/Zoho Invoice + n8n
- **Runs:** On milestone  ·  **You get:** Invoice + reminder

### #63 · Weekly client update

Compiles commits, tasks done and a Loom link into a clean weekly update email.

- **Sources:** GitHub, Linear/Notion
- **Tools / how:** n8n + LLM
- **Runs:** Weekly  ·  **You get:** Client email

### #64 · Review and testimonial request

After project completion asks for a review and a short testimonial, adds it to your site.

- **Sources:** Project status
- **Tools / how:** n8n email
- **Runs:** On completion  ·  **You get:** Testimonial

### #65 · Rate benchmark watcher

Tracks going rates for AI/ML roles so you know when to raise prices.

- **Sources:** Upwork job budgets, Levels.fyi, Arc.dev
- **Tools / how:** Scraped job budgets → sheet
- **Runs:** Monthly  ·  **You get:** Rate report

### #66 · Foreign payment and FIRC log

Records each foreign receipt, exchange rate and FIRC document for tax.

- **Sources:** Wise/Skydo/bank emails
- **Tools / how:** Gmail parser + Sheets
- **Runs:** On payment  ·  **You get:** Tax log

### #67 · Skill-trend radar

Shows which AI skills are rising in job posts (agents, MCP, fine-tuning, Rust) to guide what you learn next.

- **Sources:** Job posts, GitHub trending, HN "Who is hiring"
- **Tools / how:** Keyword counts over time
- **Runs:** Weekly  ·  **You get:** Skill trend chart

---

<a id="o2"></a>
# Option 2 · AI automation agency  (#68–#79)

### #68 · Local business lead finder

Pulls businesses in your niche and city (coaching institutes, clinics, real estate) with phone, website and ratings.

- **Sources:** Google Maps (Places API), IndiaMART, JustDial listings (respect terms)
- **Tools / how:** Places API + Python
- **Runs:** Weekly  ·  **You get:** Lead sheet

### #69 · Website audit bot

For each lead, checks if they have chat, WhatsApp, booking, slow site — a ready talking point for outreach.

- **Sources:** Lead websites
- **Tools / how:** Python + Lighthouse API
- **Runs:** On new lead  ·  **You get:** Audit notes

### #70 · Personalised outreach sequencer

Sends personalised WhatsApp/LinkedIn/email first messages and follow-ups, stops on reply.

- **Sources:** Lead sheet
- **Tools / how:** Instantly/Lemlist, WhatsApp Business API template messages
- **Runs:** Daily  ·  **You get:** Outreach log

### #71 · Discovery-call booking

Booking link → call → auto-creates CRM deal and sends prep questions.

- **Sources:** Cal.com
- **Tools / how:** Cal.com webhook → HubSpot/Notion
- **Runs:** On booking  ·  **You get:** CRM deal

### #72 · Proposal generator

Fills your proposal template from call notes (problem, cost, solution, price) in minutes.

- **Sources:** Call notes/transcript
- **Tools / how:** LLM + Google Docs/PandaDoc
- **Runs:** After call  ·  **You get:** Proposal doc

### #73 · Contract and advance invoice

On "yes", sends agreement for e-sign and the 50% advance link.

- **Sources:** CRM deal stage
- **Tools / how:** n8n + Zoho Sign/Docuseal + Razorpay
- **Runs:** On deal won  ·  **You get:** Signed contract

### #74 · Client onboarding flow

Collects logins, documents and brand assets through a form; creates project board and chat group.

- **Sources:** Tally form
- **Tools / how:** Tally → n8n → Notion + WhatsApp group
- **Runs:** On payment  ·  **You get:** Project workspace

### #75 · Delivery QA checklist bot

Runs test conversations/automations and checks outputs before go-live.

- **Sources:** Client automation
- **Tools / how:** Test scripts + LLM evaluator
- **Runs:** Before launch  ·  **You get:** QA report

### #76 · Monthly ROI report to client

Shows leads captured, hours saved, messages handled and money saved — proves value and reduces churn.

- **Sources:** Automation logs
- **Tools / how:** n8n → Sheets → PDF email
- **Runs:** Monthly  ·  **You get:** ROI report

### #77 · Retainer billing and dunning

Recurring invoices and automatic retries for failed payments.

- **Sources:** Razorpay Subscriptions
- **Tools / how:** Built-in + n8n alerts
- **Runs:** Monthly  ·  **You get:** Paid invoices

### #78 · Agency KPI dashboard

MRR, pipeline, close rate, churn, delivery status in one place.

- **Sources:** CRM, billing
- **Tools / how:** Streamlit/Looker Studio
- **Runs:** Live  ·  **You get:** Dashboard

### #79 · SOP recorder

Turns your screen recordings into written step-by-step SOPs.

- **Sources:** Loom recordings
- **Tools / how:** Transcript + LLM → Notion
- **Runs:** On recording  ·  **You get:** SOP document

---

<a id="o3"></a>
# Option 3 · Lead generation  (#80–#90)

### #80 · ICP list builder

Builds lead lists matching your ideal customer profile with titles and emails.

- **Sources:** Apollo.io API, Clay
- **Tools / how:** API + filters
- **Runs:** Weekly  ·  **You get:** Lead list

### #81 · Trigger-event finder

Finds companies with buying signals: new funding, hiring for roles, new branch, new website.

- **Sources:** Crunchbase/Tracxn news, LinkedIn jobs, Inc42/Entrackr RSS
- **Tools / how:** Feed + keywords
- **Runs:** Daily  ·  **You get:** Hot leads

### #82 · Email verifier

Verifies every email before sending to protect deliverability.

- **Sources:** Lead list
- **Tools / how:** NeverBounce/ZeroBounce API
- **Runs:** Before each campaign  ·  **You get:** Clean list

### #83 · First-line personaliser

Writes a relevant first line per lead from their website/LinkedIn.

- **Sources:** Lead website
- **Tools / how:** Scraper + LLM
- **Runs:** Per lead  ·  **You get:** Personalised line

### #84 · Domain and inbox health monitor

Checks SPF/DKIM/DMARC, blacklists and warm-up status daily.

- **Sources:** Sending domains
- **Tools / how:** MXToolbox API, Google Postmaster
- **Runs:** Daily  ·  **You get:** Health alert

### #85 · Sequence launcher

Loads verified leads into email/LinkedIn sequences with throttling.

- **Sources:** Clean list
- **Tools / how:** Instantly/Smartlead API
- **Runs:** Daily  ·  **You get:** Active campaigns

### #86 · Reply classifier

Labels replies (interested, later, not interested, unsubscribe, out-of-office) and routes them.

- **Sources:** Inbox
- **Tools / how:** LLM classifier + n8n
- **Runs:** On reply  ·  **You get:** Routed replies

### #87 · Meeting booker

Sends booking link to interested replies and syncs meeting to the client's calendar and CRM.

- **Sources:** Classified replies
- **Tools / how:** Cal.com + HubSpot
- **Runs:** On interest  ·  **You get:** Meeting booked

### #88 · Unsubscribe and compliance guard

Removes opt-outs everywhere instantly and keeps a suppression list.

- **Sources:** Replies, unsubscribes
- **Tools / how:** n8n + database
- **Runs:** On opt-out  ·  **You get:** Suppression list

### #89 · Client performance dashboard

Sent, opens, replies, meetings, cost per meeting per client.

- **Sources:** Sequencer + CRM
- **Tools / how:** Looker Studio
- **Runs:** Live  ·  **You get:** Client dashboard

### #90 · A/B test tracker

Rotates subject lines and first lines, reports winners.

- **Sources:** Campaign stats
- **Tools / how:** Sequencer built-in + sheet
- **Runs:** Weekly  ·  **You get:** Winning copy

---

<a id="o4"></a>
# Option 4 · White-label AI chatbot (Xomni)  (#91–#102)

### #91 · Self-serve bot creation

New customer uploads docs/URL; system crawls, chunks, embeds and launches a bot automatically.

- **Sources:** Customer uploads/website
- **Tools / how:** Your Axum/FastAPI pipeline + pgvector
- **Runs:** On sign-up  ·  **You get:** Live bot

### #92 · Scheduled knowledge refresh

Re-crawls each client's website and docs to keep bot answers current.

- **Sources:** Client sites
- **Tools / how:** Crawler + re-embedding job
- **Runs:** Daily/weekly  ·  **You get:** Updated index

### #93 · Unanswered-question report

Collects questions the bot couldn't answer and sends them to the client to add content.

- **Sources:** Chat logs
- **Tools / how:** Classifier + weekly email
- **Runs:** Weekly  ·  **You get:** Gap report

### #94 · Answer quality evaluator

Samples conversations and scores accuracy/hallucination to catch problems early.

- **Sources:** Chat logs
- **Tools / how:** LLM-as-judge + RAGAS-style metrics
- **Runs:** Daily  ·  **You get:** Quality score

### #95 · Human handover alerts

When a user asks for a human or is upset, pings the client's staff on WhatsApp/email.

- **Sources:** Live chats
- **Tools / how:** Sentiment/intent detection
- **Runs:** Real-time  ·  **You get:** Handover alert

### #96 · Lead capture to CRM

Names, phones and emails captured in chat go straight to the client's CRM/Sheets.

- **Sources:** Chat
- **Tools / how:** Webhooks to HubSpot/Zoho/Sheets
- **Runs:** Real-time  ·  **You get:** CRM leads

### #97 · Usage and cost monitor

Tracks messages and LLM token cost per client; alerts on abuse or margin drop.

- **Sources:** API usage logs
- **Tools / how:** Postgres + Grafana
- **Runs:** Hourly  ·  **You get:** Cost alerts

### #98 · Plan-limit and upgrade nudges

Emails customers when they near limits with an upgrade link.

- **Sources:** Usage data
- **Tools / how:** Customer.io/Brevo
- **Runs:** On threshold  ·  **You get:** Upgrade email

### #99 · Reseller monthly statements

Auto-generates each reseller's client list, usage and commission.

- **Sources:** Billing + usage
- **Tools / how:** Python → PDF
- **Runs:** Monthly  ·  **You get:** Statement

### #100 · Dunning and churn saver

Retries failed payments; if a customer cancels, asks why and offers help.

- **Sources:** Billing webhooks
- **Tools / how:** Razorpay/Stripe + n8n
- **Runs:** On event  ·  **You get:** Recovered revenue

### #101 · Status page and uptime alerts

Public status page and instant alerts if bots or WhatsApp channel go down.

- **Sources:** Your services
- **Tools / how:** BetterStack/Uptime Kuma
- **Runs:** Continuous  ·  **You get:** Status page

### #102 · Competitor feature tracker

Watches competitor pricing and changelogs (Tidio, Chatbase, Intercom Fin, Wati).

- **Sources:** Competitor sites
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Feature diff

---

<a id="o5"></a>
# Option 5 · Micro-SaaS  (#103–#114)

### #103 · Pain-point miner

Collects "I wish there was a tool…" and complaint posts from Reddit, Indie Hackers and G2 reviews, clustered by problem.

- **Sources:** Reddit API, G2/Capterra reviews, HN
- **Tools / how:** Scraper + embeddings clustering
- **Runs:** Weekly  ·  **You get:** Idea clusters

### #104 · Competitor revenue and launch watcher

Tracks new launches and public revenue of similar products.

- **Sources:** Product Hunt API, TrustMRR, Indie Hackers
- **Tools / how:** API + page watcher
- **Runs:** Daily  ·  **You get:** Launch digest

### #105 · Waitlist and pre-sale tracker

Counts sign-ups/pre-sales per landing page experiment.

- **Sources:** Tally/Lemon Squeezy
- **Tools / how:** Webhooks → sheet
- **Runs:** Real-time  ·  **You get:** Validation score

### #106 · Onboarding email sequence

Behaviour-based emails: welcome, first value tip, stuck-user help, trial ending.

- **Sources:** Product events
- **Tools / how:** Customer.io/Brevo/Loops
- **Runs:** Event-based  ·  **You get:** Activated users

### #107 · Product analytics digest

Daily sign-ups, activation, conversions, churn in one message.

- **Sources:** PostHog + Stripe/Lemon Squeezy
- **Tools / how:** API → n8n → Telegram
- **Runs:** Daily  ·  **You get:** Metrics message

### #108 · Feedback collector

In-app feedback, feature votes and support emails merged and tagged by theme.

- **Sources:** Featurebase/Canny, email
- **Tools / how:** n8n + LLM tagging
- **Runs:** Daily  ·  **You get:** Themed feedback

### #109 · Changelog publisher

On each release, posts changelog to site, email and social.

- **Sources:** GitHub releases
- **Tools / how:** GitHub Actions + Typefully API
- **Runs:** On release  ·  **You get:** Announcements

### #110 · SEO page generator

Creates useful comparison and use-case pages from a template and data (reviewed by you).

- **Sources:** Your data, keyword list
- **Tools / how:** Next.js/Astro + LLM drafts
- **Runs:** Weekly  ·  **You get:** New SEO pages

### #111 · Rank tracker

Tracks Google rankings of your key pages.

- **Sources:** Google Search Console API
- **Tools / how:** API → sheet
- **Runs:** Weekly  ·  **You get:** Ranking report

### #112 · Failed-payment recovery

Retries cards and sends friendly reminders.

- **Sources:** Stripe/Lemon Squeezy
- **Tools / how:** Built-in dunning
- **Runs:** On failure  ·  **You get:** Recovered MRR

### #113 · Churn reason survey

On cancel, asks one question and logs reasons.

- **Sources:** Cancel webhook
- **Tools / how:** Form + sheet
- **Runs:** On cancel  ·  **You get:** Churn reasons

### #114 · Error and uptime monitor

Alerts on app errors and downtime.

- **Sources:** Your app
- **Tools / how:** Sentry + BetterStack
- **Runs:** Real-time  ·  **You get:** Incident alert

---

<a id="o6"></a>
# Option 6 · Digital products  (#115–#126)

### #115 · Product demand finder

Finds most-asked questions and most-starred repos in your niche to choose the next product.

- **Sources:** GitHub trending, Reddit, Stack Overflow tags
- **Tools / how:** API + counts
- **Runs:** Monthly  ·  **You get:** Product ideas

### #116 · Sale notification and CRM

Each sale is logged, buyer added to email list with product tag.

- **Sources:** Gumroad/Lemon Squeezy webhooks
- **Tools / how:** n8n → Kit/Beehiiv
- **Runs:** On sale  ·  **You get:** Tagged buyer

### #117 · Delivery and access

Automatically grants private GitHub repo access or download link after purchase.

- **Sources:** Store webhook
- **Tools / how:** GitHub API
- **Runs:** On sale  ·  **You get:** Access granted

### #118 · Welcome and upsell sequence

Onboarding tips, then related product offer after 7 days.

- **Sources:** Email platform
- **Tools / how:** Kit/Beehiiv automations
- **Runs:** Event-based  ·  **You get:** Upsell sales

### #119 · Review request

Asks for a review/testimonial 7 days after purchase.

- **Sources:** Buyer list
- **Tools / how:** Email automation
- **Runs:** 7 days after sale  ·  **You get:** Testimonials

### #120 · Affiliate payouts report

Tracks affiliate sales and commissions.

- **Sources:** Store affiliate system
- **Tools / how:** Built-in + sheet
- **Runs:** Monthly  ·  **You get:** Payout list

### #121 · Launch-day poster

Schedules launch posts across X, LinkedIn, Reddit (manual approval), and email.

- **Sources:** Content calendar
- **Tools / how:** Typefully + Beehiiv
- **Runs:** Launch day  ·  **You get:** Posts

### #122 · Sales dashboard

Revenue per product, conversion rate, refunds.

- **Sources:** Store API
- **Tools / how:** Sheets/Looker Studio
- **Runs:** Daily  ·  **You get:** Dashboard

### #123 · Dependency update bot

Keeps your starter kits' dependencies updated so buyers get working code.

- **Sources:** Your repos
- **Tools / how:** Dependabot/Renovate
- **Runs:** Weekly  ·  **You get:** Update PRs

### #124 · Piracy and link-leak check

Searches for leaked download links of your product (just to know, then decide).

- **Sources:** Search engines
- **Tools / how:** Google Alerts
- **Runs:** Weekly  ·  **You get:** Leak alert

### #125 · Coupon and sale scheduler

Runs festival sales (Diwali, Black Friday) automatically with discount codes.

- **Sources:** Store
- **Tools / how:** Store scheduling + email
- **Runs:** Seasonal  ·  **You get:** Sale campaign

### #126 · Price-localisation tester

Shows India vs global pricing (purchasing-power pricing) and tracks conversion.

- **Sources:** Store analytics
- **Tools / how:** Lemon Squeezy/ParityDeals
- **Runs:** Monthly  ·  **You get:** Price report

---

<a id="o7"></a>
# Option 7 · Content creation  (#127–#138)

### #127 · Idea capture pipeline

Anything you save (tweets, articles, voice notes) becomes a tagged idea card.

- **Sources:** Telegram bot, browser clipper
- **Tools / how:** n8n → Notion idea bank
- **Runs:** On save  ·  **You get:** Idea bank

### #128 · Trending-topic finder

Shows what's trending in AI, Rust and Indian startups today to ride timely topics.

- **Sources:** Google Trends, X trends, HN, Reddit, YouTube trending in category
- **Tools / how:** APIs + ranking
- **Runs:** Daily  ·  **You get:** Topic list

### #129 · Video-to-everything repurposer

One long video → Shorts/Reels clips, captions, X thread, LinkedIn post, newsletter draft.

- **Sources:** Your YouTube uploads
- **Tools / how:** Opus Clip/Descript + LLM + Typefully
- **Runs:** On upload  ·  **You get:** 5+ posts

### #130 · Post scheduler

Queues posts at best times on LinkedIn and X.

- **Sources:** Content calendar
- **Tools / how:** Typefully/Buffer
- **Runs:** Daily  ·  **You get:** Scheduled posts

### #131 · Comment and DM triage

Surfaces comments/DMs that are leads or questions to answer first.

- **Sources:** YouTube, LinkedIn, X
- **Tools / how:** APIs (where allowed) + LLM tagging
- **Runs:** Daily  ·  **You get:** Priority inbox

### #132 · Analytics weekly report

Views, followers, engagement, top posts and what to repeat.

- **Sources:** YouTube Analytics API, LinkedIn/X exports
- **Tools / how:** Python → sheet
- **Runs:** Weekly  ·  **You get:** Insights

### #133 · Newsletter builder

Pulls your week's best posts and links into a draft newsletter.

- **Sources:** Your posts + digest
- **Tools / how:** n8n + Beehiiv API
- **Runs:** Weekly  ·  **You get:** Draft newsletter

### #134 · Thumbnail and title tester

Keeps track of title/thumbnail versions and CTR.

- **Sources:** YouTube Studio
- **Tools / how:** YouTube Test & Compare / sheet
- **Runs:** Per video  ·  **You get:** Winning packaging

### #135 · Caption and transcript generator

Auto-captions and transcripts for every video (SEO and accessibility).

- **Sources:** Videos
- **Tools / how:** Whisper/Descript
- **Runs:** On upload  ·  **You get:** Captions

### #136 · Collaboration and sponsor finder

Finds creators and brands in your niche for collabs and sponsorships.

- **Sources:** YouTube search, Social Blade, LinkedIn
- **Tools / how:** API + sheet
- **Runs:** Monthly  ·  **You get:** Outreach list

### #137 · Competitor channel watcher

Alerts when top creators in your niche post; notes what performs.

- **Sources:** Their RSS/YouTube feeds
- **Tools / how:** Feed + stats
- **Runs:** Daily  ·  **You get:** Competitor digest

### #138 · Content calendar reminder

Reminds you of what to record/post today; streak tracking.

- **Sources:** Notion calendar
- **Tools / how:** n8n
- **Runs:** Daily  ·  **You get:** Reminder

---

<a id="o8"></a>
# Option 8 · Funded startup  (#139–#150)

### #139 · Investor and accelerator deadline tracker

Tracks application windows for YC, Antler, Surge, 100X.VC, Startup India Seed Fund, incubators.

- **Sources:** Their websites
- **Tools / how:** Page watcher + calendar
- **Runs:** Daily  ·  **You get:** Deadline alerts

### #140 · Funding news radar

Who raised money in your sector, from which investors — builds your investor target list.

- **Sources:** Inc42, Entrackr, TechCrunch, Tracxn RSS
- **Tools / how:** Feed + entity extraction
- **Runs:** Daily  ·  **You get:** Funding digest

### #141 · Investor CRM

Every investor conversation, next step and follow-up date in one pipeline.

- **Sources:** Your meetings
- **Tools / how:** Notion/Airtable/Attio + reminders
- **Runs:** On meeting  ·  **You get:** Pipeline

### #142 · Monthly investor update

Auto-fills metrics into your update template; you add the story.

- **Sources:** Metrics dashboard
- **Tools / how:** n8n + email
- **Runs:** Monthly  ·  **You get:** Investor email

### #143 · KPI dashboard

MRR, growth, burn, runway, CAC, LTV, retention cohorts.

- **Sources:** Billing, bank, analytics
- **Tools / how:** Metabase/Streamlit
- **Runs:** Live  ·  **You get:** Board-ready dashboard

### #144 · Runway alert

Warns when runway drops below 12 months.

- **Sources:** Bank + expenses
- **Tools / how:** Zoho Books/Sheets + n8n
- **Runs:** Weekly  ·  **You get:** Runway alert

### #145 · Compliance calendar

ROC filings, GST returns, TDS, board meetings, DPIIT renewals.

- **Sources:** Government due dates
- **Tools / how:** Calendar + reminders
- **Runs:** Monthly  ·  **You get:** Compliance reminders

### #146 · Hiring pipeline

Job posts to multiple boards, applicant scoring, interview scheduling.

- **Sources:** Wellfound, LinkedIn, Instahyre
- **Tools / how:** ATS (e.g. Zoho Recruit) + n8n
- **Runs:** Continuous  ·  **You get:** Candidate pipeline

### #147 · Competitor and market watcher

Tracks competitors' launches, pricing, hiring and funding.

- **Sources:** Their sites, LinkedIn jobs, news
- **Tools / how:** Page watcher + feeds
- **Runs:** Weekly  ·  **You get:** Competitor report

### #148 · Grant and scheme finder

Alerts on new government and CSR grants for your sector and state (UP).

- **Sources:** Startup India, MeitY Startup Hub, Startup UP, BIRAC
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Grant alerts

### #149 · Customer interview repository

Records, transcribes and tags customer interviews to spot patterns.

- **Sources:** Zoom/Meet recordings
- **Tools / how:** Whisper + LLM tagging → Notion
- **Runs:** Per interview  ·  **You get:** Insight bank

### #150 · Data-room builder

Keeps pitch deck, financials, cap table and legal docs current in one folder.

- **Sources:** Drive, Carta/Qapita
- **Tools / how:** Scheduled checks
- **Runs:** Monthly  ·  **You get:** Investor-ready data room

---

<a id="me"></a>
# Personal career, study and life automations  (#151–#165)

### #151 · Job search aggregator

Collects jobs matching your profile (AI/ML, full-stack, Rust, fresher) from many boards into one list with fit scores.

- **Sources:** LinkedIn, Naukri, Wellfound, Instahyre, Cutshort, company career pages
- **Tools / how:** n8n + RSS/page watchers + LLM scoring
- **Runs:** Daily  ·  **You get:** Job digest

### #152 · Application tracker

Every application, stage and follow-up date; weekly status report.

- **Sources:** Your applications
- **Tools / how:** Notion/Sheets + reminders
- **Runs:** Daily  ·  **You get:** Pipeline

### #153 · Resume tailor

Creates a tailored resume and cover note for each shortlisted job (you review).

- **Sources:** Job description, master resume
- **Tools / how:** LLM + LaTeX/Docx template
- **Runs:** On demand  ·  **You get:** Tailored resume

### #154 · GATE DA study tracker

Daily targets by syllabus topic, mock test scores, weak-topic list and revision reminders (spaced repetition).

- **Sources:** Your study log, mock tests
- **Tools / how:** Notion/Anki + n8n
- **Runs:** Daily  ·  **You get:** Study report

### #155 · GATE and exam notice watcher

Alerts on GATE 2027 notices: registration dates, admit card, syllabus changes, answer keys.

- **Sources:** GATE organising IIT site, GOAPS
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Exam alert

### #156 · Paper-of-the-day

One important AI/ML paper per day with a simple summary, matched to your interests.

- **Sources:** arXiv cs.LG/cs.CL/cs.CV, Papers With Code, Hugging Face Papers
- **Tools / how:** arXiv API + LLM
- **Runs:** Daily  ·  **You get:** Paper summary

### #157 · GitHub activity digest

New releases of tools you use (Leptos, Axum, Tokio, LangChain, vLLM) and trending repos in Rust/AI.

- **Sources:** GitHub API, GitHub trending
- **Tools / how:** API + feed
- **Runs:** Daily  ·  **You get:** Repo digest

### #158 · Hackathon and competition radar

New hackathons, Kaggle competitions and CTFs with deadlines and prizes.

- **Sources:** Devfolio, Unstop, Devpost, Kaggle, MLH, CTFtime
- **Tools / how:** Feeds + page watchers
- **Runs:** Daily  ·  **You get:** Opportunity list

### #159 · Scholarship and fellowship radar

Fellowships, internships and research programmes you're eligible for.

- **Sources:** Internshala, DAAD, MITACS, IAS SRFP, PMRF, Google/Microsoft programmes
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Opportunity list

### #160 · Personal finance tracker

Expenses from bank SMS/emails categorised; monthly budget and savings report.

- **Sources:** Bank alerts, UPI apps
- **Tools / how:** SMS/email parser + Sheets
- **Runs:** Daily  ·  **You get:** Budget report

### #161 · Bill and renewal reminders

Phone, internet, subscriptions, domain names, insurance renewals.

- **Sources:** Your list
- **Tools / how:** Calendar + n8n
- **Runs:** As due  ·  **You get:** Reminder

### #162 · Habit and health log

Sleep, study hours, workouts and screen time in one weekly review.

- **Sources:** Phone health data, Toggl
- **Tools / how:** Integrations → sheet
- **Runs:** Daily  ·  **You get:** Weekly review

### #163 · Weather and AQI for Kanpur

Morning forecast, rain alert and air quality for your city.

- **Sources:** Open-Meteo API, IMD, CPCB AQI
- **Tools / how:** API → Telegram
- **Runs:** Daily 7 AM  ·  **You get:** Weather card

### #164 · Learning-course deal tracker

Alerts on free/discounted courses and certifications you want.

- **Sources:** Class Central, Coursera, Udemy deals
- **Tools / how:** Feed + keywords
- **Runs:** Weekly  ·  **You get:** Deal alert

### #165 · Weekly life review

Collects the week's wins, numbers and next-week top 3 into one note.

- **Sources:** All dashboards
- **Tools / how:** n8n + Notion template
- **Runs:** Sunday  ·  **You get:** Review note

---

# 🗂️ Domains — 🌌 Group A — Universe and the Physical World (Domains 1–7)

<a id="d1"></a>
## Domain 1 — Astronomy and cosmos  (#166–#168)

*Sources for these are in `001_Astronomy_and_cosmos.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #166 · Tonight's sky alert

Tells you what's visible tonight from Kanpur: planets, ISS passes, meteor showers, moon phase, and cloud cover.

- **Sources:** Heavens-Above, In-The-Sky.org, Open-Meteo cloud forecast, NASA APIs
- **Tools / how:** Python + APIs → Telegram
- **Runs:** Daily 6 PM  ·  **You get:** Sky card

### #167 · New discoveries digest

Summarises new astrophysics papers and press releases (JWST, ESO, NASA) in plain words.

- **Sources:** arXiv astro-ph API, NASA/ESA/ESO RSS, AAS Nova
- **Tools / how:** Collector + LLM
- **Runs:** Daily  ·  **You get:** Astro digest

### #168 · Astronomy Picture of the Day saver

Saves NASA APOD image + explanation to your wallpaper folder and Notion.

- **Sources:** NASA APOD API
- **Tools / how:** Python cron
- **Runs:** Daily  ·  **You get:** Image + note

<a id="d2"></a>
## Domain 2 — Space exploration and aerospace  (#169–#171)

*Sources for these are in `002_Space_exploration_and_aerospace.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #169 · Launch schedule tracker

Upcoming launches worldwide (ISRO, SpaceX, others) with countdown, livestream links and reminders.

- **Sources:** Launch Library 2 API (thespacedevs), Next Spaceflight, ISRO site
- **Tools / how:** API → calendar + Telegram
- **Runs:** Daily + 1h before launch  ·  **You get:** Launch reminder

### #170 · ISRO and Indian space-startup news

Collects ISRO, IN-SPACe, NSIL, Skyroot, Agnikul, Pixxel updates.

- **Sources:** ISRO/IN-SPACe page watchers, news RSS
- **Tools / how:** Feed + page watcher
- **Runs:** Daily  ·  **You get:** India space digest

### #171 · Satellite and ISS tracker

Live position of ISS and satellites you care about; pass predictions over your city.

- **Sources:** CelesTrak TLEs, Open Notify, N2YO API
- **Tools / how:** Python skyfield
- **Runs:** On demand / daily  ·  **You get:** Pass times

<a id="d3"></a>
## Domain 3 — Physics  (#172–#174)

*Sources for these are in `003_Physics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #172 · Physics breakthroughs digest

Top new physics papers and news explained simply.

- **Sources:** arXiv physics/quant-ph/hep, Physics World, APS Physics RSS
- **Tools / how:** arXiv API + LLM
- **Runs:** Daily  ·  **You get:** Physics digest

### #173 · Nobel and major prize watcher

Alerts when physics prizes (Nobel, Breakthrough, Shaw) are announced, with a summary of the work.

- **Sources:** nobelprize.org, breakthroughprize.org
- **Tools / how:** Page watcher
- **Runs:** Seasonal  ·  **You get:** Prize alert

### #174 · Concept-of-the-day card

One physics concept with a simple explanation and a PhET simulation link for revision.

- **Sources:** HyperPhysics, PhET
- **Tools / how:** Curated list + LLM
- **Runs:** Daily  ·  **You get:** Learning card

<a id="d4"></a>
## Domain 4 — Chemistry and materials  (#175–#177)

*Sources for these are in `004_Chemistry_and_materials.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #175 · Materials and battery research radar

New papers and news on batteries, semiconductors, catalysts and 2D materials.

- **Sources:** ChemRxiv API, arXiv cond-mat, Chemistry World RSS
- **Tools / how:** Collector + LLM
- **Runs:** Daily  ·  **You get:** Materials digest

### #176 · Chemical safety and regulation alerts

Updates on chemical bans, CPCB/ECHA rules affecting industry.

- **Sources:** CPCB, ECHA news, Chemical Weekly
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Regulation digest

### #177 · Compound lookup bot

Send a chemical name to your bot, get formula, properties and hazards.

- **Sources:** PubChem PUG REST API
- **Tools / how:** Telegram bot
- **Runs:** On demand  ·  **You get:** Compound card

<a id="d5"></a>
## Domain 5 — Earth science and geology  (#178–#180)

*Sources for these are in `005_Earth_science_and_geology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #178 · Earthquake alert (India and world)

Alerts for earthquakes above M4.5 in India/Nepal region and M6+ worldwide with map link.

- **Sources:** USGS GeoJSON feed, National Center for Seismology (seismo.gov.in), EMSC
- **Tools / how:** Python poll → Telegram
- **Runs:** Every 5 min  ·  **You get:** Quake alert

### #179 · Volcano and landslide weekly

Weekly volcanic activity and major landslide summary.

- **Sources:** Smithsonian GVP weekly report RSS, AGU Landslide Blog
- **Tools / how:** Feed + LLM
- **Runs:** Weekly  ·  **You get:** Hazard digest

### #180 · Mining and minerals news

Critical minerals, lithium, coal and mining policy updates for India.

- **Sources:** Ministry of Mines, Mining.com, Indian Bureau of Mines
- **Tools / how:** Feed + page watcher
- **Runs:** Weekly  ·  **You get:** Minerals digest

<a id="d6"></a>
## Domain 6 — Oceans and oceanography  (#181–#183)

*Sources for these are in `006_Oceans_and_oceanography.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #181 · Ocean state and tsunami alerts

High-wave warnings and tsunami alerts for Indian coasts.

- **Sources:** INCOIS, tsunami.gov
- **Tools / how:** Page watcher + API
- **Runs:** Every 30 min  ·  **You get:** Coastal alert

### #182 · Marine heatwave and coral bleaching watch

Monthly summary of sea-surface temperature anomalies and bleaching alerts.

- **Sources:** NOAA Coral Reef Watch, Copernicus Marine
- **Tools / how:** Data download + chart
- **Runs:** Monthly  ·  **You get:** Ocean report

### #183 · Ocean exploration live-dive notifier

Alerts when deep-sea livestreams go live.

- **Sources:** Nautilus Live, Schmidt Ocean YouTube RSS
- **Tools / how:** YouTube RSS
- **Runs:** Real-time  ·  **You get:** Livestream alert

<a id="d7"></a>
## Domain 7 — Weather and climate  (#184–#186)

*Sources for these are in `007_Weather_and_climate.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #184 · Kanpur weather + monsoon tracker

Daily forecast, rain probability, heatwave/coldwave warnings and monsoon progress.

- **Sources:** IMD (mausam.imd.gov.in), Open-Meteo API
- **Tools / how:** API + page watcher → Telegram
- **Runs:** Daily + on warnings  ·  **You get:** Weather card

### #185 · Cyclone tracker

Alerts on cyclones in the Bay of Bengal/Arabian Sea with track maps.

- **Sources:** IMD RSMC New Delhi, JTWC
- **Tools / how:** Page watcher
- **Runs:** Every 3 h in season  ·  **You get:** Cyclone alert

### #186 · Global climate monthly

Monthly global temperature, CO₂ level, sea ice and records.

- **Sources:** Copernicus Climate Pulse, NOAA GML CO₂, NSIDC
- **Tools / how:** Data fetch + chart
- **Runs:** Monthly  ·  **You get:** Climate report

---

# 🗂️ Domains — 🌱 Group B — Life on Earth (Domains 8–15)

<a id="d8"></a>
## Domain 8 — Biology and genetics  (#187–#189)

*Sources for these are in `008_Biology_and_genetics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #187 · Biology paper digest

New papers in genomics, CRISPR, protein design and AI-for-biology.

- **Sources:** bioRxiv API, PubMed E-utilities, Nature Biotech RSS
- **Tools / how:** API + LLM
- **Runs:** Daily  ·  **You get:** Bio digest

### #188 · Protein structure lookup bot

Send a protein name → UniProt info + AlphaFold structure link.

- **Sources:** UniProt API, AlphaFold DB API
- **Tools / how:** Telegram bot
- **Runs:** On demand  ·  **You get:** Protein card

### #189 · Biotech funding and approvals

Biotech startup funding and drug approvals news.

- **Sources:** Endpoints, Fierce Biotech, BIRAC
- **Tools / how:** RSS + keywords
- **Runs:** Daily  ·  **You get:** Biotech digest

<a id="d9"></a>
## Domain 9 — Plants and botany  (#190–#192)

*Sources for these are in `009_Plants_and_botany.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #190 · Plant ID helper

Send a plant photo → identification and care tips.

- **Sources:** Pl@ntNet API, iNaturalist
- **Tools / how:** Telegram bot + API
- **Runs:** On demand  ·  **You get:** Plant ID

### #191 · Crop disease early warning

Alerts on crop pest/disease advisories in UP.

- **Sources:** ICAR, state agriculture advisories, Kisan Suvidha
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Crop alert

### #192 · Botany news digest

New species discoveries and plant science news.

- **Sources:** Kew, Botany One, Phys.org plants RSS
- **Tools / how:** Feed + LLM
- **Runs:** Weekly  ·  **You get:** Botany digest

<a id="d10"></a>
## Domain 10 — Animals and zoology  (#193–#195)

*Sources for these are in `010_Animals_and_zoology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #193 · Wildlife news digest

Indian wildlife and conservation news (tigers, elephants, birds).

- **Sources:** Mongabay India, Down To Earth, WTI RSS
- **Tools / how:** Feed + LLM
- **Runs:** Daily  ·  **You get:** Wildlife digest

### #194 · Local bird sightings

Notable bird sightings near Kanpur and hotspots to visit.

- **Sources:** eBird API (recent notable observations)
- **Tools / how:** API → Telegram
- **Runs:** Weekly  ·  **You get:** Birding alert

### #195 · IUCN status change watcher

Alerts when species' Red List status changes.

- **Sources:** IUCN Red List API
- **Tools / how:** API diff
- **Runs:** Monthly  ·  **You get:** Status change

<a id="d11"></a>
## Domain 11 — Marine life  (#196–#198)

*Sources for these are in `011_Marine_life.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #196 · Marine species news

New marine discoveries and ocean wildlife stories.

- **Sources:** NOAA Fisheries, OBIS news, Hakai, Mongabay oceans
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Marine digest

### #197 · Fisheries and aquaculture updates

Indian fisheries schemes and market news.

- **Sources:** Department of Fisheries, CMFRI, The Fish Site
- **Tools / how:** Feed + page watcher
- **Runs:** Weekly  ·  **You get:** Fisheries digest

### #198 · Whale/turtle migration tracker

Follow tagged animals' movements.

- **Sources:** Movebank public studies, OBIS
- **Tools / how:** API + map
- **Runs:** Monthly  ·  **You get:** Migration map

<a id="d12"></a>
## Domain 12 — Microbiology and viruses  (#199–#201)

*Sources for these are in `012_Microbiology_and_viruses.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #199 · Outbreak alert system

Alerts on new disease outbreaks (India and world) with severity.

- **Sources:** WHO Disease Outbreak News, ProMED, NCDC IDSP weekly, CIDRAP
- **Tools / how:** RSS + page watcher + LLM
- **Runs:** Every 6 h  ·  **You get:** Outbreak alert

### #200 · Variant and genomic surveillance digest

New virus variants and genomic surveillance updates.

- **Sources:** Nextstrain, INSACOG, GISAID news
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Variant digest

### #201 · Antimicrobial resistance news

AMR research and policy updates.

- **Sources:** WHO AMR, ReAct, CARB-X news
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** AMR digest

<a id="d13"></a>
## Domain 13 — Neuroscience and the brain  (#202–#204)

*Sources for these are in `013_Neuroscience_and_the_brain.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #202 · Neuroscience digest

Brain research and BCI news in plain words.

- **Sources:** Neuroscience News RSS, The Transmitter, bioRxiv neuroscience
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Neuro digest

### #203 · BCI industry tracker

Neuralink, Synchron, Paradromics and BCI trial updates.

- **Sources:** Company blogs, news feeds, ClinicalTrials.gov API
- **Tools / how:** Feed + API
- **Runs:** Weekly  ·  **You get:** BCI tracker

### #204 · Brain-data dataset watcher

New open EEG/fMRI datasets for your ML projects.

- **Sources:** OpenNeuro API, DANDI
- **Tools / how:** API diff
- **Runs:** Monthly  ·  **You get:** Dataset list

<a id="d14"></a>
## Domain 14 — Evolution and paleontology  (#205–#207)

*Sources for these are in `014_Evolution_and_paleontology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #205 · Fossil discovery digest

New fossil and human-origins discoveries.

- **Sources:** Sci.News paleontology, Smithsonian, Phys.org fossils RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Fossil digest

### #206 · Ancient DNA paper tracker

New ancient-DNA and human evolution papers.

- **Sources:** bioRxiv evolutionary biology, Nature ecology & evolution RSS
- **Tools / how:** API + filter
- **Runs:** Weekly  ·  **You get:** Paper list

### #207 · Museum event notifier

Talks and exhibitions at natural-history museums (online events).

- **Sources:** NHM, AMNH, Smithsonian event pages
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Event list

<a id="d15"></a>
## Domain 15 — Environment and ecology  (#208–#210)

*Sources for these are in `015_Environment_and_ecology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #208 · Air-quality alert (AQI)

Alerts when Kanpur AQI crosses unhealthy levels; daily AQI chart.

- **Sources:** CPCB API (data.gov.in), OpenAQ, IQAir
- **Tools / how:** API → Telegram
- **Runs:** Hourly  ·  **You get:** AQI alert

### #209 · Environment policy watcher

New MoEFCC notifications, NGT orders and clearances.

- **Sources:** MoEFCC, NGT, Parivesh
- **Tools / how:** Page watcher + LLM
- **Runs:** Daily  ·  **You get:** Policy digest

### #210 · Deforestation and fire alerts

Forest fire and tree-cover-loss alerts for Indian regions.

- **Sources:** Global Forest Watch API, NASA FIRMS
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Fire map

---

# 🗂️ Domains — 🩺 Group C — Health and the Human Body (Domains 16–20)

<a id="d16"></a>
## Domain 16 — Medicine and diseases  (#211–#213)

*Sources for these are in `016_Medicine_and_diseases.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #211 · Medical research digest

Major new studies from top journals explained simply (not medical advice).

- **Sources:** NEJM, Lancet, JAMA, BMJ RSS, medRxiv
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Medicine digest

### #212 · Drug approval and recall tracker

New drug approvals and recalls in India and US.

- **Sources:** CDSCO, US FDA (openFDA API), EMA
- **Tools / how:** API + page watcher
- **Runs:** Weekly  ·  **You get:** Approvals list

### #213 · Clinical trial watcher

New/updated trials for conditions you follow.

- **Sources:** ClinicalTrials.gov API, CTRI
- **Tools / how:** API query
- **Runs:** Weekly  ·  **You get:** Trial updates

<a id="d17"></a>
## Domain 17 — Public health and healthcare  (#214–#216)

*Sources for these are in `017_Public_health_and_healthcare.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #214 · Health policy and scheme updates

Ayushman Bharat, ABDM, NHM and MoHFW announcements.

- **Sources:** MoHFW, NHA, PIB health RSS
- **Tools / how:** Page watcher + RSS
- **Runs:** Daily  ·  **You get:** Health policy digest

### #215 · Health statistics dashboard

Key Indian and global health indicators updated automatically.

- **Sources:** WHO GHO API, World Bank health API, NFHS
- **Tools / how:** API → dashboard
- **Runs:** Monthly  ·  **You get:** Health dashboard

### #216 · Health-tech funding tracker

Indian health-tech startup funding and launches.

- **Sources:** ET HealthWorld, Inc42 health RSS
- **Tools / how:** RSS + entity extraction
- **Runs:** Weekly  ·  **You get:** Healthtech digest

<a id="d18"></a>
## Domain 18 — Mental health and psychology  (#217–#219)

*Sources for these are in `018_Mental_health_and_psychology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #217 · Psychology research digest

Interesting new psychology studies explained simply.

- **Sources:** PsyPost, BPS Research Digest, APA RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Psychology digest

### #218 · Daily mood and focus check-in

A quick daily check-in and weekly pattern report; reminds you of Tele-MANAS (14416) if you're struggling.

- **Sources:** Your inputs
- **Tools / how:** Telegram bot + sheet
- **Runs:** Daily  ·  **You get:** Weekly mood chart

### #219 · Mindfulness reminder

Short breathing/break reminders during long study sessions.

- **Sources:** Your schedule
- **Tools / how:** n8n/phone automation
- **Runs:** During study blocks  ·  **You get:** Reminder

<a id="d19"></a>
## Domain 19 — Nutrition and diet  (#220–#222)

*Sources for these are in `019_Nutrition_and_diet.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #220 · Meal and protein logger

Log meals by chat message; bot estimates calories and protein using Indian food data.

- **Sources:** IFCT (NIN) food tables, USDA FoodData API
- **Tools / how:** Telegram bot + LLM
- **Runs:** Per meal  ·  **You get:** Nutrition log

### #221 · Food safety and FSSAI alerts

FSSAI orders, recalls and label rule changes.

- **Sources:** FSSAI site, Food Safety News
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Food safety digest

### #222 · Nutrition science digest

Evidence-based nutrition research (filters out fad claims).

- **Sources:** Examine, Harvard Nutrition Source, AJCN RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Nutrition digest

<a id="d20"></a>
## Domain 20 — Fitness and sports science  (#223–#225)

*Sources for these are in `020_Fitness_and_sports_science.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #223 · Workout auto-log

Syncs workouts and runs, weekly volume and progress chart.

- **Sources:** Strava API, Hevy/Garmin exports
- **Tools / how:** API → sheet
- **Runs:** Daily  ·  **You get:** Fitness report

### #224 · Training science digest

Evidence-based training research summaries.

- **Sources:** Stronger By Science, BJSM, sportRxiv
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Training digest

### #225 · Race and event finder

Upcoming runs, marathons and fitness events near Kanpur/Lucknow.

- **Sources:** Townscript, Procam, Fit India
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Event list

---

# 🗂️ Domains — 🌾 Group D — Food and Agriculture (Domains 21–24)

<a id="d21"></a>
## Domain 21 — Agriculture and farming  (#226–#228)

*Sources for these are in `021_Agriculture_and_farming.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #226 · Mandi price tracker

Daily prices of key crops in UP mandis with trends.

- **Sources:** Agmarknet, e-NAM, data.gov.in API
- **Tools / how:** API → sheet + chart
- **Runs:** Daily  ·  **You get:** Price chart

### #227 · Farmer scheme alerts

New schemes, subsidy windows and PM-Kisan updates.

- **Sources:** Agriwelfare ministry, PM-Kisan, PIB agriculture
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Scheme alert

### #228 · Agri-tech news

Agri-tech startups, drones, precision farming news.

- **Sources:** AgFunderNews, Krishi Jagran, Rural Voice RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Agritech digest

<a id="d22"></a>
## Domain 22 — Fruits and vegetables  (#229–#231)

*Sources for these are in `022_Fruits_and_vegetables.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #229 · Vegetable price watch (Kanpur)

Prices of tomato, onion, potato and seasonal produce with spikes flagged.

- **Sources:** Agmarknet, Department of Consumer Affairs price monitoring
- **Tools / how:** API + alert
- **Runs:** Daily  ·  **You get:** Price alert

### #230 · Seasonal produce calendar

What's in season this month and cheapest.

- **Sources:** NHB, seasonal guides
- **Tools / how:** Curated + monthly message
- **Runs:** Monthly  ·  **You get:** Season card

### #231 · Horticulture exports and policy

Export and horticulture scheme news.

- **Sources:** APEDA, NHB, MIDH
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Horticulture digest

<a id="d23"></a>
## Domain 23 — Food and cooking  (#232–#234)

*Sources for these are in `023_Food_and_cooking.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #232 · Weekly meal planner

Plans budget vegetarian/non-veg meals for the week with a grocery list.

- **Sources:** Your preferences + recipe sites
- **Tools / how:** LLM + template
- **Runs:** Weekly  ·  **You get:** Meal plan

### #233 · Recipe saver

Send a recipe link → clean recipe card saved to Notion (no ads).

- **Sources:** Recipe websites
- **Tools / how:** Scraper (schema.org Recipe) + Notion
- **Runs:** On demand  ·  **You get:** Recipe card

### #234 · Food industry news

Food-tech, restaurant and FMCG news.

- **Sources:** ET HospitalityWorld, Food Dive, Restaurant India RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Food business digest

<a id="d24"></a>
## Domain 24 — Veterinary and livestock  (#235–#237)

*Sources for these are in `024_Veterinary_and_livestock.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #235 · Livestock disease alerts

Animal disease outbreaks (lumpy skin, bird flu) in India.

- **Sources:** DAHD, WOAH WAHIS, NADRS
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Animal health alert

### #236 · Dairy price and industry tracker

Milk procurement prices and dairy industry news.

- **Sources:** NDDB, Amul news, Dairy Global
- **Tools / how:** RSS + page watcher
- **Runs:** Weekly  ·  **You get:** Dairy digest

### #237 · Livestock scheme updates

New animal-husbandry schemes and subsidies.

- **Sources:** DAHD, NLM portal
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Scheme alert

---

# 🗂️ Domains — 📚 Group E — Knowledge and Thinking (Domains 25–30)

<a id="d25"></a>
## Domain 25 — Mathematics  (#238–#240)

*Sources for these are in `025_Mathematics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #238 · Maths paper and problem digest

Notable new maths results and a daily problem.

- **Sources:** arXiv math, Quanta maths RSS, Project Euler
- **Tools / how:** API + RSS
- **Runs:** Daily  ·  **You get:** Maths card

### #239 · GATE DA maths practice bot

Daily linear algebra, probability and calculus practice questions with solutions.

- **Sources:** Your question bank, NPTEL, GATE past papers
- **Tools / how:** Telegram bot + LLM
- **Runs:** Daily  ·  **You get:** Practice set

### #240 · Formal maths (Lean) updates

New Mathlib milestones and AI-for-maths results.

- **Sources:** Lean Zulip/blog, Xena, AI maths news
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Lean digest

<a id="d26"></a>
## Domain 26 — Philosophy and ethics  (#241–#243)

*Sources for these are in `026_Philosophy_and_ethics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #241 · Daily philosophy card

One idea or quote with context from classical, Indian and modern philosophy.

- **Sources:** Stanford Encyclopedia, Wisdom Library, 1000-Word Philosophy
- **Tools / how:** Curated + LLM
- **Runs:** Daily  ·  **You get:** Idea card

### #242 · AI ethics news

AI ethics, safety and policy debates.

- **Sources:** Montreal AI Ethics, Ada Lovelace Institute, AI Now RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Ethics digest

### #243 · New essay alert

New long essays from Aeon, Psyche and Daily Nous.

- **Sources:** Their RSS
- **Tools / how:** Feed collector
- **Runs:** Daily  ·  **You get:** Reading list

<a id="d27"></a>
## Domain 27 — History and archaeology  (#244–#246)

*Sources for these are in `027_History_and_archaeology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #244 · On-this-day in history

Key events on today's date, India and world.

- **Sources:** Wikipedia "On this day" API, History.com
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** History card

### #245 · Archaeology discovery digest

New excavations and finds, including ASI updates.

- **Sources:** Archaeology Magazine, HeritageDaily, ASI
- **Tools / how:** RSS + page watcher
- **Runs:** Weekly  ·  **You get:** Archaeology digest

### #246 · Archive new-upload watcher

New digitised documents in Indian and world archives.

- **Sources:** Abhilekh Patal, Internet Archive collections, Europeana API
- **Tools / how:** API
- **Runs:** Monthly  ·  **You get:** Archive alert

<a id="d28"></a>
## Domain 28 — Languages and linguistics  (#247–#249)

*Sources for these are in `028_Languages_and_linguistics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #247 · Word-of-the-day (multi-language)

A useful word in English, Hindi, Sanskrit or a language you're learning.

- **Sources:** Wiktionary API, Shabdkosh
- **Tools / how:** Bot
- **Runs:** Daily  ·  **You get:** Word card

### #248 · Indian language AI tracker

New models and datasets for Indian languages.

- **Sources:** AI4Bharat, Bhashini, Hugging Face (ai4bharat, sarvamai)
- **Tools / how:** HF API + RSS
- **Runs:** Weekly  ·  **You get:** Indic AI digest

### #249 · Language learning streak bot

Reminds you to practise and quizzes you with flashcards.

- **Sources:** Your Anki deck
- **Tools / how:** AnkiConnect + Telegram
- **Runs:** Daily  ·  **You get:** Quiz

<a id="d29"></a>
## Domain 29 — Education and learning  (#250–#252)

*Sources for these are in `029_Education_and_learning.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #250 · Exam and admission notices

UGC, NTA, CBSE, GATE and university notices.

- **Sources:** NTA, UGC, GOAPS, JoSAA page watchers
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Exam notice alert

### #251 · Free course radar

New free courses from NPTEL, Swayam, MIT OCW, Coursera audits in your interests.

- **Sources:** Class Central RSS, NPTEL, Swayam
- **Tools / how:** RSS + filter
- **Runs:** Weekly  ·  **You get:** Course list

### #252 · EdTech industry digest

Indian edtech news and policy (NEP).

- **Sources:** Inc42 edtech, EdSurge, Ministry of Education
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** EdTech digest

<a id="d30"></a>
## Domain 30 — Religion and spirituality  (#253–#255)

*Sources for these are in `030_Religion_and_spirituality.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #253 · Festival and panchang calendar

Upcoming festivals, holidays and tithi reminders.

- **Sources:** Drik Panchang, timeanddate India holidays
- **Tools / how:** Page fetch + calendar
- **Runs:** Monthly  ·  **You get:** Festival calendar

### #254 · Daily verse or teaching

One verse from Gita or other texts with meaning.

- **Sources:** Gita Supersite, SuttaCentral, Quran.com, Sikhitothemax APIs
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Verse card

### #255 · Religion news digest

Religion and society news (neutral sources).

- **Sources:** Religion News Service, Pew religion
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Digest

---

# 🗂️ Domains — 💻 Group F — Technology (Domains 31–39)

<a id="d31"></a>
## Domain 31 — Artificial intelligence  (#256–#259)

*Sources for these are in `031_Artificial_intelligence.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #256 · AI news firehose → top 10

Collects AI news from labs, newsletters and HN; ranks the 10 that matter daily.

- **Sources:** OpenAI, Anthropic, Google DeepMind blogs, The Batch, Import AI, HN, r/LocalLLaMA
- **Tools / how:** Collector + ranker + LLM
- **Runs:** Daily  ·  **You get:** AI top 10

### #257 · New model tracker

New open models on Hugging Face with size, licence, benchmarks; alerts for models you can run locally.

- **Sources:** Hugging Face API (trending/new), LMArena, Artificial Analysis
- **Tools / how:** API + filter
- **Runs:** Daily  ·  **You get:** Model tracker

### #258 · AI paper radar (your topics)

Papers on RAG, agents, fine-tuning, CV, NLP matched to your interests with summaries and code links.

- **Sources:** arXiv API, Hugging Face Papers, Papers With Code, Semantic Scholar API
- **Tools / how:** API + embeddings match + LLM
- **Runs:** Daily  ·  **You get:** Paper digest

### #259 · AI tool and API price tracker

Changes in LLM API prices and limits (useful for your chatbot margins).

- **Sources:** Provider pricing pages
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Price change alert

<a id="d32"></a>
## Domain 32 — Cybersecurity and hacking  (#260–#263)

*Sources for these are in `032_Cybersecurity_and_hacking.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #260 · Critical CVE alerts for your stack

Alerts on new critical vulnerabilities affecting Rust crates, Python packages, Node, Postgres and your servers.

- **Sources:** NVD API, CISA KEV JSON, GitHub Advisory Database, RustSec
- **Tools / how:** API + package match
- **Runs:** Hourly  ·  **You get:** CVE alert

### #261 · Security news digest

Top security news and breaches, India and global.

- **Sources:** The Hacker News, BleepingComputer, Krebs, CERT-In advisories
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Security digest

### #262 · Bug bounty programme watcher

New programmes and scope changes on bounty platforms.

- **Sources:** HackerOne, Bugcrowd, Intigriti (public programme pages)
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** New programme alert

### #263 · Breach check for your emails

Alerts if your emails appear in new data breaches.

- **Sources:** Have I Been Pwned API
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Breach alert

<a id="d33"></a>
## Domain 33 — Software and programming  (#264–#266)

*Sources for these are in `033_Software_and_programming.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #264 · Release notes watcher

New versions of Rust, Leptos, Axum, Tokio, Next.js, React, FastAPI, Django, Python with key changes.

- **Sources:** GitHub Releases API, official blogs RSS
- **Tools / how:** API + LLM summary
- **Runs:** Daily  ·  **You get:** Release digest

### #265 · Dependency update bot

Opens PRs to update dependencies in your repos safely.

- **Sources:** Your GitHub repos
- **Tools / how:** Dependabot/Renovate
- **Runs:** Weekly  ·  **You get:** Update PRs

### #266 · Dev news digest

Top engineering posts from HN, Lobsters, This Week in Rust, JS Weekly.

- **Sources:** HN Algolia API, RSS
- **Tools / how:** Collector + ranker
- **Runs:** Daily  ·  **You get:** Dev digest

<a id="d34"></a>
## Domain 34 — Electronics and semiconductors  (#267–#269)

*Sources for these are in `034_Electronics_and_semiconductors.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #267 · Semiconductor India tracker

India Semiconductor Mission, fab/OSAT announcements and DLI scheme updates.

- **Sources:** ISM, MeitY, PIB, ET news
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Semicon India digest

### #268 · Chip industry digest

TSMC, NVIDIA, Intel, AMD, RISC-V news.

- **Sources:** SemiAnalysis, EE Times, Tom's Hardware RSS
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Chip digest

### #269 · Component price and stock alert

Price/stock alerts for components you need (ESP32, sensors).

- **Sources:** Mouser/DigiKey/LCSC APIs, Robu.in
- **Tools / how:** API/page watcher
- **Runs:** Weekly  ·  **You get:** Price alert

<a id="d35"></a>
## Domain 35 — Robotics and automation  (#270–#272)

*Sources for these are in `035_Robotics_and_automation.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #270 · Robotics research digest

New robot learning papers and humanoid news.

- **Sources:** arXiv cs.RO, IEEE Spectrum robotics, The Robot Report
- **Tools / how:** API + RSS + LLM
- **Runs:** Weekly  ·  **You get:** Robotics digest

### #271 · ROS package release watcher

New releases of ROS 2 packages and tools you use.

- **Sources:** ROS Discourse, GitHub releases
- **Tools / how:** RSS/API
- **Runs:** Weekly  ·  **You get:** Release list

### #272 · Drone rules alert (India)

DGCA drone rule and Digital Sky updates.

- **Sources:** DGCA, Civil Aviation ministry
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Rule alert

<a id="d36"></a>
## Domain 36 — Energy  (#273–#275)

*Sources for these are in `036_Energy.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #273 · Indian power and renewables dashboard

Daily power demand, solar/wind share and exchange prices.

- **Sources:** Grid-India reports, IEX prices, Ember API
- **Tools / how:** Data fetch + chart
- **Runs:** Daily  ·  **You get:** Energy dashboard

### #274 · Fuel price tracker

Petrol, diesel, LPG price changes in your city.

- **Sources:** IOCL/PPAC
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Fuel price alert

### #275 · Clean-energy policy digest

MNRE, SECI tenders and energy policy news.

- **Sources:** MNRE, SECI, Mercom India RSS
- **Tools / how:** RSS + page watcher
- **Runs:** Weekly  ·  **You get:** Policy digest

<a id="d37"></a>
## Domain 37 — Engineering and infrastructure  (#276–#278)

*Sources for these are in `037_Engineering_and_infrastructure.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #276 · Infrastructure project tracker

Big project updates: highways, metros, airports, bridges in UP and India.

- **Sources:** PIB, NHAI, Metro Rail News, ET Infra RSS
- **Tools / how:** RSS + keywords
- **Runs:** Weekly  ·  **You get:** Infra digest

### #277 · Government tender alerts

New tenders matching keywords (AI, software, automation) for business opportunities.

- **Sources:** CPPP (eprocure.gov.in), GeM
- **Tools / how:** Page watcher + keywords
- **Runs:** Daily  ·  **You get:** Tender alert

### #278 · Engineering standards updates

New BIS/IS code releases in your field.

- **Sources:** BIS
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Standards alert

<a id="d38"></a>
## Domain 38 — Transport and mobility  (#279–#281)

*Sources for these are in `038_Transport_and_mobility.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #279 · Train status and ticket helper

PNR status, running status and Tatkal reminders for your journeys.

- **Sources:** NTES, IRCTC (via apps/unofficial APIs)
- **Tools / how:** Bot + reminders
- **Runs:** On travel  ·  **You get:** Travel alerts

### #280 · EV market tracker

Monthly EV sales by maker in India.

- **Sources:** Vahan dashboard, SIAM, FADA
- **Tools / how:** Data fetch + chart
- **Runs:** Monthly  ·  **You get:** EV sales chart

### #281 · Flight price tracker

Alerts when fares drop on routes you watch.

- **Sources:** Google Flights/Skyscanner price alerts
- **Tools / how:** Built-in alerts → email
- **Runs:** Daily  ·  **You get:** Fare alert

<a id="d39"></a>
## Domain 39 — Telecom and internet  (#282–#284)

*Sources for these are in `039_Telecom_and_internet.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #282 · Internet outage monitor

Alerts when major services or Indian ISPs go down.

- **Sources:** Downdetector, Cloudflare Radar, IODA
- **Tools / how:** API + page watcher
- **Runs:** Real-time  ·  **You get:** Outage alert

### #283 · Telecom policy digest

TRAI and DoT updates (tariffs, spectrum, satcom).

- **Sources:** TRAI, DoT, ET Telecom RSS
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Telecom digest

### #284 · Speed test logger

Logs your internet speed daily to spot problems.

- **Sources:** Speedtest CLI
- **Tools / how:** Cron script
- **Runs:** Hourly  ·  **You get:** Speed chart

---

# 🗂️ Domains — 💼 Group G — Business and Money (Domains 40–43)

<a id="d40"></a>
## Domain 40 — Startups and founders  (#285–#288)

*Sources for these are in `040_Startups_and_founders.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #285 · Funding deal tracker (India)

Every Indian funding round: company, amount, investors, sector.

- **Sources:** Inc42, Entrackr, YourStory, Tracxn RSS
- **Tools / how:** RSS + entity extraction → sheet
- **Runs:** Daily  ·  **You get:** Deal table

### #286 · New product launch digest

Top Product Hunt, Show HN and Indie Hackers launches in AI/dev tools.

- **Sources:** Product Hunt API, HN Algolia API
- **Tools / how:** API + ranker
- **Runs:** Daily  ·  **You get:** Launch digest

### #287 · Accelerator deadline calendar

YC, Antler, Surge, Startup India and incubator application windows.

- **Sources:** Their sites
- **Tools / how:** Page watcher + calendar
- **Runs:** Weekly  ·  **You get:** Deadline reminders

### #288 · Founder essay reader

New essays from Paul Graham, YC, First Round Review, Lenny's.

- **Sources:** RSS
- **Tools / how:** Feed + summary
- **Runs:** Weekly  ·  **You get:** Reading list

<a id="d41"></a>
## Domain 41 — Business and management  (#289–#291)

*Sources for these are in `041_Business_and_management.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #289 · Business news digest

Top business stories and management ideas.

- **Sources:** HBR, Mint, Business Standard RSS
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Business digest

### #290 · Company annual report summariser

Summarises annual reports of companies you follow.

- **Sources:** BSE/NSE filings, company IR pages
- **Tools / how:** PDF + LLM
- **Runs:** On release  ·  **You get:** Report summary

### #291 · Competitor watch

Website, pricing and job-post changes of companies you track.

- **Sources:** Their sites, LinkedIn jobs
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Change report

<a id="d42"></a>
## Domain 42 — Finance and economics  (#292–#294)

*Sources for these are in `042_Finance_and_economics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #292 · Macro dashboard (India)

Inflation, repo rate, GDP, IIP, forex reserves, rupee — auto-updated.

- **Sources:** RBI DBIE, MoSPI, FRED API, World Bank API
- **Tools / how:** API → dashboard
- **Runs:** Weekly  ·  **You get:** Macro dashboard

### #293 · RBI and budget alerts

RBI policy decisions, circulars and Union Budget highlights.

- **Sources:** RBI press releases, indiabudget.gov.in
- **Tools / how:** Page watcher + LLM
- **Runs:** Event-based  ·  **You get:** Policy alert

### #294 · Personal-finance rule changes

Tax slabs, PF rates, small-savings interest rate changes.

- **Sources:** Income Tax, EPFO, Ministry of Finance
- **Tools / how:** Page watcher
- **Runs:** Quarterly  ·  **You get:** Rule change alert

<a id="d43"></a>
## Domain 43 — Jobs and careers  (#295–#297)

*Sources for these are in `043_Jobs_and_careers.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #295 · Job aggregator (your profile)

AI/ML, full-stack, Rust, fresher jobs from many boards in one daily list.

- **Sources:** LinkedIn, Naukri, Wellfound, Instahyre, Cutshort, company career pages
- **Tools / how:** n8n + page watchers + LLM scoring
- **Runs:** Daily  ·  **You get:** Job digest

### #296 · Layoff and hiring-trend tracker

Which companies are hiring or laying off.

- **Sources:** Layoffs.fyi, TrueUp, Naukri JobSpeak
- **Tools / how:** Page fetch
- **Runs:** Weekly  ·  **You get:** Trend report

### #297 · Salary benchmark updater

Latest salary data for your target roles.

- **Sources:** Levels.fyi, AmbitionBox, Glassdoor
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Salary sheet

---

# 🗂️ Domains — ⚖️ Group H — Society and Governance (Domains 44–47)

<a id="d44"></a>
## Domain 44 — Law and justice  (#298–#300)

*Sources for these are in `044_Law_and_justice.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #298 · Supreme Court and HC judgment digest

Important judgments summarised simply.

- **Sources:** LiveLaw, Bar & Bench RSS, Indian Kanoon API
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Legal digest

### #299 · New laws and rules tracker

New Acts, rules and gazette notifications (IT, data protection, startups, tax).

- **Sources:** e-Gazette, PRS bill tracker, MeitY
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Law change alert

### #300 · Case status checker

Checks status of a case you follow.

- **Sources:** eCourts services
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Case update

<a id="d45"></a>
## Domain 45 — Politics and government  (#301–#303)

*Sources for these are in `045_Politics_and_government.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #301 · Parliament tracker

Bills introduced/passed and key debates.

- **Sources:** PRS Legislative Research, Sansad
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly (daily in session)  ·  **You get:** Parliament digest

### #302 · Balanced news digest

Same story from left, centre and right outlets side by side.

- **Sources:** AllSides, Ground News, multiple Indian outlets RSS
- **Tools / how:** Story clusterer
- **Runs:** Daily  ·  **You get:** Balanced digest

### #303 · Government scheme finder

New central and UP schemes relevant to you (youth, startups, students).

- **Sources:** MyScheme, PIB, UP government
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Scheme list

<a id="d46"></a>
## Domain 46 — Defence and military  (#304–#306)

*Sources for these are in `046_Defence_and_military.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #304 · Defence news digest

Indian and global defence news.

- **Sources:** PIB defence, IDRW, Livefist, Defense News RSS
- **Tools / how:** RSS + LLM
- **Runs:** Daily  ·  **You get:** Defence digest

### #305 · Defence tender and iDEX tracker

iDEX challenges and defence tenders (business opportunities).

- **Sources:** iDEX, GeM, DRDO
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Opportunity list

### #306 · Conflict monitor

Weekly summary of ongoing conflicts from reliable trackers.

- **Sources:** ACLED, ISW, Crisis Group
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Conflict brief

<a id="d47"></a>
## Domain 47 — Society and human rights  (#307–#309)

*Sources for these are in `047_Society_and_human_rights.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #307 · Social data watcher

New releases of NFHS, PLFS, Census and poverty data.

- **Sources:** MoSPI, IIPS, NITI Aayog
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Data release alert

### #308 · Rights and society news digest

Human rights and social issues in India.

- **Sources:** Article 14, IndiaSpend, PARI RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Society digest

### #309 · NGO opportunity radar

Fellowships and volunteering openings.

- **Sources:** DevNetJobsIndia, Idealist, iVolunteer
- **Tools / how:** RSS/page watcher
- **Runs:** Weekly  ·  **You get:** Opportunity list

---

# 🗂️ Domains — 🎨 Group I — Culture and Life (Domains 48–50)

<a id="d48"></a>
## Domain 48 — Arts and literature  (#310–#312)

*Sources for these are in `048_Arts_and_literature.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #310 · Book and literature digest

New notable books, prizes and reviews.

- **Sources:** LitHub, The Hindu Books, Booker Prizes RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Literature digest

### #311 · Event and exhibition alerts

Art exhibitions and literature festivals (JLF etc.).

- **Sources:** Festival sites, India Art Fair
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Event list

### #312 · Daily poem or art card

One poem (public domain) or artwork with context.

- **Sources:** Poetry Foundation, Met Museum Open Access API
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Art card

<a id="d49"></a>
## Domain 49 — Entertainment and sports  (#313–#315)

*Sources for these are in `049_Entertainment_and_sports.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #313 · Cricket live score alerts

Score updates and match results for India and IPL.

- **Sources:** ESPNcricinfo RSS, CricAPI/cricket data APIs
- **Tools / how:** API → Telegram
- **Runs:** Live during matches  ·  **You get:** Score alert

### #314 · OTT release tracker

New movies/series releases on Netflix, Prime, JioHotstar in India.

- **Sources:** JustWatch, TMDB API
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Release list

### #315 · Box office tracker

Weekly Indian box office numbers.

- **Sources:** Sacnilk, Box Office Mojo
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Box office chart

<a id="d50"></a>
## Domain 50 — Travel, geography and cultures  (#316–#318)

*Sources for these are in `050_Travel_geography_and_cultures.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #316 · Flight and train deal alerts

Cheap fares and Tatkal reminders for planned trips.

- **Sources:** Google Flights alerts, IRCTC
- **Tools / how:** Alerts
- **Runs:** Daily  ·  **You get:** Deal alert

### #317 · Visa and travel advisory watcher

Visa rule and advisory changes for countries you plan to visit.

- **Sources:** MEA, VisaGuide, US/UK advisories
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Advisory alert

### #318 · Weekend getaway suggester

Suggests trips near Kanpur with weather and budget.

- **Sources:** Open-Meteo, Wikivoyage, IRCTC
- **Tools / how:** LLM + APIs
- **Runs:** Weekly  ·  **You get:** Trip idea

---

# 🗂️ Domains — 🆕 Group J — Markets, Lifestyle and Society (Domains 51–60)

<a id="d51"></a>
## Domain 51 — Trading and investing  (#319–#321)

*Sources for these are in `051_Trading_and_investing.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #319 · Daily market brief

Pre-open and post-close summary of Indian and global markets (see Trading section for the full stock set).

- **Sources:** Broker API, ET Markets/Moneycontrol RSS
- **Tools / how:** Python + n8n
- **Runs:** Twice daily  ·  **You get:** Market brief

### #320 · Learning-first strategy lab

Backtest → paper trade → review pipeline before any real-money strategy.

- **Sources:** Broker historical API, yfinance
- **Tools / how:** Backtrader/vectorbt
- **Runs:** On demand  ·  **You get:** Strategy report

### #321 · Scam-tip filter

Flags "sure-shot tips" channels and SEBI-unregistered advisers mentioned in your feeds.

- **Sources:** SEBI registered adviser list, your feeds
- **Tools / how:** List match + alert
- **Runs:** Weekly  ·  **You get:** Warning list

<a id="d52"></a>
## Domain 52 — Real estate and property  (#322–#324)

*Sources for these are in `052_Real_estate_and_property.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #322 · Property price tracker

Price trends for localities you watch in Kanpur/Lucknow/NCR.

- **Sources:** Magicbricks PropIndex, 99acres, Housing price trends
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Price chart

### #323 · RERA project checker

Checks a project's RERA registration and complaints before you buy.

- **Sources:** UP RERA portal
- **Tools / how:** Manual trigger + page fetch
- **Runs:** On demand  ·  **You get:** RERA report

### #324 · Home-loan rate tracker

Tracks home-loan rates across banks and repo-rate changes.

- **Sources:** Bank sites, BankBazaar, RBI
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Rate table

<a id="d53"></a>
## Domain 53 — Marketing and advertising  (#325–#327)

*Sources for these are in `053_Marketing_and_advertising.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #325 · Ad library spy

Collects competitors' active ads to learn what works.

- **Sources:** Meta Ad Library, Google Ads Transparency
- **Tools / how:** Page/API fetch
- **Runs:** Weekly  ·  **You get:** Ad swipe file

### #326 · SEO rank and traffic tracker

Your site's keyword ranks and traffic trends.

- **Sources:** Google Search Console API, Google Analytics
- **Tools / how:** API → sheet
- **Runs:** Weekly  ·  **You get:** SEO report

### #327 · Marketing news digest

Platform algorithm changes and marketing trends.

- **Sources:** Search Engine Land, Social Media Today, afaqs RSS
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Marketing digest

<a id="d54"></a>
## Domain 54 — Gaming and esports  (#328–#330)

*Sources for these are in `054_Gaming_and_esports.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #328 · Game release and deal tracker

New releases and discounts for games you want.

- **Sources:** IsThereAnyDeal API, Steam API
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Deal alert

### #329 · Esports schedule (India)

BGMI, Valorant tournament schedules and results.

- **Sources:** Liquipedia, AFK Gaming RSS
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Esports schedule

### #330 · Game-dev tech digest

Bevy/Godot/Unity updates and game-dev jams.

- **Sources:** Bevy blog, Godot news, itch.io jams
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Game-dev digest

<a id="d55"></a>
## Domain 55 — Fashion and beauty  (#331–#333)

*Sources for these are in `055_Fashion_and_beauty.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #331 · Price-drop alerts

Price drops on items in your wishlist.

- **Sources:** Myntra, Amazon, Ajio (price tracker tools)
- **Tools / how:** PriceHistory/Keepa-style tracker
- **Runs:** Daily  ·  **You get:** Price alert

### #332 · Skincare ingredient checker

Send a product name → ingredient breakdown and warnings.

- **Sources:** INCIDecoder, CosDNA
- **Tools / how:** Bot + scraper
- **Runs:** On demand  ·  **You get:** Ingredient card

### #333 · Fashion business digest

Fashion industry and D2C brand news.

- **Sources:** BoF, Vogue Business, FashionUnited India
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Fashion digest

<a id="d56"></a>
## Domain 56 — Architecture and design  (#334–#336)

*Sources for these are in `056_Architecture_and_design.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #334 · Design inspiration feed

Best new UI and architecture work in one weekly feed.

- **Sources:** Dribbble, Awwwards, ArchDaily, Dezeen RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Inspiration board

### #335 · UI pattern saver

Save screenshots of good UI into a searchable library for your products.

- **Sources:** Mobbin, your screenshots
- **Tools / how:** Clipper → Notion/Eagle
- **Runs:** On save  ·  **You get:** UI library

### #336 · Accessibility checker for your sites

Runs accessibility audits on your websites after each deploy.

- **Sources:** Your sites
- **Tools / how:** Lighthouse CI/axe in GitHub Actions
- **Runs:** On deploy  ·  **You get:** A11y report

<a id="d57"></a>
## Domain 57 — Parenting, family and relationships  (#337–#339)

*Sources for these are in `057_Parenting_family_and_relationships.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #337 · Family birthday and event reminders

Reminders for family birthdays, anniversaries and events.

- **Sources:** Your calendar
- **Tools / how:** Google Calendar + Telegram
- **Runs:** As due  ·  **You get:** Reminder

### #338 · Elder-care check-in

Reminders to call parents and grandparents, medicine refills for them.

- **Sources:** Your list
- **Tools / how:** n8n schedule
- **Runs:** Weekly  ·  **You get:** Reminder

### #339 · Family finance and documents vault

Due dates for family insurance, documents and renewals.

- **Sources:** DigiLocker, your list
- **Tools / how:** Calendar + reminders
- **Runs:** Monthly  ·  **You get:** Due list

<a id="d58"></a>
## Domain 58 — Crime and forensics  (#340–#342)

*Sources for these are in `058_Crime_and_forensics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #340 · Cyber-fraud and scam alerts

New scam types targeting Indians (UPI, job, investment scams).

- **Sources:** I4C, CERT-In, Sanchar Saathi, RBI Sachet news
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Scam alert

### #341 · Local safety news (Kanpur)

Local crime and safety news for your area.

- **Sources:** City news RSS (Times of India Kanpur, Amar Ujala)
- **Tools / how:** RSS + keywords
- **Runs:** Daily  ·  **You get:** Local alert

### #342 · Forensics and OSINT learning feed

New OSINT tools and investigation write-ups.

- **Sources:** Bellingcat, OSINT Curious, Forensic Focus
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Learning digest

<a id="d59"></a>
## Domain 59 — Disasters and emergency management  (#343–#345)

*Sources for these are in `059_Disasters_and_emergency_management.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #343 · Disaster early-warning hub

One alert channel for floods, cyclones, heatwaves, earthquakes affecting your area.

- **Sources:** NDMA Sachet, IMD, CWC flood forecasts, USGS
- **Tools / how:** Page watcher + APIs
- **Runs:** Real-time  ·  **You get:** Emergency alert

### #344 · Global disaster digest

Major disasters worldwide with humanitarian needs.

- **Sources:** GDACS, ReliefWeb API
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Disaster digest

### #345 · Heatwave/health advisory

Heat index alerts with hydration and safety tips.

- **Sources:** IMD heat warnings, Open-Meteo
- **Tools / how:** API
- **Runs:** Summer daily  ·  **You get:** Heat alert

<a id="d60"></a>
## Domain 60 — Personal development and productivity  (#346–#348)

*Sources for these are in `060_Personal_development_and_productivity.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #346 · Daily plan generator

Every morning builds your top-3 plan from tasks, calendar and goals.

- **Sources:** Todoist/Notion, Google Calendar
- **Tools / how:** n8n + LLM
- **Runs:** Daily 7 AM  ·  **You get:** Daily plan

### #347 · Focus-time tracker

Tracks deep-work hours and weekly trends.

- **Sources:** Toggl/RescueTime
- **Tools / how:** API → sheet
- **Runs:** Daily  ·  **You get:** Focus report

### #348 · Book-notes reviewer

Resurfaces your book highlights for spaced review.

- **Sources:** Readwise, Kindle highlights
- **Tools / how:** Readwise/Anki
- **Runs:** Daily  ·  **You get:** Highlight review

---

# 🗂️ Domains — 📱 Group K — Media, Digital and Emerging Fields (Domains 61–81)

<a id="d61"></a>
## Domain 61 — Anime, manga and comics  (#349–#351)

*Sources for these are in `061_Anime_manga_and_comics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #349 · Episode and chapter release alerts

New episodes of anime you watch and manga chapters on official platforms.

- **Sources:** AniList GraphQL API, MANGA Plus, Crunchyroll
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Release alert

### #350 · Seasonal anime chart

New season lineup with ratings and where to watch legally in India.

- **Sources:** AniList, LiveChart, JustWatch
- **Tools / how:** API
- **Runs:** Seasonal  ·  **You get:** Season chart

### #351 · Anime industry news

Studio and industry news.

- **Sources:** Anime News Network, Crunchyroll News RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Anime digest

<a id="d62"></a>
## Domain 62 — Content creation and the creator economy  (#352–#354)

*Sources for these are in `062_Content_creation_and_the_creator_economy.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #352 · Creator platform update tracker

YouTube, Instagram, LinkedIn policy and monetisation changes.

- **Sources:** Creator Insider, YouTube blog, Social Media Today
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Platform update

### #353 · Channel analytics digest

Your channel stats and best-performing content.

- **Sources:** YouTube Analytics API
- **Tools / how:** API → sheet
- **Runs:** Weekly  ·  **You get:** Analytics report

### #354 · Viral format finder

Top-performing videos in your niche this week (outliers).

- **Sources:** YouTube Data API, 1of10
- **Tools / how:** API + outlier score
- **Runs:** Weekly  ·  **You get:** Idea list

<a id="d63"></a>
## Domain 63 — Market research and consumer trends  (#355–#357)

*Sources for these are in `063_Market_research_and_consumer_trends.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #355 · Trend radar

Rising search trends and topics relevant to your products.

- **Sources:** Google Trends (pytrends), Exploding Topics, Glimpse
- **Tools / how:** API/page watcher
- **Runs:** Weekly  ·  **You get:** Trend report

### #356 · Review miner

Collects customer reviews of competitor products and extracts complaints.

- **Sources:** Amazon reviews, G2, Play Store reviews
- **Tools / how:** Scraper (respect terms) + LLM
- **Runs:** Monthly  ·  **You get:** Complaint list

### #357 · Survey response analyser

Summarises survey answers into themes automatically.

- **Sources:** Google Forms/Tally
- **Tools / how:** n8n + LLM
- **Runs:** On survey close  ·  **You get:** Insight report

<a id="d64"></a>
## Domain 64 — E-commerce and retail  (#358–#360)

*Sources for these are in `064_E_commerce_and_retail.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #358 · Competitor price tracker

Tracks prices of competitor products on marketplaces.

- **Sources:** Amazon, Flipkart (via Keepa/PriceHistory)
- **Tools / how:** Tracker + sheet
- **Runs:** Daily  ·  **You get:** Price report

### #359 · Marketplace policy watcher

Seller policy and fee changes on Amazon, Flipkart, ONDC.

- **Sources:** Seller portals, news
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Policy alert

### #360 · Order and inventory sync

Syncs orders and stock across your store and marketplaces.

- **Sources:** Shopify/WooCommerce + marketplace APIs
- **Tools / how:** Unicommerce/n8n
- **Runs:** Real-time  ·  **You get:** Synced inventory

<a id="d65"></a>
## Domain 65 — Crypto, blockchain and Web3  (#361–#363)

*Sources for these are in `065_Crypto_blockchain_and_Web3.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #361 · Crypto market brief

Daily crypto summary (see Crypto section for all crypto automations).

- **Sources:** CoinGecko, DefiLlama
- **Tools / how:** Python
- **Runs:** Daily  ·  **You get:** Crypto brief

### #362 · Web3 dev and bounty radar

New hackathons, bounties and grants for Rust/Solidity devs.

- **Sources:** Superteam Earn, ETHGlobal, Gitcoin, Immunefi
- **Tools / how:** Page watcher
- **Runs:** Daily  ·  **You get:** Opportunity list

### #363 · Crypto regulation India

RBI, SEBI, tax and FIU updates on crypto.

- **Sources:** Government sites, ET crypto
- **Tools / how:** Page watcher + RSS
- **Runs:** Weekly  ·  **You get:** Regulation digest

<a id="d66"></a>
## Domain 66 — Social media and internet culture  (#364–#366)

*Sources for these are in `066_Social_media_and_internet_culture.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #364 · Trend and meme watcher

What's trending on X, Reddit and YouTube India today.

- **Sources:** Trends24, Reddit popular, YouTube Charts
- **Tools / how:** API + page fetch
- **Runs:** Daily  ·  **You get:** Trend card

### #365 · Platform policy tracker

Rule changes by social platforms and Indian IT Rules.

- **Sources:** Platform newsrooms, MeitY
- **Tools / how:** RSS + page watcher
- **Runs:** Weekly  ·  **You get:** Policy digest

### #366 · Fact-check alerts

Fact-checks of viral claims in India.

- **Sources:** Alt News, BOOM, PIB Fact Check RSS
- **Tools / how:** RSS
- **Runs:** Daily  ·  **You get:** Fact-check digest

<a id="d67"></a>
## Domain 67 — News media and journalism  (#367–#369)

*Sources for these are in `067_News_media_and_journalism.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #367 · Multi-source headline board

Top headlines from 20 Indian and global outlets on one page.

- **Sources:** RSS of major outlets
- **Tools / how:** Collector + clusterer
- **Runs:** Hourly  ·  **You get:** Headline board

### #368 · Press freedom and media business digest

Media industry and press freedom news.

- **Sources:** Reuters Institute, Nieman Lab, Newslaundry
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Media digest

### #369 · Story-follow tracker

Follow a developing story; get alerts only on new developments.

- **Sources:** Clustered news
- **Tools / how:** Clusterer + change detection
- **Runs:** Real-time  ·  **You get:** Story update

<a id="d68"></a>
## Domain 68 — Quantum technology  (#370–#372)

*Sources for these are in `068_Quantum_technology.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #370 · Quantum research digest

New quantum computing papers and hardware news.

- **Sources:** arXiv quant-ph, The Quantum Insider RSS
- **Tools / how:** API + LLM
- **Runs:** Weekly  ·  **You get:** Quantum digest

### #371 · India National Quantum Mission tracker

NQM announcements and programmes.

- **Sources:** DST, PIB
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** NQM update

### #372 · Quantum learning challenge alerts

IBM Quantum challenges and quantum hackathons.

- **Sources:** IBM Quantum, QHack, Womanium
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Challenge alert

<a id="d69"></a>
## Domain 69 — AR, VR and the metaverse  (#373–#375)

*Sources for these are in `069_AR_VR_and_the_metaverse.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #373 · XR news digest

Headset launches, Vision Pro/Quest updates, WebXR news.

- **Sources:** UploadVR, Road to VR RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** XR digest

### #374 · XR SDK release watcher

New SDK versions (Meta, Apple visionOS, OpenXR).

- **Sources:** Developer blogs, GitHub releases
- **Tools / how:** RSS/API
- **Runs:** Monthly  ·  **You get:** SDK updates

### #375 · Gaussian splatting / 3D AI tracker

New 3D generation and capture research.

- **Sources:** arXiv cs.GR/cs.CV
- **Tools / how:** API + filter
- **Runs:** Weekly  ·  **You get:** 3D AI digest

<a id="d70"></a>
## Domain 70 — Data science and big data  (#376–#378)

*Sources for these are in `070_Data_science_and_big_data.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #376 · New dataset alerts

New datasets on Kaggle, Hugging Face and data.gov.in in your interest areas.

- **Sources:** Kaggle API, HF datasets API, data.gov.in API
- **Tools / how:** API diff
- **Runs:** Weekly  ·  **You get:** Dataset list

### #377 · Kaggle competition tracker

New competitions with prizes and deadlines.

- **Sources:** Kaggle API
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Competition alert

### #378 · Data engineering tool digest

Releases of DuckDB, Polars, Spark, dbt and data tools.

- **Sources:** GitHub releases, Data Engineering Weekly
- **Tools / how:** RSS/API
- **Runs:** Weekly  ·  **You get:** Tool digest

<a id="d71"></a>
## Domain 71 — Manufacturing and industry  (#379–#381)

*Sources for these are in `071_Manufacturing_and_industry.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #379 · Industrial output tracker

IIP and PMI releases with trend chart.

- **Sources:** MoSPI IIP, S&P Global PMI
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Industry chart

### #380 · PLI and MSME scheme alerts

New PLI, MSME and Make in India scheme updates.

- **Sources:** PLI portal, MSME ministry, DPIIT
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Scheme alert

### #381 · Manufacturing tech digest

Industry 4.0, factory automation and AI in manufacturing news.

- **Sources:** Automation World, ET Manufacturing RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Mfg digest

<a id="d72"></a>
## Domain 72 — Supply chain and logistics  (#382–#384)

*Sources for these are in `072_Supply_chain_and_logistics.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #382 · Freight rate tracker

Container and air freight index trends.

- **Sources:** Drewry WCI, Freightos FBX
- **Tools / how:** Page fetch
- **Runs:** Weekly  ·  **You get:** Freight chart

### #383 · Shipment tracking bot

Track your parcels and couriers in one place.

- **Sources:** Courier tracking pages, AfterShip API
- **Tools / how:** API/bot
- **Runs:** On demand  ·  **You get:** Tracking status

### #384 · Supply chain disruption alerts

Port congestion, strikes and route disruptions.

- **Sources:** Supply Chain Dive, gCaptain, Loadstar RSS
- **Tools / how:** RSS + keywords
- **Runs:** Daily  ·  **You get:** Disruption alert

<a id="d73"></a>
## Domain 73 — Longevity and ageing science  (#385–#387)

*Sources for these are in `073_Longevity_and_ageing_science.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #385 · Longevity research digest

Ageing biology and clinical trial news (evidence-rated).

- **Sources:** Nature Aging, Longevity.Technology, ClinicalTrials.gov
- **Tools / how:** RSS + API
- **Runs:** Weekly  ·  **You get:** Longevity digest

### #386 · Health checkup reminder

Annual checkup and screening reminders for you and parents.

- **Sources:** Your calendar
- **Tools / how:** Reminders
- **Runs:** Yearly  ·  **You get:** Reminder

### #387 · Supplement evidence checker

Send a supplement name → evidence summary.

- **Sources:** Examine.com
- **Tools / how:** Bot + page fetch
- **Runs:** On demand  ·  **You get:** Evidence card

<a id="d74"></a>
## Domain 74 — Rural development  (#388–#390)

*Sources for these are in `074_Rural_development.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #388 · Rural scheme tracker

MGNREGA, PMAY-G, NRLM updates and data.

- **Sources:** Rural development ministry, PIB
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Scheme digest

### #389 · Village data lookup

Look up any village's census and scheme data.

- **Sources:** Census, Mission Antyodaya, SHRUG
- **Tools / how:** Data download + search
- **Runs:** On demand  ·  **You get:** Village profile

### #390 · Rural innovation stories

Rural tech and innovation stories for business ideas.

- **Sources:** Village Square, 101Reporters, The Better India
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Story digest

<a id="d75"></a>
## Domain 75 — Anthropology and human cultures  (#391–#393)

*Sources for these are in `075_Anthropology_and_human_cultures.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #391 · Culture story digest

Stories on cultures, traditions and heritage.

- **Sources:** Sahapedia, SAPIENS, BBC Culture
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Culture digest

### #392 · Festival and cultural event calendar

Cultural festivals across India by month.

- **Sources:** Ministry of Culture, tourism sites
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Event calendar

### #393 · Language and tribe data explorer

Look up languages and communities.

- **Sources:** Glottolog, Ethnologue, Census
- **Tools / how:** Data + search
- **Runs:** On demand  ·  **You get:** Profile card

<a id="d76"></a>
## Domain 76 — Disability and accessibility  (#394–#396)

*Sources for these are in `076_Disability_and_accessibility.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #394 · Accessibility audit bot

Audits any website you give it for accessibility issues.

- **Sources:** Target site
- **Tools / how:** axe-core/Pa11y
- **Runs:** On demand  ·  **You get:** Audit report

### #395 · Disability scheme alerts

New schemes and UDID updates.

- **Sources:** DEPwD, Accessible India
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Scheme alert

### #396 · Assistive-tech news

New assistive technology and AI accessibility tools.

- **Sources:** AbilityNet, Deque blog
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** AT digest

<a id="d77"></a>
## Domain 77 — Home, DIY and gardening  (#397–#399)

*Sources for these are in `077_Home_DIY_and_gardening.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #397 · Plant-watering reminders

Watering and fertiliser reminders by plant and season.

- **Sources:** Your plant list, weather API
- **Tools / how:** Planta-style bot + Open-Meteo
- **Runs:** Daily  ·  **You get:** Reminder

### #398 · Home-automation hub

Smart plugs, sensors and lights automated via Home Assistant.

- **Sources:** Home Assistant, ESPHome devices
- **Tools / how:** Home Assistant automations
- **Runs:** Continuous  ·  **You get:** Smart home

### #399 · Appliance deal tracker

Price drops on appliances you plan to buy.

- **Sources:** Amazon/Flipkart trackers
- **Tools / how:** Tracker
- **Runs:** Daily  ·  **You get:** Price alert

<a id="d78"></a>
## Domain 78 — Hobbies and collecting  (#400–#402)

*Sources for these are in `078_Hobbies_and_collecting.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #400 · Chess puzzle and game review

Daily puzzle and auto-analysis of your games.

- **Sources:** Lichess API, Chess.com API
- **Tools / how:** API + Stockfish
- **Runs:** Daily  ·  **You get:** Puzzle + review

### #401 · Collector price tracker

Coin, stamp or card prices for items you collect.

- **Sources:** Numista, Colnect, PriceCharting
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Price table

### #402 · Hobby event finder

Board-game meetups, chess tournaments near you.

- **Sources:** Meetup, AICF calendar, Lichess tournaments
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Event list

<a id="d79"></a>
## Domain 79 — Mysteries and the unexplained  (#403–#405)

*Sources for these are in `079_Mysteries_and_the_unexplained.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #403 · UAP/UFO report digest

Official UAP reports and credible analysis only.

- **Sources:** AARO, NASA UAP, Metabunk
- **Tools / how:** Page watcher + RSS
- **Runs:** Monthly  ·  **You get:** UAP digest

### #404 · Skeptic check bot

Send a viral claim → evidence-based check with sources.

- **Sources:** Snopes, Skeptoid, fact-checkers
- **Tools / how:** Bot + LLM + search
- **Runs:** On demand  ·  **You get:** Fact-check card

### #405 · Unsolved-mystery reading list

Weekly curated long reads.

- **Sources:** Atlas Obscura, LEMMiNO, Skeptoid
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Reading list

<a id="d80"></a>
## Domain 80 — Futurism and emerging trends  (#406–#408)

*Sources for these are in `080_Futurism_and_emerging_trends.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #406 · Emerging tech radar

Weekly signals: new tech, big funding, breakthrough papers.

- **Sources:** MIT Tech Review, Exponential View, a16z, arXiv
- **Tools / how:** RSS + ranker
- **Runs:** Weekly  ·  **You get:** Radar report

### #407 · Forecast tracker

Probabilities from forecasting sites on topics you care about (AI, economy).

- **Sources:** Metaculus API, Manifold API
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Forecast table

### #408 · Gartner-style hype tracker

Tracks mentions of emerging tech over time to see hype vs real adoption.

- **Sources:** News collector counts, Google Trends
- **Tools / how:** Keyword time-series
- **Runs:** Monthly  ·  **You get:** Hype chart

<a id="d81"></a>
## Domain 81 — Philanthropy and social impact  (#409–#411)

*Sources for these are in `081_Philanthropy_and_social_impact.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #409 · CSR and grant opportunity alerts

CSR calls, grants and impact fellowships.

- **Sources:** NGOBox, fundsforngos, CSR portal
- **Tools / how:** RSS/page watcher
- **Runs:** Weekly  ·  **You get:** Grant list

### #410 · Impact startup digest

Social enterprise funding and news.

- **Sources:** IDR, NextBillion, Villgro
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Impact digest

### #411 · Donation tracker (80G)

Log donations and 80G receipts for tax.

- **Sources:** Your donations
- **Tools / how:** Form + sheet
- **Runs:** On donation  ·  **You get:** Tax log

---

# 🗂️ Domains — 🧩 Group L — Specialised Life, Work and Knowledge Areas (Domains 82–100)

<a id="d82"></a>
## Domain 82 — Accounting and taxation  (#412–#414)

*Sources for these are in `082_Accounting_and_taxation.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #412 · Tax deadline calendar

ITR, advance tax, GST and TDS due dates with reminders.

- **Sources:** Income Tax, GST portal, CBIC
- **Tools / how:** Calendar + reminders
- **Runs:** As due  ·  **You get:** Deadline alert

### #413 · Expense and invoice auto-bookkeeping

Invoices and receipts from email auto-extracted into your books.

- **Sources:** Gmail, receipts
- **Tools / how:** OCR + LLM → Zoho Books/Sheets
- **Runs:** Daily  ·  **You get:** Books updated

### #414 · Tax rule change digest

New tax circulars and notifications explained.

- **Sources:** CBDT, CBIC, TaxGuru, Taxmann
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Tax digest

<a id="d83"></a>
## Domain 83 — Insurance  (#415–#417)

*Sources for these are in `083_Insurance.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #415 · Policy renewal reminders

Health, term, vehicle policy renewal alerts.

- **Sources:** Your policies
- **Tools / how:** Calendar
- **Runs:** As due  ·  **You get:** Renewal alert

### #416 · IRDAI rule updates

New IRDAI regulations affecting policyholders.

- **Sources:** IRDAI
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Regulation digest

### #417 · Claim settlement ratio tracker

Yearly claim ratios of insurers to choose better.

- **Sources:** IRDAI annual report, Ditto
- **Tools / how:** Page fetch
- **Runs:** Yearly  ·  **You get:** CSR table

<a id="d84"></a>
## Domain 84 — Automobiles and motorsport  (#418–#420)

*Sources for these are in `084_Automobiles_and_motorsport.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #418 · Car/bike launch and price tracker

New launches and price changes in India.

- **Sources:** Autocar India, Rushlane RSS
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Launch digest

### #419 · F1 and MotoGP race alerts

Race schedule, reminders and results.

- **Sources:** Jolpica F1 API, MotoGP site
- **Tools / how:** API
- **Runs:** Race weekends  ·  **You get:** Race alert

### #420 · Vehicle challan and PUC reminder

Check challans and PUC/insurance expiry for your vehicle.

- **Sources:** Parivahan, e-Challan
- **Tools / how:** Page check + reminder
- **Runs:** Monthly  ·  **You get:** Vehicle alert

<a id="d85"></a>
## Domain 85 — Adventure and outdoor activities  (#421–#423)

*Sources for these are in `085_Adventure_and_outdoor_activities.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #421 · Trek weather and permit alerts

Weather windows and permit updates for planned treks.

- **Sources:** Mountain Forecast, IMD, state permit portals
- **Tools / how:** API + page watcher
- **Runs:** Before treks  ·  **You get:** Trek alert

### #422 · Trek batch opening alerts

New batches from trek organisers.

- **Sources:** Indiahikes, Trek The Himalayas
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Batch alert

### #423 · Outdoor safety digest

Avalanche and mountain safety news.

- **Sources:** Himalayan Club, Explorersweb
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Safety digest

<a id="d86"></a>
## Domain 86 — Events and weddings  (#424–#426)

*Sources for these are in `086_Events_and_weddings.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #424 · Event discovery (tech and startup)

Tech meetups, conferences and startup events near you and online.

- **Sources:** Luma, Meetup, Townscript, Devfolio
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Event list

### #425 · Event reminder + ticket saver

Saves tickets and reminds before events.

- **Sources:** Email confirmations
- **Tools / how:** Gmail parser + calendar
- **Runs:** On booking  ·  **You get:** Calendar entry

### #426 · Wedding/event budget tracker

Budget, vendor and guest tracking template.

- **Sources:** Your inputs
- **Tools / how:** Sheets automation
- **Runs:** On update  ·  **You get:** Budget sheet

<a id="d87"></a>
## Domain 87 — Beverages  (#427–#429)

*Sources for these are in `087_Beverages.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #427 · Coffee/tea price tracker

Coffee and tea auction/commodity prices.

- **Sources:** Coffee Board, Tea Board, ICE futures
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Price chart

### #428 · Beverage industry digest

Beverage brand and FMCG news.

- **Sources:** BeverageDaily, FnB News
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Industry digest

### #429 · Brew log

Log your brews and ratings.

- **Sources:** Your inputs
- **Tools / how:** Bot + sheet
- **Runs:** On brew  ·  **You get:** Brew log

<a id="d88"></a>
## Domain 88 — Jewellery, watches and luxury  (#430–#432)

*Sources for these are in `088_Jewellery_watches_and_luxury.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #430 · Gold and silver rate alert

Daily gold/silver rates and alerts on big moves.

- **Sources:** IBJA rates, MCX, GoodReturns
- **Tools / how:** Page fetch
- **Runs:** Daily  ·  **You get:** Rate alert

### #431 · Sovereign Gold Bond / gold ETF tracker

New SGB tranches and gold ETF NAVs.

- **Sources:** RBI, AMFI
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Gold investment alert

### #432 · Luxury market digest

Luxury brand and watch industry news.

- **Sources:** BoF, Hodinkee RSS
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Luxury digest

<a id="d89"></a>
## Domain 89 — Astrology and traditional beliefs  (#433–#435)

*Sources for these are in `089_Astrology_and_traditional_beliefs.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #433 · Panchang and festival card

Daily panchang for cultural reference.

- **Sources:** Drik Panchang
- **Tools / how:** Page fetch
- **Runs:** Daily  ·  **You get:** Panchang card

### #434 · Real sky vs astrology card

Shows where planets actually are today (astronomy) alongside the cultural calendar.

- **Sources:** JPL Horizons, Stellarium data
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Sky card

### #435 · Claim evaluation reader

Scientific evaluations of astrology and belief claims.

- **Sources:** Skeptical Inquirer, The Conversation
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Reading list

<a id="d90"></a>
## Domain 90 — Science and research ecosystem  (#436–#438)

*Sources for these are in `090_Science_and_research_ecosystem.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #436 · Research funding and fellowship alerts

ANRF, DST, CSIR calls and international fellowships.

- **Sources:** ANRF, DST, PMRF, DAAD
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Funding alert

### #437 · Citation and paper tracker for you

Alerts when papers cite work you follow or new work from chosen authors.

- **Sources:** Semantic Scholar API, OpenAlex API, Google Scholar alerts
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Citation alert

### #438 · Retraction and research-integrity watch

Retractions in fields you read.

- **Sources:** Retraction Watch, PubPeer
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Integrity digest

<a id="d91"></a>
## Domain 91 — Immigration, visas and the diaspora  (#439–#441)

*Sources for these are in `091_Immigration_visas_and_the_diaspora.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #439 · Visa bulletin and processing-time tracker

US visa bulletin, USCIS processing times, visa appointment wait times.

- **Sources:** travel.state.gov, USCIS
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Visa update

### #440 · Scholarship and study-abroad deadlines

DAAD, Chevening, Fulbright, Erasmus deadlines.

- **Sources:** Their websites
- **Tools / how:** Page watcher + calendar
- **Runs:** Monthly  ·  **You get:** Deadline alert

### #441 · Immigration rule change alerts

Rule changes in Canada, UK, Germany, US, Australia.

- **Sources:** IRCC, UKVI, Make it in Germany, USCIS news
- **Tools / how:** RSS/page watcher
- **Runs:** Weekly  ·  **You get:** Rule alert

<a id="d92"></a>
## Domain 92 — Geospatial technology and mapping  (#442–#444)

*Sources for these are in `092_Geospatial_technology_and_mapping.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #442 · Satellite imagery watcher

New Sentinel-2 images over areas you monitor (city growth, farms, floods).

- **Sources:** Copernicus Data Space API, Google Earth Engine
- **Tools / how:** GEE script / sentinelhub
- **Runs:** Weekly  ·  **You get:** Image + change map

### #443 · OSM edit tracker for Kanpur

New map edits and missing data in your area.

- **Sources:** OSM changesets API, Overpass API
- **Tools / how:** API
- **Runs:** Weekly  ·  **You get:** Mapping report

### #444 · GIS tool release digest

QGIS, GDAL, GeoPandas releases.

- **Sources:** GitHub releases, OSGeo news
- **Tools / how:** RSS/API
- **Runs:** Monthly  ·  **You get:** Tool digest

<a id="d93"></a>
## Domain 93 — Polar regions and extreme environments  (#445–#447)

*Sources for these are in `093_Polar_regions_and_extreme_environments.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #445 · Sea-ice and glacier tracker

Arctic/Antarctic sea-ice extent and Himalayan glacier news.

- **Sources:** NSIDC Sea Ice Index, ICIMOD
- **Tools / how:** Data fetch + chart
- **Runs:** Monthly  ·  **You get:** Ice chart

### #446 · Indian Antarctic expedition updates

NCPOR expedition news.

- **Sources:** NCPOR
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Expedition update

### #447 · Extreme environment science digest

Polar and extreme-environment research news.

- **Sources:** Polar Journal, Eos cryosphere
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Digest

<a id="d94"></a>
## Domain 94 — Intelligence and espionage  (#448–#450)

*Sources for these are in `094_Intelligence_and_espionage.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #448 · Declassified document alerts

New declassified releases (history and research).

- **Sources:** CIA Reading Room, National Security Archive, UK National Archives
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Release alert

### #449 · OSINT tool digest

New OSINT tools and techniques (legal, ethical use).

- **Sources:** Bellingcat, OSINT Curious
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Tool digest

### #450 · Security policy briefing

Strategic affairs analysis from think tanks.

- **Sources:** ORF, IDSA, Lawfare, War on the Rocks
- **Tools / how:** RSS + LLM
- **Runs:** Weekly  ·  **You get:** Policy brief

<a id="d95"></a>
## Domain 95 — Women's and reproductive health  (#451–#453)

*Sources for these are in `095_Women_s_and_reproductive_health.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #451 · Women's health research digest

Evidence-based updates (for learning, not medical advice).

- **Sources:** WHO SRH, FOGSI, Lancet women's health
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Health digest

### #452 · Screening and vaccine reminders for family

HPV, cancer screening and checkup reminders for family members.

- **Sources:** Your calendar
- **Tools / how:** Reminders
- **Runs:** As due  ·  **You get:** Reminder

### #453 · Maternal health scheme updates

JSY, PMMVY and related scheme changes.

- **Sources:** MoHFW, WCD
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Scheme update

<a id="d96"></a>
## Domain 96 — Pets and pet care  (#454–#456)

*Sources for these are in `096_Pets_and_pet_care.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #454 · Pet care reminders

Vaccination, deworming and vet visit reminders.

- **Sources:** Your pet profile
- **Tools / how:** Calendar
- **Runs:** As due  ·  **You get:** Reminder

### #455 · Pet food recall alerts

Pet food recalls and safety alerts.

- **Sources:** FDA pet recalls, AVMA
- **Tools / how:** RSS/page watcher
- **Runs:** Monthly  ·  **You get:** Recall alert

### #456 · Adoption listing alerts

New adoptable pets near you.

- **Sources:** Petfinder-style and local shelter pages
- **Tools / how:** Page watcher
- **Runs:** Weekly  ·  **You get:** Adoption alert

<a id="d97"></a>
## Domain 97 — Kids, toys and youth  (#457–#459)

*Sources for these are in `097_Kids_toys_and_youth.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #457 · STEM competition alerts for students

Olympiads, science fairs and coding contests for school students (for mentoring or siblings).

- **Sources:** HBCSE, Code Club, IRIS, FIRST LEGO League
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Competition list

### #458 · Toy and product safety recalls

Toy recalls and BIS safety updates.

- **Sources:** CPSC recalls, EU Safety Gate, BIS
- **Tools / how:** RSS/API
- **Runs:** Monthly  ·  **You get:** Recall alert

### #459 · Kids learning content picker

Weekly curated educational videos and activities.

- **Sources:** PBS Kids, Khan Academy Kids, NatGeo Kids
- **Tools / how:** Curated feed
- **Runs:** Weekly  ·  **You get:** Activity list

<a id="d98"></a>
## Domain 98 — Work, labour and workplace  (#460–#462)

*Sources for these are in `098_Work_labour_and_workplace.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #460 · Labour law and PF updates

Labour code, EPFO and minimum-wage updates.

- **Sources:** Labour ministry, EPFO, Shram Suvidha
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Labour digest

### #461 · Workplace trend digest

Remote work, AI at work and hiring trends.

- **Sources:** HBR, Gallup workplace, LinkedIn Economic Graph
- **Tools / how:** RSS
- **Runs:** Weekly  ·  **You get:** Workplace digest

### #462 · PF passbook checker

Monthly check that PF contributions are credited.

- **Sources:** EPFO member portal
- **Tools / how:** Reminder + manual check
- **Runs:** Monthly  ·  **You get:** PF check

<a id="d99"></a>
## Domain 99 — Books and publishing  (#463–#465)

*Sources for these are in `099_Books_and_publishing.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #463 · New book alerts from favourite authors

Alerts when authors you follow release books.

- **Sources:** Open Library API, Goodreads, Google Books API
- **Tools / how:** API
- **Runs:** Monthly  ·  **You get:** Book alert

### #464 · Reading tracker and notes

Log books, pages, notes and yearly goal.

- **Sources:** Goodreads/StoryGraph, Kindle highlights
- **Tools / how:** Sync + sheet
- **Runs:** Weekly  ·  **You get:** Reading report

### #465 · Publishing industry digest

Publishing and self-publishing news.

- **Sources:** Publishers Weekly, Jane Friedman
- **Tools / how:** RSS
- **Runs:** Monthly  ·  **You get:** Publishing digest

<a id="d100"></a>
## Domain 100 — Photography and filmmaking  (#466–#468)

*Sources for these are in `100_Photography_and_filmmaking.md`. The core engine (#1–#20) also works for this domain: every RSS feed in that file goes into your daily digest.*

### #466 · Golden-hour and weather planner

Sunrise/sunset, golden hour, clouds and moon for photo plans.

- **Sources:** Open-Meteo, PhotoPills-style sun calc (suncalc)
- **Tools / how:** API
- **Runs:** Daily  ·  **You get:** Shoot planner

### #467 · Photo backup and organiser

Auto-backup photos, tag with AI, remove duplicates.

- **Sources:** Phone/camera folders
- **Tools / how:** Immich (self-hosted) or Google Photos
- **Runs:** Continuous  ·  **You get:** Organised library

### #468 · Film festival and contest deadlines

Submission deadlines for festivals and photo contests.

- **Sources:** FilmFreeway, festival sites
- **Tools / how:** Page watcher
- **Runs:** Monthly  ·  **You get:** Deadline alert

---

## Final checklist

- [ ] Core engine running (#1–#20) with a health monitor
- [ ] One Telegram message each morning with your digest
- [ ] Alerts only for things you will act on (fewer, better alerts)
- [ ] Every scraper checked against robots.txt and site terms
- [ ] API keys in secrets; database backed up weekly
- [ ] Trading bots: backtest → paper trade → small real money, never the reverse
