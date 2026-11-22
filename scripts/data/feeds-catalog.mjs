// Candidate feeds by topic ("Name | feed address"). scripts/probe-feeds.mjs keeps only those that answer with a real feed; the data files take them from here.
import { F } from './board-lib.mjs'

export const AI_NEWS = F(`
OpenAI News | https://openai.com/news/rss.xml
Google AI Blog | https://blog.google/technology/ai/rss/
Google DeepMind | https://deepmind.google/blog/rss.xml
Hugging Face Blog | https://huggingface.co/blog/feed.xml
Microsoft AI Blog | https://blogs.microsoft.com/ai/feed/
NVIDIA Blog | https://blogs.nvidia.com/feed/
AWS Machine Learning Blog | https://aws.amazon.com/blogs/machine-learning/feed/
Meta AI Engineering | https://engineering.fb.com/category/ml-applications/feed/
MIT Technology Review: AI | https://www.technologyreview.com/topic/artificial-intelligence/feed
VentureBeat AI | https://venturebeat.com/category/ai/feed/
The Verge: AI | https://www.theverge.com/rss/ai-artificial-intelligence/index.xml
TechCrunch: AI | https://techcrunch.com/category/artificial-intelligence/feed/
Wired: AI | https://www.wired.com/feed/tag/ai/latest/rss
Ars Technica: AI | https://arstechnica.com/ai/feed/
The Gradient | https://thegradient.pub/rss/
Import AI | https://importai.substack.com/feed
Last Week in AI | https://lastweekin.ai/feed
BAIR Blog | https://bair.berkeley.edu/blog/feed.xml
Towards Data Science | https://towardsdatascience.com/feed
Machine Learning Mastery | https://machinelearningmastery.com/feed/
KDnuggets | https://www.kdnuggets.com/feed
Analytics Vidhya | https://www.analyticsvidhya.com/feed/
MarkTechPost | https://www.marktechpost.com/feed/
Unite.AI | https://www.unite.ai/feed/
AI News | https://www.artificialintelligence-news.com/feed/
Synced Review | https://syncedreview.com/feed/
Analytics India Magazine | https://analyticsindiamag.com/feed/
The Batch (DeepLearning.AI) | https://www.deeplearning.ai/the-batch/feed/
Sebastian Raschka | https://magazine.sebastianraschka.com/feed
Lilian Weng | https://lilianweng.github.io/index.xml
Simon Willison | https://simonwillison.net/atom/everything/
Interconnects | https://www.interconnects.ai/feed
Stanford HAI | https://hai.stanford.edu/news/rss.xml
Allen Institute for AI | https://allenai.org/blog/rss.xml
Mistral AI News | https://mistral.ai/rss.xml
Cohere Blog | https://cohere.com/blog/rss.xml
LangChain Blog | https://blog.langchain.dev/rss/
Weights and Biases | https://wandb.ai/fully-connected/rss.xml
`)
export const ARXIV = F(`
arXiv: Artificial Intelligence | https://rss.arxiv.org/rss/cs.AI
arXiv: Machine Learning | https://rss.arxiv.org/rss/cs.LG
arXiv: Computation and Language | https://rss.arxiv.org/rss/cs.CL
arXiv: Computer Vision | https://rss.arxiv.org/rss/cs.CV
arXiv: Robotics | https://rss.arxiv.org/rss/cs.RO
arXiv: Statistics ML | https://rss.arxiv.org/rss/stat.ML
arXiv: Neural and Evolutionary | https://rss.arxiv.org/rss/cs.NE
arXiv: Information Retrieval | https://rss.arxiv.org/rss/cs.IR
arXiv: Cryptography and Security | https://rss.arxiv.org/rss/cs.CR
arXiv: Software Engineering | https://rss.arxiv.org/rss/cs.SE
arXiv: Human-Computer Interaction | https://rss.arxiv.org/rss/cs.HC
arXiv: Distributed Computing | https://rss.arxiv.org/rss/cs.DC
arXiv: Multiagent Systems | https://rss.arxiv.org/rss/cs.MA
arXiv: Quantum Physics | https://rss.arxiv.org/rss/quant-ph
arXiv: Quantitative Biology | https://rss.arxiv.org/rss/q-bio
arXiv: Economics | https://rss.arxiv.org/rss/econ
arXiv: Quantitative Finance | https://rss.arxiv.org/rss/q-fin
arXiv: Astrophysics | https://rss.arxiv.org/rss/astro-ph
arXiv: Mathematics | https://rss.arxiv.org/rss/math
arXiv: Electrical Engineering | https://rss.arxiv.org/rss/eess
`)
export const DEV = F(`
GitHub Blog | https://github.blog/feed/
Stack Overflow Blog | https://stackoverflow.blog/feed/
InfoQ | https://feeds.feedburner.com/InfoQ
The New Stack | https://thenewstack.io/feed/
DEV Community | https://dev.to/feed
freeCodeCamp | https://www.freecodecamp.org/news/rss/
CSS-Tricks | https://css-tricks.com/feed/
Smashing Magazine | https://www.smashingmagazine.com/feed/
Martin Fowler | https://martinfowler.com/feed.atom
Julia Evans | https://jvns.ca/atom.xml
Coding Horror | https://blog.codinghorror.com/rss/
Real Python | https://realpython.com/atom.xml
Node.js Blog | https://nodejs.org/en/feed/blog.xml
Rust Blog | https://blog.rust-lang.org/feed.xml
Go Blog | https://go.dev/blog/feed.atom
Python Insider | https://blog.python.org/feeds/posts/default?alt=rss
JavaScript Weekly | https://javascriptweekly.com/rss/
React Blog | https://react.dev/rss.xml
Cloudflare Blog | https://blog.cloudflare.com/rss/
Netflix Tech Blog | https://netflixtechblog.com/feed
Uber Engineering | https://www.uber.com/blog/engineering/rss/
Meta Engineering | https://engineering.fb.com/feed/
Google Developers Blog | https://developers.googleblog.com/feeds/posts/default
AWS News Blog | https://aws.amazon.com/blogs/aws/feed/
Microsoft DevBlogs | https://devblogs.microsoft.com/landing/feed/
Hacker News: Best | https://hnrss.org/best
Lobsters | https://lobste.rs/rss
Slashdot | https://rss.slashdot.org/Slashdot/slashdotMain
LWN.net | https://lwn.net/headlines/rss
Kubernetes Blog | https://kubernetes.io/feed.xml
Docker Blog | https://www.docker.com/blog/feed/
Hashnode | https://hashnode.com/rss
Medium: Programming | https://medium.com/feed/tag/programming
`)
export const GADGETS = F(`
TechCrunch | https://techcrunch.com/feed/
The Verge | https://www.theverge.com/rss/index.xml
Engadget | https://www.engadget.com/rss.xml
Wired | https://www.wired.com/feed/rss
Ars Technica | https://feeds.arstechnica.com/arstechnica/index
Gizmodo | https://gizmodo.com/rss
Mashable | https://mashable.com/feeds/rss/all
CNET News | https://www.cnet.com/rss/news/
TechRadar | https://www.techradar.com/rss
9to5Mac | https://9to5mac.com/feed/
9to5Google | https://9to5google.com/feed/
Android Authority | https://www.androidauthority.com/feed/
MacRumors | https://feeds.macrumors.com/MacRumors-All
The Next Web | https://thenextweb.com/feed
Techmeme | https://www.techmeme.com/feed.xml
XDA Developers | https://www.xda-developers.com/feed/
Digital Trends | https://www.digitaltrends.com/feed/
Wccftech | https://wccftech.com/feed/
BetaNews | https://betanews.com/feed/
SlashGear | https://www.slashgear.com/feed/
Tom's Guide | https://www.tomsguide.com/feeds/all
Fast Company: Tech | https://www.fastcompany.com/technology/rss
ZDNet | https://www.zdnet.com/news/rss.xml
Tech.eu | https://tech.eu/feed
Gadgets 360 | https://www.gadgets360.com/rss/news
Beebom | https://beebom.com/feed/
91mobiles | https://www.91mobiles.com/hub/feed/
Moneycontrol Tech | https://www.moneycontrol.com/rss/technology.xml
Inc42 | https://inc42.com/feed/
YourStory | https://yourstory.com/feed
Product Hunt | https://www.producthunt.com/feed
`)
export const SECURITY = F(`
Krebs on Security | https://krebsonsecurity.com/feed/
BleepingComputer | https://www.bleepingcomputer.com/feed/
The Hacker News | https://feeds.feedburner.com/TheHackersNews
Dark Reading | https://www.darkreading.com/rss.xml
SecurityWeek | https://feeds.feedburner.com/securityweek
Schneier on Security | https://www.schneier.com/feed/atom/
CISA Advisories | https://www.cisa.gov/cybersecurity-advisories/all.xml
Sophos News | https://news.sophos.com/en-us/feed/
Troy Hunt | https://www.troyhunt.com/rss/
Cisco Talos | https://blog.talosintelligence.com/rss/
Google Project Zero | https://googleprojectzero.blogspot.com/feeds/posts/default
Microsoft Security Blog | https://www.microsoft.com/en-us/security/blog/feed/
CrowdStrike Blog | https://www.crowdstrike.com/blog/feed/
Malwarebytes Labs | https://www.malwarebytes.com/blog/feed/index.xml
Naked Security | https://nakedsecurity.sophos.com/feed/
Graham Cluley | https://grahamcluley.com/feed/
Cyber Security News | https://cybersecuritynews.com/feed/
Infosecurity Magazine | https://www.infosecurity-magazine.com/rss/news/
SANS Internet Storm Center | https://isc.sans.edu/rssfeed.xml
Exploit Database | https://www.exploit-db.com/rss.xml
Packet Storm | https://rss.packetstormsecurity.com/files/
Hackaday | https://hackaday.com/feed/
`)
export const HARDWARE = F(`
Tom's Hardware | https://www.tomshardware.com/feeds/all
Phoronix | https://www.phoronix.com/rss.php
EE Times | https://www.eetimes.com/feed/
IEEE Spectrum | https://spectrum.ieee.org/feeds/feed.rss
ServeTheHome | https://www.servethehome.com/feed/
Ars Technica: Gadgets | https://arstechnica.com/gadgets/feed/
Notebookcheck | https://www.notebookcheck.net/News.152.100.html?type=rss
VideoCardz | https://videocardz.com/feed
Semiconductor Engineering | https://semiengineering.com/feed/
Electrek | https://electrek.co/feed/
`)
export const SCIENCE = F(`
Nature News | https://www.nature.com/nature.rss
Science Magazine News | https://www.science.org/rss/news_current.xml
Scientific American | https://rss.sciam.com/ScientificAmerican-Global
New Scientist | https://www.newscientist.com/feed/home/
Phys.org | https://phys.org/rss-feed/
ScienceDaily | https://www.sciencedaily.com/rss/all.xml
Live Science | https://www.livescience.com/feeds/all
Space.com | https://www.space.com/feeds/all
NASA Breaking News | https://www.nasa.gov/rss/dyn/breaking_news.rss
ESA News | https://www.esa.int/rssfeed/Our_Activities/Space_News
Quanta Magazine | https://www.quantamagazine.org/feed/
Ars Technica: Science | https://arstechnica.com/science/feed/
The Conversation: Science | https://theconversation.com/global/topics/science-and-technology/articles.atom
Universe Today | https://www.universetoday.com/feed/
Sky and Telescope | https://skyandtelescope.org/feed/
SpaceNews | https://spacenews.com/feed/
Nautilus | https://nautil.us/feed/
Aeon | https://aeon.co/feed.rss
Eos | https://eos.org/feed
Smithsonian Magazine: Science | https://www.smithsonianmag.com/rss/science-nature/
`)
export const HEALTH = F(`
STAT News | https://www.statnews.com/feed/
Fierce Biotech | https://www.fiercebiotech.com/rss/xml
Fierce Pharma | https://www.fiercepharma.com/rss/xml
BioPharma Dive | https://www.biopharmadive.com/feeds/news/
Endpoints News | https://endpts.com/feed/
GenomeWeb | https://www.genomeweb.com/rss.xml
MedicalXpress | https://medicalxpress.com/rss-feed/
Healthline News | https://www.healthline.com/rss/health-news
WHO News | https://www.who.int/rss-feeds/news-english.xml
CDC Newsroom | https://tools.cdc.gov/api/v2/resources/media/132608.rss
NIH News | https://www.nih.gov/news-events/news-releases/rss.xml
The Lancet | https://www.thelancet.com/rssfeed/lancet_current.xml
NEJM | https://www.nejm.org/action/showFeed?jc=nejm&type=etoc&feed=rss
Nature Biotechnology | https://www.nature.com/nbt.rss
Nature Medicine | https://www.nature.com/nm.rss
Biopharma Reporter | https://www.biopharma-reporter.com/rss/news
MobiHealthNews | https://www.mobihealthnews.com/feed
Healthcare IT News | https://www.healthcareitnews.com/feed
Medscape | https://www.medscape.com/cx/rssfeeds/2685.xml
ScienceDaily Health | https://www.sciencedaily.com/rss/health_medicine.xml
`)
export const BUSINESS = F(`
CNBC Top News | https://www.cnbc.com/id/100003114/device/rss/rss.html
CNBC Business | https://www.cnbc.com/id/10001147/device/rss/rss.html
CNBC Technology | https://www.cnbc.com/id/19854910/device/rss/rss.html
CNBC Finance | https://www.cnbc.com/id/10000664/device/rss/rss.html
MarketWatch Top Stories | https://feeds.content.dowjones.io/public/rss/mw_topstories
MarketWatch Market Pulse | https://feeds.content.dowjones.io/public/rss/mw_marketpulse
WSJ Markets | https://feeds.content.dowjones.io/public/rss/RSSMarketsMain
WSJ Business | https://feeds.content.dowjones.io/public/rss/WSJcomUSBusiness
Fortune | https://fortune.com/feed/
Forbes Business | https://www.forbes.com/business/feed/
Business Insider | https://feeds.businessinsider.com/custom/all
Harvard Business Review | https://hbr.org/feed
Entrepreneur | https://www.entrepreneur.com/latest.rss
Inc. | https://www.inc.com/rss/
Fast Company | https://www.fastcompany.com/latest/rss
The Economist: Business | https://www.economist.com/business/rss.xml
The Economist: Finance | https://www.economist.com/finance-and-economics/rss.xml
Financial Times: World | https://www.ft.com/world?format=rss
Bloomberg Markets | https://feeds.bloomberg.com/markets/news.rss
Bloomberg Technology | https://feeds.bloomberg.com/technology/news.rss
Bloomberg Politics | https://feeds.bloomberg.com/politics/news.rss
Yahoo Finance | https://finance.yahoo.com/news/rssindex
Investopedia | https://www.investopedia.com/feedbuilder/feed/getfeed?feedName=rss_headline
The Motley Fool | https://www.fool.com/a/feeds/foolwatch?id=foolwatch&format=rss2
Benzinga | https://www.benzinga.com/feed
Seeking Alpha Market Currents | https://seekingalpha.com/market_currents.xml
Barron's | https://www.barrons.com/xml/rss/3_7510.xml
Kiplinger | https://www.kiplinger.com/feed/all
TechCrunch: Startups | https://techcrunch.com/category/startups/feed/
TechCrunch: Venture | https://techcrunch.com/category/venture/feed/
Crunchbase News | https://news.crunchbase.com/feed/
SaaStr | https://www.saastr.com/feed/
Sifted | https://sifted.eu/feed
EU-Startups | https://www.eu-startups.com/feed/
BetaKit | https://betakit.com/feed/
e27 | https://e27.co/feed/
Startup Daily | https://www.startupdaily.net/feed/
Economic Times: Top Stories | https://economictimes.indiatimes.com/rssfeedstopstories.cms
Economic Times: Markets | https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms
Economic Times: Industry | https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms
Economic Times: Tech | https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms
Mint: Companies | https://www.livemint.com/rss/companies
Mint: Markets | https://www.livemint.com/rss/markets
Mint: Money | https://www.livemint.com/rss/money
Business Standard: Markets | https://www.business-standard.com/rss/markets-106.rss
Business Standard: Companies | https://www.business-standard.com/rss/companies-101.rss
Moneycontrol: Business | https://www.moneycontrol.com/rss/business.xml
Moneycontrol: Markets | https://www.moneycontrol.com/rss/marketreports.xml
Financial Express | https://www.financialexpress.com/feed/
The Hindu BusinessLine | https://www.thehindubusinessline.com/feeder/default.rss
`)
export const CRYPTO_NEWS = F(`
CoinDesk | https://www.coindesk.com/arc/outboundfeeds/rss/
Cointelegraph | https://cointelegraph.com/rss
Decrypt | https://decrypt.co/feed
The Block | https://www.theblock.co/rss.xml
Bitcoin Magazine | https://bitcoinmagazine.com/.rss/full/
CryptoSlate | https://cryptoslate.com/feed/
CryptoPotato | https://cryptopotato.com/feed/
NewsBTC | https://www.newsbtc.com/feed/
Bitcoinist | https://bitcoinist.com/feed/
U.Today | https://u.today/rss
BeInCrypto | https://beincrypto.com/feed/
AMBCrypto | https://ambcrypto.com/feed/
CCN | https://www.ccn.com/feed/
Crypto Briefing | https://cryptobriefing.com/feed/
The Daily Hodl | https://dailyhodl.com/feed/
Blockworks | https://blockworks.co/feed
CoinGape | https://coingape.com/feed/
Coin Bureau | https://www.coinbureau.com/feed/
Ethereum Foundation Blog | https://blog.ethereum.org/feed.xml
Bitcoin Core Notices | https://bitcoincore.org/en/rss.xml
Solana News | https://solana.com/news/rss.xml
Chainlink Blog | https://blog.chain.link/rss/
`)
export const GAMING = F(`
IGN | https://feeds.feedburner.com/ign/all
GameSpot | https://www.gamespot.com/feeds/mashup/
Polygon | https://www.polygon.com/rss/index.xml
Kotaku | https://kotaku.com/rss
PC Gamer | https://www.pcgamer.com/rss/
Eurogamer | https://www.eurogamer.net/feed
Rock Paper Shotgun | https://www.rockpapershotgun.com/feed
GamesIndustry.biz | https://www.gamesindustry.biz/feed
VGC | https://www.videogameschronicle.com/feed/
Destructoid | https://www.destructoid.com/feed/
GameRant | https://gamerant.com/feed/
Game Informer | https://www.gameinformer.com/rss.xml
Nintendo Life | https://www.nintendolife.com/feeds/latest
Push Square | https://www.pushsquare.com/feeds/latest
Pure Xbox | https://www.purexbox.com/feeds/latest
Steam News | https://store.steampowered.com/feeds/news.xml
Epic Games Store Blog | https://store.epicgames.com/en-US/news?format=rss
GamesRadar | https://www.gamesradar.com/rss/
Dexerto | https://www.dexerto.com/feed/
Esports Insider | https://esportsinsider.com/feed
Dot Esports | https://dotesports.com/feed
Mobile Games Daily | https://www.pocketgamer.com/rss/
Gamasutra (Game Developer) | https://www.gamedeveloper.com/rss.xml
Unity Blog | https://blog.unity.com/feed
Unreal Engine News | https://www.unrealengine.com/en-US/rss
`)
export const CREATORS = F(`
YouTube Official Blog | https://blog.youtube/rss/
Social Media Today | https://www.socialmediatoday.com/feeds/news/
Social Media Examiner | https://www.socialmediaexaminer.com/feed/
Later Blog | https://later.com/blog/feed/
Buffer Blog | https://buffer.com/resources/rss/
Hootsuite Blog | https://blog.hootsuite.com/feed/
Creator Economy Newsletter | https://creatoreconomy.so/feed
TubeFilter | https://www.tubefilter.com/feed/
Variety | https://variety.com/feed/
The Hollywood Reporter | https://www.hollywoodreporter.com/feed/
Deadline | https://deadline.com/feed/
Rolling Stone | https://www.rollingstone.com/feed/
Billboard | https://www.billboard.com/feed/
Pitchfork | https://pitchfork.com/feed/rss
IndieWire | https://www.indiewire.com/feed/
Film School Rejects | https://filmschoolrejects.com/feed/
Vulture | https://www.vulture.com/rss/index.xml
Entertainment Weekly | https://ew.com/feed/
Podnews | https://podnews.net/rss
Adweek | https://www.adweek.com/feed/
Marketing Land | https://martech.org/feed/
Search Engine Land | https://searchengineland.com/feed
Moz Blog | https://moz.com/feeds/blog
Copyblogger | https://copyblogger.com/feed/
Neil Patel | https://neilpatel.com/blog/feed/
Canva Newsroom | https://www.canva.com/newsroom/rss/
Adobe Blog | https://blog.adobe.com/en/feed.xml
Spotify For Podcasters | https://podcasters.spotify.com/blog/rss
`)
export const SPORTS = F(`
BBC Sport | https://feeds.bbci.co.uk/sport/rss.xml
ESPN Top | https://www.espn.com/espn/rss/news
ESPN NFL | https://www.espn.com/espn/rss/nfl/news
ESPN NBA | https://www.espn.com/espn/rss/nba/news
ESPN Soccer | https://www.espn.com/espn/rss/soccer/news
Sky Sports | https://www.skysports.com/rss/12040
The Guardian: Sport | https://www.theguardian.com/sport/rss
Cricinfo | https://www.espncricinfo.com/rss/content/story/feeds/0.xml
Cricbuzz | https://www.cricbuzz.com/rss-feed/cricket-news
Times of India Sports | https://timesofindia.indiatimes.com/rssfeeds/4719148.cms
Formula1.com | https://www.formula1.com/content/fom-website/en/latest/all.xml
Autosport | https://www.autosport.com/rss/feed/all
Tennis.com | https://www.tennis.com/rss/
Olympics News | https://olympics.com/en/news/rss
FIFA News | https://www.fifa.com/rss-feeds/news
UEFA | https://www.uefa.com/rssfeed/news/rss.xml
The Athletic | https://theathletic.com/rss-feed/
CBS Sports | https://www.cbssports.com/rss/headlines/
Bleacher Report | https://bleacherreport.com/articles/feed
Yahoo Sports | https://sports.yahoo.com/rss/
`)
export const WORLD_NEWS = F(`
BBC News: World | https://feeds.bbci.co.uk/news/world/rss.xml
BBC News: Top Stories | https://feeds.bbci.co.uk/news/rss.xml
BBC News: Business | https://feeds.bbci.co.uk/news/business/rss.xml
BBC News: Technology | https://feeds.bbci.co.uk/news/technology/rss.xml
BBC News: Science | https://feeds.bbci.co.uk/news/science_and_environment/rss.xml
BBC News: Health | https://feeds.bbci.co.uk/news/health/rss.xml
BBC News: Entertainment | https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml
The Guardian: World | https://www.theguardian.com/world/rss
The Guardian: Business | https://www.theguardian.com/uk/business/rss
The Guardian: Technology | https://www.theguardian.com/uk/technology/rss
Al Jazeera | https://www.aljazeera.com/xml/rss/all.xml
DW News | https://rss.dw.com/rdf/rss-en-all
France 24 | https://www.france24.com/en/rss
NPR News | https://feeds.npr.org/1001/rss.xml
NPR World | https://feeds.npr.org/1004/rss.xml
NPR Business | https://feeds.npr.org/1006/rss.xml
NPR Technology | https://feeds.npr.org/1019/rss.xml
CNN Top Stories | http://rss.cnn.com/rss/edition.rss
CNN World | http://rss.cnn.com/rss/edition_world.rss
CNN Business | http://rss.cnn.com/rss/money_latest.rss
Fox News | https://moxie.foxnews.com/google-publisher/latest.xml
ABC News | https://abcnews.go.com/abcnews/topstories
CBS News | https://www.cbsnews.com/latest/rss/main
NBC News | https://feeds.nbcnews.com/nbcnews/public/news
Sky News | https://feeds.skynews.com/feeds/rss/world.xml
The Independent | https://www.independent.co.uk/news/world/rss
Euronews | https://www.euronews.com/rss
ABC Australia | https://www.abc.net.au/news/feed/51120/rss.xml
CBC News | https://www.cbc.ca/webfeed/rss/rss-topstories
Japan Times | https://www.japantimes.co.jp/feed/
South China Morning Post | https://www.scmp.com/rss/91/feed
Straits Times | https://www.straitstimes.com/news/world/rss.xml
CNA Channel NewsAsia | https://www.channelnewsasia.com/rss
Times of India: Top | https://timesofindia.indiatimes.com/rssfeedstopstories.cms
The Hindu | https://www.thehindu.com/news/feeder/default.rss
Hindustan Times | https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml
NDTV | https://feeds.feedburner.com/ndtvnews-top-stories
Indian Express | https://indianexpress.com/feed/
India Today | https://www.indiatoday.in/rss/1206578
UN News | https://news.un.org/feed/subscribe/en/news/all/rss.xml
Reuters via Google? | https://www.reutersagency.com/feed/
AP News | https://feeds.apnews.com/rss/apf-topnews
Axios | https://api.axios.com/feed/
Politico | https://rss.politico.com/politics-news.xml
The Atlantic | https://www.theatlantic.com/feed/all/
Time | https://time.com/feed/
Vox | https://www.vox.com/rss/index.xml
`)
