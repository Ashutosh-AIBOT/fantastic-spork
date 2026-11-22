// Events: the biggest events of each sector (recent and coming), research venues and hackathons. A workspace is a sector (AI and Tech, Bio and Health, Gaming, ...),
// a profile is a kind of event (conferences, hackathons, research venues), a card holds 20 or more websites: the official event sites (links), public calendars that are read
// (the tech-conferences data), and GDELT news searches that show what was just held or announced. Edit this file, then: node scripts/add-board-sources.mjs --board=events
import { A, card, G, LK, profile, workspace } from './board-lib.mjs'
import { split } from './world-trending.mjs'

const WHY = 'official event site: open it for dates, venue and tickets'
const E = (rows) => LK(rows.trim().split('\n').map((r) => `${r.trim()} | ${WHY}`).join('\n'))
/** News searches for a list of event names: what was just held or announced. */
const NEWS = (names) => G(names, (n) => `${n}: latest news`)
const CONFS = (topics) => topics.map((t) => A(`Conference calendar: ${t}`, 'https://confs.tech/', `confs:${t}`, `Upcoming ${t} conferences with dates, city and call for papers (public tech-conferences data)`, 2))
const cards = (list) => list.map((c, i) => ({ ...c, section: `${i + 1}. ${c.section}` }))
const sized = (section, sites) => split(section, sites, 22)

const biz = profile('Global business and economy', 'The top forums where business leaders, investors and governments meet.', cards(sized('Business forums and summits', [...E(`
World Economic Forum (Davos) | https://www.weforum.org/events/world-economic-forum-annual-meeting-2027/
Summer Davos (Annual Meeting of New Champions) | https://www.weforum.org/events/annual-meeting-of-the-new-champions-2026/
Fortune Global Forum | https://fortune.com/conferences/
Forbes Global CEO Conference | https://www.forbes.com/events/
Milken Institute Global Conference | https://milkeninstitute.org/events/global-conference
Aspen Ideas Festival | https://www.aspenideas.org/
SelectUSA Investment Summit | https://www.selectusasummit.us/
Boao Forum for Asia | https://www.boaoforum.org/en/
Future Investment Initiative (FII) | https://fii-institute.org/
Bloomberg New Economy Forum | https://www.bloomberglp.com/neweconomyforum/
TIME100 Summit | https://time.com/collection/time100-summit/
CNBC Delivering Alpha | https://www.cnbc.com/delivering-alpha/
Reuters NEXT | https://www.reuters.com/events/next/
FT Weekend Festival | https://ftweekendfestival.com/
Vibrant Gujarat Global Summit | https://vibrantgujarat.com/
Global Investors Summit (Madhya Pradesh) | https://www.mpgis.in/
Rising Rajasthan Global Investment Summit | https://rising.rajasthan.gov.in/
UP Global Investors Summit | https://www.upgis.in/
India Economic Conclave | https://economictimes.indiatimes.com/et-conclave
Hurun India Events | https://www.hurunindia.com/
Economic Times World Leaders Forum | https://economictimes.indiatimes.com/wlf
CII Annual Session | https://www.cii.in/
FICCI Events | https://ficci.in/events.asp
G20 Summit | https://www.g20.org/
B20 Summit | https://www.b20.org/
Raisina Dialogue | https://www.orfonline.org/raisina-dialogue
St. Petersburg International Economic Forum | https://forumspb.com/en/
Summer Davos Tianjin | https://www.weforum.org/events/
World Government Summit | https://www.worldgovernmentsummit.org/
Saudi Business Forum | https://www.fii-institute.org/
Qatar Economic Forum | https://qatareconomicforum.com/
`), ...NEWS(['World Economic Forum', 'Davos', 'Fortune Global Forum', 'Global Investors Summit', 'CEO summit', 'business summit', 'G20 summit', 'investment summit', 'economic forum'])])) )
const founders = profile('Founders, CEOs and startups', 'Where founders, CEOs and investors gather.', cards(sized('Startup and founder events', [...E(`
Web Summit | https://websummit.com/
Slush | https://slush.org/
TechCrunch Disrupt | https://techcrunch.com/events/
Collision | https://collisionconf.com/
SaaStr Annual | https://www.saastrannual.com/
Founders Forum | https://ffglobal.com/
Startup Grind Global Conference | https://www.startupgrind.com/
TiE Global Summit | https://www.tie.org/
Station F Events | https://stationf.co/events
Y Combinator Demo Day | https://www.ycombinator.com/demoday
Techstars Events | https://www.techstars.com/events
Startup India Events | https://www.startupindia.gov.in/content/sih/en/events.html
Nasscom Product Conclave | https://nasscom.in/events
YourStory TechSparks | https://yourstory.com/techsparks
Inc42 Founder Events | https://inc42.com/events/
Startup Mahakumbh | https://startupmahakumbh.org/
Global Fintech Fest | https://www.globalfintechfest.com/
Dreamforce | https://www.salesforce.com/dreamforce/
Money20/20 | https://www.money2020.com/
Collision at Web Summit Vancouver | https://vancouver.websummit.com/
RISE Conference | https://riseconf.com/
VivaTech | https://vivatechnology.com/
GITEX Global | https://www.gitex.com/
LEAP | https://onegiantleap.com/
SXSW | https://www.sxsw.com/
Mobile World Congress | https://www.mwcbarcelona.com/
CES | https://www.ces.tech/
IFA Berlin | https://www.ifa-berlin.com/
Computex | https://www.computex.biz/
Startup World Cup | https://www.startupworldcup.io/
`), ...NEWS(['Web Summit', 'Slush', 'TechCrunch Disrupt', 'VivaTech', 'GITEX', 'CES', 'Mobile World Congress', 'startup conference', 'SXSW'])])))

const aiConf = profile('AI conferences', 'The main AI and machine-learning conferences and company events.', cards(sized('AI conferences and company events', [...E(`
NeurIPS | https://neurips.cc/
ICML | https://icml.cc/
ICLR | https://iclr.cc/
CVPR | https://cvpr.thecvf.com/
ECCV | https://eccv.ecva.net/
ICCV | https://iccv.thecvf.com/
ACL | https://www.aclweb.org/portal/
EMNLP | https://2026.emnlp.org/
AAAI | https://aaai.org/conference/aaai/
IJCAI | https://ijcai.org/
KDD | https://kdd.org/
RecSys | https://recsys.acm.org/
Interspeech | https://www.interspeech2026.org/
CoRL (Robot Learning) | https://www.corl.org/
ICRA | https://www.ieee-icra.org/
RSS (Robotics) | https://roboticsconference.org/
NVIDIA GTC | https://www.nvidia.com/gtc/
Google I/O | https://io.google/
Google Cloud Next | https://cloud.withgoogle.com/next
Microsoft Build | https://build.microsoft.com/
Microsoft Ignite | https://ignite.microsoft.com/
AWS re:Invent | https://reinvent.awsevents.com/
Meta Connect | https://www.metaconnect.com/
Apple WWDC | https://developer.apple.com/wwdc/
OpenAI DevDay | https://openai.com/devday/
Databricks Data + AI Summit | https://www.databricks.com/dataaisummit
Snowflake Summit | https://www.snowflake.com/summit/
Ai4 | https://ai4.io/
World Summit AI | https://worldsummit.ai/
AI Engineer World's Fair | https://www.ai.engineer/
ODSC | https://odsc.com/
AI Summit London | https://london.theaisummit.com/
AI Everything (GITEX) | https://aieverything.com/
Global AI Summit (Riyadh) | https://gaisummit.sa/
India AI Impact Summit | https://impact.indiaai.gov.in/
AI Action Summit | https://www.elysee.fr/en/sommet-pour-l-action-sur-l-ia
`), ...NEWS(['NeurIPS', 'ICML', 'Google I/O', 'NVIDIA GTC', 'Microsoft Build', 'OpenAI DevDay', 'AWS re:Invent', 'AI summit', 'AI conference'])])))
const aiHack = profile('AI and tech hackathons', 'Hackathons in AI, software and hardware, worldwide and in India.', cards(sized('Hackathons and challenges', [...E(`
Devpost | https://devpost.com/hackathons
MLH (Major League Hacking) | https://mlh.io/events
ETHGlobal | https://ethglobal.com/events
Devfolio | https://devfolio.co/hackathons
Kaggle Competitions | https://www.kaggle.com/competitions
HackerEarth | https://www.hackerearth.com/challenges/hackathon/
Unstop Hackathons | https://unstop.com/hackathons
lablab.ai | https://lablab.ai/event
DoraHacks | https://dorahacks.io/hackathon
Hackathon.com | https://www.hackathon.com/
Smart India Hackathon | https://www.sih.gov.in/
Google Solution Challenge | https://developers.google.com/community/gdsc-solution-challenge
Microsoft Imagine Cup | https://imaginecup.microsoft.com/
NASA Space Apps Challenge | https://www.spaceappschallenge.org/
TreeHacks | https://www.treehacks.com/
HackMIT | https://hackmit.org/
PennApps | https://pennapps.com/
CalHacks | https://calhacks.io/
HackTheNorth | https://hackthenorth.com/
HackZurich | https://digitalfestival.ch/en/Hackzurich
Junction (Helsinki) | https://hackjunction.com/
Hack the Box Events | https://www.hackthebox.com/events
Codeforces Contests | https://codeforces.com/contests
LeetCode Contests | https://leetcode.com/contest/
CodeChef Contests | https://www.codechef.com/contests
AtCoder | https://atcoder.jp/contests/
Google Code Jam Archive | https://codingcompetitions.withgoogle.com/
Facebook Hacker Cup | https://www.facebook.com/codingcompetitions/hacker-cup
Topcoder Challenges | https://www.topcoder.com/challenges
Zindi Competitions | https://zindi.africa/competitions
DrivenData | https://www.drivendata.org/competitions/
AIcrowd | https://www.aicrowd.com/challenges
Hugging Face Events | https://huggingface.co/events
Product Hunt Hackathons | https://www.producthunt.com/
`), ...NEWS(['hackathon', 'AI hackathon', 'hackathon winners', 'Smart India Hackathon', 'ETHGlobal', 'Devpost hackathon'])])))
const research = profile('Research venues and deadlines', 'Where research is presented and when papers are due: calendars that are read and venue sites.', cards([
  ...sized('Developer and research conference calendars', [...CONFS(['data', 'devops', 'security', 'python', 'javascript', 'golang', 'rust', 'general', 'ux', 'product', 'networking', 'typescript', 'java', 'android', 'ios', 'php', 'dotnet', 'ruby', 'scala', 'kotlin', 'graphql', 'tech-comm', 'cpp', 'elixir', 'css']), ...E(`
AI Deadlines | https://aideadlin.es/
WikiCFP | http://www.wikicfp.com/cfp/
CCF Deadlines | https://ccfddl.com/
Conference Index | https://conferenceindex.org/
ResearchGate Conferences | https://www.researchgate.net/
IEEE Conferences | https://www.ieee.org/conferences/
ACM Conferences | https://www.acm.org/conferences
Springer Conferences | https://www.springer.com/gp/computer-science/lncs/conference-proceedings-guidelines
arXiv | https://arxiv.org/
OpenReview | https://openreview.net/
Papers With Code | https://paperswithcode.com/
Semantic Scholar | https://www.semanticscholar.org/
Google Scholar Metrics | https://scholar.google.com/citations?view_op=top_venues
Allen AI | https://allenai.org/
`)])]))

const bio = profile('Biotech, pharma and health events', 'The big meetings of biotech, pharma, medicine and digital health.', cards(sized('Biotech and health conferences', [...E(`
BIO International Convention | https://www.bio.org/events/bio-international-convention
J.P. Morgan Healthcare Conference | https://www.jpmorgan.com/solutions/cib/events/healthcare-conference
ASCO Annual Meeting | https://conferences.asco.org/am/
ESMO Congress | https://www.esmo.org/meeting-calendar
ASH Annual Meeting | https://www.hematology.org/meetings/annual-meeting
AACR Annual Meeting | https://www.aacr.org/meetings/
ASGCT Annual Meeting | https://annualmeeting.asgct.org/
ISMB | https://www.iscb.org/ismb2026
ESHG | https://www.eshg.org/
ASHG | https://www.ashg.org/meetings/
RSNA | https://www.rsna.org/annual-meeting
HLTH | https://www.hlth.com/
HIMSS | https://www.himssconference.com/
MEDICA | https://www.medica-tradefair.com/
Arab Health | https://www.arabhealthonline.com/
BioAsia | https://bioasia.in/
Biotech Showcase | https://informaconnect.com/biotech-showcase/
BIO-Europe | https://informaconnect.com/bioeurope/
World Health Summit | https://www.worldhealthsummit.org/
World Health Assembly | https://www.who.int/about/governance/world-health-assembly
Alzheimer's Association International Conference | https://aaic.alz.org/
AHA Scientific Sessions | https://professional.heart.org/en/meetings
ESC Congress | https://www.escardio.org/Congresses-Events/ESC-Congress
Digital Health Summit (CES) | https://www.ces.tech/
Healthcare Innovation Summit | https://hitconsultant.net/events/
SynBioBeta | https://www.synbiobeta.com/
BIO Digital | https://www.bio.org/events
Nature Conferences | https://conferences.nature.com/
Cold Spring Harbor Meetings | https://meetings.cshl.edu/
Gordon Research Conferences | https://www.grc.org/
`), ...NEWS(['BIO International Convention', 'JP Morgan Healthcare Conference', 'ASCO', 'biotech conference', 'medical conference', 'ESMO', 'digital health summit'])])))
const bioHack = profile('Bio and health hackathons', 'Hackathons and challenges in biotech, medicine and health.', cards(sized('Bio and health hackathons', [...E(`
MIT Hacking Medicine | https://hackingmedicine.mit.edu/
Hack4Health | https://www.hack4health.org/
HealthHack | https://www.healthhack.org/
Biohackathon | https://biohackathon.org/
iGEM | https://igem.org/
Open Targets Hackathon | https://www.opentargets.org/
HIMSS Hackathon | https://www.himss.org/
HL7 FHIR Connectathon | https://confluence.hl7.org/display/FHIR/FHIR+Connectathons
Hack for Health Africa | https://hackhealthafrica.com/
Global Health Hackathon | https://www.globalhealthhackathon.org/
BioHackathon Europe | https://biohackathon-europe.org/
COVID-19 Hackathons (Devpost) | https://devpost.com/hackathons?themes[]=Health
NIH Challenges | https://www.nih.gov/research-training/medical-research-initiatives/challenges
XPRIZE | https://www.xprize.org/
Kaggle Health Challenges | https://www.kaggle.com/competitions
DREAM Challenges | https://dreamchallenges.org/
CASP | https://predictioncenter.org/
Grand Challenge (medical imaging) | https://grand-challenge.org/
HealthTech Hackathon India | https://unstop.com/hackathons
Bio Hackathon (Devfolio) | https://devfolio.co/hackathons
`), ...NEWS(['biotech hackathon', 'health hackathon', 'iGEM', 'medical innovation challenge', 'XPRIZE'])])))

const fin = profile('Finance, fintech and crypto events', 'Fintech, banking, crypto and blockchain events and their hackathons.', cards(sized('Fintech and crypto events', [...E(`
Money20/20 USA | https://us.money2020.com/
Money20/20 Europe | https://europe.money2020.com/
Singapore FinTech Festival | https://www.fintechfestival.sg/
Global Fintech Fest (India) | https://www.globalfintechfest.com/
Finovate | https://informaconnect.com/finovate/
Sibos | https://www.sibos.com/
Bitcoin Conference | https://b.tc/conference
Consensus | https://consensus.coindesk.com/
TOKEN2049 | https://www.token2049.com/
ETHDenver | https://www.ethdenver.com/
Devcon | https://devcon.org/
Permissionless | https://blockworks.co/event/permissionless
Messari Mainnet | https://messari.io/mainnet
Korea Blockchain Week | https://www.koreablockchainweek.com/
Solana Breakpoint | https://solana.com/breakpoint
EthCC | https://ethcc.io/
Binance Blockchain Week | https://www.binance.com/en/events
WebX Tokyo | https://web-x.io/
Blockchain Futures | https://blockchainfutures.org/
Paris Blockchain Week | https://www.parisblockchainweek.com/
Dubai AI & Web3 Festival | https://dubaifintechsummit.com/
Fintech Meetup | https://fintechmeetup.com/
LendIt Fintech | https://www.lendit.com/
Money Expo | https://moneyexpo.com/
Fed Jackson Hole Symposium | https://www.kansascityfed.org/research/jackson-hole-economic-symposium/
IMF-World Bank Annual Meetings | https://www.imf.org/en/Meetings
BIS Annual Conference | https://www.bis.org/events/
ECB Forum on Central Banking | https://www.ecb.europa.eu/pub/conferences/
RBI Global Fintech Events | https://www.rbi.org.in/
NPCI Events | https://www.npci.org.in/
`), ...NEWS(['Bitcoin conference', 'Consensus crypto', 'TOKEN2049', 'Money20/20', 'fintech festival', 'ETHDenver', 'Jackson Hole', 'IMF annual meetings', 'blockchain week'])])))

const gaming = profile('Gaming conferences and expos', 'Game shows, award nights, esports tournaments and developer conferences.', cards(sized('Gaming events', [...E(`
Gamescom | https://www.gamescom.global/
Game Developers Conference (GDC) | https://gdconf.com/
Tokyo Game Show | https://tgs.cesa.or.jp/en/
PAX West | https://west.paxsite.com/
PAX East | https://east.paxsite.com/
Summer Game Fest | https://www.summergamefest.com/
The Game Awards | https://thegameawards.com/
BlizzCon | https://blizzcon.com/
EVO | https://www.evo.gg/
Esports World Cup | https://esportsworldcup.com/
ESL Intel Extreme Masters | https://www.intelextrememasters.com/
PGL Majors | https://pglesports.com/
The International (Dota 2) | https://www.dota2.com/
League of Legends Worlds | https://lolesports.com/
VCT Champions (Valorant) | https://valorantesports.com/
BGMI Esports | https://www.battlegroundsmobileindia.com/
IndieCade | https://www.indiecade.com/
Steam Next Fest | https://store.steampowered.com/sale/nextfest
Day of the Devs | https://www.dayofthedevs.com/
Global Game Jam | https://globalgamejam.org/
Ludum Dare | https://ldjam.com/
GMTK Game Jam | https://itch.io/jam/gmtk-2026
itch.io Jams | https://itch.io/jams
India Game Developer Conference | https://indiagdc.com/
Nasscom Game Developer Conference | https://nasscom.in/
Dreamhack | https://dreamhack.com/
ChinaJoy | https://www.chinajoy.net/
Develop:Brighton | https://www.developbrighton.com/
Pocket Gamer Connects | https://www.pocketgamerconnects.com/
Gaming in India Summit | https://www.gamingsummitindia.com/
`), ...NEWS(['Gamescom', 'Game Awards', 'Summer Game Fest', 'Tokyo Game Show', 'Esports World Cup', 'EVO tournament', 'game jam', 'GDC', 'esports tournament'])])))
const gameHack = profile('Game jams and gaming hackathons', 'Game jams and challenges for developers and players.', cards(sized('Game jams and challenges', [...E(`
Global Game Jam | https://globalgamejam.org/
Ludum Dare | https://ldjam.com/
itch.io Jams | https://itch.io/jams
GMTK Game Jam (all jams) | https://itch.io/jams
Brackeys Game Jam | https://itch.io/jams
Mini Jam | https://itch.io/jams
7DFPS | https://itch.io/jams
Cyberpunk Jam | https://itch.io/jams
Godot Wild Jam | https://itch.io/jams
Unity Game Jams | https://unity.com/events
Unreal Engine Challenges | https://www.unrealengine.com/en-US/events
Epic MegaJam | https://itch.io/jams
Game Off (GitHub) | https://itch.io/jam/game-off-2026
Devpost Game Hackathons | https://devpost.com/hackathons?themes[]=Gaming
Reality Hackathons | https://www.hackathon.com/
Xbox Game Dev Events | https://developer.microsoft.com/en-us/games/
PlayStation Partners | https://partners.playstation.net/
Roblox Developers Events | https://create.roblox.com/
Minecraft Marketplace Events | https://www.minecraft.net/
Steam Game Festivals | https://store.steampowered.com/sale/
`), ...NEWS(['game jam', 'gaming hackathon', 'Global Game Jam', 'indie game festival', 'game developers conference'])])))

const content = profile('Content creation and media events', 'Creator conferences, film festivals, music and marketing events.', cards(sized('Creator, film and media events', [...E(`
VidCon | https://www.vidcon.com/
Cannes Lions | https://www.canneslions.com/
Creator Economy Expo | https://www.creatoreconomyexpo.com/
TwitchCon | https://www.twitchcon.com/
YouTube Brandcast | https://www.youtube.com/
Content Marketing World | https://www.contentmarketingworld.com/
Social Media Marketing World | https://www.socialmediaexaminer.com/smmw/
Podcast Movement | https://podcastmovement.com/
Adobe MAX | https://max.adobe.com/
NAB Show | https://nabshow.com/
IBC Show | https://www.ibc.org/
Sundance Film Festival | https://festival.sundance.org/
Cannes Film Festival | https://www.festival-cannes.com/en/
Venice Film Festival | https://www.labiennale.org/en/cinema
Berlin Film Festival | https://www.berlinale.de/en/home.html
TIFF | https://www.tiff.net/
IFFI Goa | https://www.iffigoa.org/
San Diego Comic-Con | https://www.comic-con.org/
New York Comic Con | https://www.newyorkcomiccon.com/
Comic Con India | https://www.comiccon.in/
Coachella | https://www.coachella.com/
Sunburn Festival | https://www.sunburn.in/
Grammy Awards | https://www.grammy.com/
Oscars | https://www.oscars.org/
Filmfare Awards | https://www.filmfare.com/awards
Webby Awards | https://www.webbyawards.com/
Streamy Awards | https://thestreamys.com/
Social Media Week | https://socialmediaweek.org/
Digital Marketing World Forum | https://dmwf.com/
Canva Create | https://www.canva.com/create/
Figma Config | https://config.figma.com/
Behind the Scenes (Creators) | https://www.tubefilter.com/events/
`), ...NEWS(['VidCon', 'Cannes Lions', 'Sundance', 'Comic-Con', 'Oscars', 'film festival', 'music festival', 'creator conference', 'TwitchCon'])])))
const creatorHack = profile('Creator and design challenges', 'Design, film, music and content challenges and hackathons.', cards(sized('Creator challenges', [...E(`
Adobe Creative Jam | https://www.adobe.com/events.html
Behance Challenges | https://www.behance.net/
Dribbble Challenges | https://dribbble.com/
Figma Community Challenges | https://www.figma.com/community
Canva Design Challenges | https://www.canva.com/
48 Hour Film Project | https://www.48hourfilm.com/
Sundance Ignite | https://www.sundance.org/
YouTube Creator Programs | https://www.youtube.com/creators/
TikTok Creator Challenges | https://www.tiktok.com/creators/
Spotify Open Mic | https://artists.spotify.com/
Music Hackathon (Music Tech Fest) | https://www.musictechfest.net/
Hack the Music | https://devpost.com/hackathons?themes[]=Music
Design Hackathons | https://www.hackathon.com/
Awwwards | https://www.awwwards.com/
Red Dot Design Award | https://www.red-dot.org/
Core77 Design Awards | https://designawards.core77.com/
Webflow Conf | https://webflow.com/conf
Devpost Design Hackathons | https://devpost.com/hackathons?themes[]=Design
Writing Contests (Reedsy) | https://blog.reedsy.com/writing-contests/
Short Film Challenges (Film Freeway) | https://filmfreeway.com/
`), ...NEWS(['design hackathon', 'film challenge', 'creative competition', 'music hackathon'])])))

const space = profile('Space, energy and climate events', 'Space congresses, air shows, energy and climate summits.', cards(sized('Space, energy and climate events', [...E(`
International Astronautical Congress | https://www.iac2026.org/
Space Symposium | https://www.spacesymposium.org/
Paris Air Show | https://www.siae.fr/en/
Farnborough International Airshow | https://www.farnboroughairshow.com/
Aero India | https://www.aeroindia.gov.in/
AGU Fall Meeting | https://www.agu.org/annual-meeting
EGU General Assembly | https://www.egu.eu/
COP Climate Conference | https://unfccc.int/conferences
London Climate Action Week | https://climateactionweek.com/
CERAWeek | https://ceraweek.com/
World Hydrogen Summit | https://www.world-hydrogen-summit.com/
Intersolar | https://www.intersolar.de/
RE-Invest India | https://www.reinvestindia.in/
India Energy Week | https://indiaenergyweek.com/
Gastech | https://www.gastechevent.com/
Offshore Technology Conference | https://2026.otcnet.org/
Climate Week NYC | https://www.climateweeknyc.org/
Bonn Climate Conference | https://unfccc.int/
SpaceX Launch Events | https://www.spacex.com/launches/
ISRO Launch Schedule | https://www.isro.gov.in/
NASA Events | https://www.nasa.gov/events/
ESA Events | https://www.esa.int/Newsroom/Events
Global Space Exploration Conference | https://www.iafastro.org/events/
SmallSat | https://smallsat.org/
Mobile Satellite Users Conference | https://www.satellite2026.com/
SpaceCom | https://spacecomexpo.com/
Electric Vehicle Symposium | https://evs39.org/
Battery Show | https://www.thebatteryshow.com/
Solar and Storage Live | https://www.terrapinn.com/
World Nuclear Exhibition | https://www.world-nuclear-exhibition.com/
`), ...NEWS(['COP climate summit', 'International Astronautical Congress', 'Paris Air Show', 'India Energy Week', 'space conference', 'climate week', 'hydrogen summit'])])))

export const EVENTS_WORKSPACES = [
  workspace('events-top-business-events', 'Top Business Events', 'The forums and summits where business leaders, founders and investors meet, with the news of what was just held.', [biz, founders]),
  workspace('events-ai-and-tech', 'AI and Tech Events', 'AI and tech conferences, company events, developer and research calendars, and hackathons.', [aiConf, aiHack, research]),
  workspace('events-bio-and-health', 'Bio and Health Events', 'Biotech, pharma and medical meetings, and bio and health hackathons.', [bio, bioHack]),
  workspace('events-finance-and-crypto', 'Finance and Crypto Events', 'Fintech, banking, crypto and blockchain events.', [fin]),
  workspace('events-gaming', 'Gaming Events', 'Game shows, award nights, esports tournaments, developer conferences and game jams.', [gaming, gameHack]),
  workspace('events-content-creation', 'Content Creation Events', 'Creator conferences, film and music festivals, awards and design challenges.', [content, creatorHack]),
  workspace('events-space-energy-climate', 'Space, Energy and Climate Events', 'Space congresses, air shows, energy and climate summits.', [space])
]
