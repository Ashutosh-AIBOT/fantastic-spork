// Country News: one workspace for each country, 14 profiles for each (the way you look at a country: top stories, politics, economy and wealth, technology, crime and safety, issues and
// shortages, business and top companies, trade (imports and exports), health, energy and environment, education and jobs, people, culture sports and gaming, defence and foreign affairs),
// and two cards for each profile: the news (GDELT English news searches and the country's English-language outlets) and the numbers (World Bank indicators and official statistics pages).
// All in English. Add a country by adding a line to COUNTRIES, then: node scripts/probe-feeds.mjs && node scripts/add-board-sources.mjs --board=country-news
import { A, card, F, G, LK, profile, workspace } from './board-lib.mjs'

const GLOBAL_NEWS = F(`
BBC News: World | https://feeds.bbci.co.uk/news/world/rss.xml
The Guardian: World | https://www.theguardian.com/world/rss
Al Jazeera | https://www.aljazeera.com/xml/rss/all.xml
DW News | https://rss.dw.com/rdf/rss-en-all
France 24 | https://www.france24.com/en/rss
NPR World | https://feeds.npr.org/1004/rss.xml
UN News | https://news.un.org/feed/subscribe/en/news/all/rss.xml
`)
const BBC = (p) => `https://feeds.bbci.co.uk/news/world/${p}/rss.xml`
const GUARD = (s) => `https://www.theguardian.com/world/${s}/rss`
const UN = (r) => `https://news.un.org/feed/subscribe/en/news/region/${r}/feed/rss.xml`
/** [name, ISO2, ISO3, Guardian slug, BBC path, UN region, outlets "Name | feed" ...] */
const COUNTRIES = [
  ['India', 'IN', 'IND', 'india', 'asia/india', 'asia-pacific', `Times of India | https://timesofindia.indiatimes.com/rssfeedstopstories.cms
The Hindu | https://www.thehindu.com/news/national/feeder/default.rss
Hindustan Times | https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml
NDTV | https://feeds.feedburner.com/ndtvnews-top-stories
Indian Express | https://indianexpress.com/feed/
India Today | https://www.indiatoday.in/rss/1206578
Firstpost | https://www.firstpost.com/commonfeeds/v1/mfp/rss/india.xml
Scroll.in | https://scroll.in/feed
The Wire | https://thewire.in/feed
The Print | https://theprint.in/feed/
Deccan Herald | https://www.deccanherald.com/rss/national.rss
News18 | https://www.news18.com/rss/india.xml
Economic Times | https://economictimes.indiatimes.com/rssfeedstopstories.cms
Mint | https://www.livemint.com/rss/news
Business Standard | https://www.business-standard.com/rss/home_page_top_stories.rss`],
  ['United States', 'US', 'USA', 'us-news', 'us_and_canada', 'americas', `New York Times | https://rss.nytimes.com/services/xml/rss/nyt/US.xml
Washington Post | https://feeds.washingtonpost.com/rss/national
USA Today | http://rssfeeds.usatoday.com/usatoday-NewsTopStories
The Hill | https://thehill.com/feed/
Politico | https://rss.politico.com/politics-news.xml
NBC News | https://feeds.nbcnews.com/nbcnews/public/news
CBS News | https://www.cbsnews.com/latest/rss/main
ABC News | https://abcnews.go.com/abcnews/topstories
Newsweek | https://www.newsweek.com/rss
Axios | https://api.axios.com/feed/
Los Angeles Times | https://www.latimes.com/local/rss2.0.xml
CNBC | https://www.cnbc.com/id/100003114/device/rss/rss.html`],
  ['China', 'CN', 'CHN', 'china', 'asia/china', 'asia-pacific', `South China Morning Post | https://www.scmp.com/rss/4/feed
China Daily | http://www.chinadaily.com.cn/rss/china_rss.xml
Global Times | https://www.globaltimes.cn/rss/outbrain.xml
CGTN | https://www.cgtn.com/subscribe/rss/section/china.xml
Xinhua | http://www.xinhuanet.com/english/rss/chinarss.xml
Sixth Tone | https://www.sixthtone.com/rss
Caixin Global | https://www.caixinglobal.com/rss/
Nikkei Asia | https://asia.nikkei.com/rss/feed/nar`],
  ['United Kingdom', 'GB', 'GBR', 'uk', 'uk', 'europe', `BBC News: UK | https://feeds.bbci.co.uk/news/uk/rss.xml
The Guardian: UK | https://www.theguardian.com/uk-news/rss
Sky News: UK | https://feeds.skynews.com/feeds/rss/uk.xml
The Independent | https://www.independent.co.uk/news/uk/rss
The Telegraph | https://www.telegraph.co.uk/rss.xml
Evening Standard | https://www.standard.co.uk/rss
Financial Times: UK | https://www.ft.com/world/uk?format=rss
The Conversation UK | https://theconversation.com/uk/articles.atom`],
  ['Germany', 'DE', 'DEU', 'germany', 'europe', 'europe', `DW: Germany | https://rss.dw.com/rdf/rss-en-ger
The Local Germany | https://www.thelocal.de/feed
Spiegel International | https://www.spiegel.de/international/index.rss
Tagesschau | https://www.tagesschau.de/xml/rss2/
Handelsblatt Today | https://www.handelsblatt.com/contentexport/feed/schlagzeilen`],
  ['France', 'FR', 'FRA', 'france', 'europe', 'europe', `France 24 | https://www.france24.com/en/france/rss
RFI English | https://www.rfi.fr/en/rss
The Local France | https://www.thelocal.fr/feed
Connexion France | https://www.connexionfrance.com/rss
Euronews France | https://www.euronews.com/rss?level=theme&name=news`],
  ['Japan', 'JP', 'JPN', 'japan', 'asia/japan', 'asia-pacific', `Japan Times | https://www.japantimes.co.jp/feed/
NHK World | https://www3.nhk.or.jp/nhkworld/en/news/feeds/
Kyodo News | https://english.kyodonews.net/rss/news.xml
Asahi Shimbun | https://www.asahi.com/ajw/rss/
Nikkei Asia | https://asia.nikkei.com/rss/feed/nar
Mainichi | https://mainichi.jp/english/rss/`],
  ['Russia', 'RU', 'RUS', 'russia', 'europe', 'europe', `The Moscow Times | https://www.themoscowtimes.com/rss/news
TASS | https://tass.com/rss/v2.xml
Meduza | https://meduza.io/rss/en/all
Kyiv Independent | https://kyivindependent.com/news-archive/rss/
Novaya Gazeta Europe | https://novayagazeta.eu/feed/rss`],
  ['Brazil', 'BR', 'BRA', 'brazil', 'world/latin_america', 'latin-america-and-caribbean', `The Rio Times | https://www.riotimesonline.com/feed/
Brazil Reports | https://brazilian.report/feed/
Agencia Brasil English | https://agenciabrasil.ebc.com.br/en/rss/ultimasnoticias/feed.xml
MercoPress | https://en.mercopress.com/rss`],
  ['Canada', 'CA', 'CAN', 'canada', 'us_and_canada', 'americas', `CBC News | https://www.cbc.ca/webfeed/rss/rss-canada
The Globe and Mail | https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/canada/
CTV News | https://www.ctvnews.ca/rss/ctvnews-ca-top-stories-public-rss-1.822009
National Post | https://nationalpost.com/feed
Toronto Star | https://www.thestar.com/search/?f=rss&t=article&c=news*&l=50&s=start_time&sd=desc
Global News | https://globalnews.ca/feed/`],
  ['Australia', 'AU', 'AUS', 'australia-news', 'australia', 'asia-pacific', `ABC News Australia | https://www.abc.net.au/news/feed/51120/rss.xml
The Guardian Australia | https://www.theguardian.com/australia-news/rss
Sydney Morning Herald | https://www.smh.com.au/rss/feed.xml
news.com.au | https://www.news.com.au/content-feeds/latest-news-national/
SBS News | https://www.sbs.com.au/news/feed
The Conversation Australia | https://theconversation.com/au/articles.atom`],
  ['Italy', 'IT', 'ITA', 'italy', 'europe', 'europe', `ANSA English | https://www.ansa.it/english/news/english_nr_rss.xml
The Local Italy | https://www.thelocal.it/feed
Wanted in Rome | https://www.wantedinrome.com/rss`],
  ['Spain', 'ES', 'ESP', 'spain', 'europe', 'europe', `The Local Spain | https://www.thelocal.es/feed
El Pais English | https://feeds.elpais.com/mrss-s/pages/ep/site/english.elpais.com/portada
Catalan News | https://www.catalannews.com/rss`],
  ['South Korea', 'KR', 'KOR', 'south-korea', 'asia', 'asia-pacific', `The Korea Herald | http://www.koreaherald.com/common/rss_xml.php?ct=102
The Korea Times | https://www.koreatimes.co.kr/www/rss/rss.xml
Yonhap News | https://en.yna.co.kr/RSS/news.xml
Korea JoongAng Daily | https://koreajoongangdaily.joins.com/RSS/allArticle
The Korea Economic Daily | https://www.kedglobal.com/rss`],
  ['Indonesia', 'ID', 'IDN', 'indonesia', 'asia', 'asia-pacific', `The Jakarta Post | https://www.thejakartapost.com/rss
Jakarta Globe | https://jakartaglobe.id/feed
Antara English | https://en.antaranews.com/rss/news.xml
Tempo English | https://en.tempo.co/rss`],
  ['Mexico', 'MX', 'MEX', 'mexico', 'world/latin_america', 'latin-america-and-caribbean', `Mexico News Daily | https://mexiconewsdaily.com/feed/
The Guardian: Mexico | https://www.theguardian.com/world/mexico/rss
MercoPress | https://en.mercopress.com/rss`],
  ['Turkey', 'TR', 'TUR', 'turkey', 'europe', 'europe', `Daily Sabah | https://www.dailysabah.com/rssFeed/turkey
Hurriyet Daily News | https://www.hurriyetdailynews.com/rss
Anadolu Agency | https://www.aa.com.tr/en/rss/default?cat=turkey
Turkish Minute | https://www.turkishminute.com/feed/
Duvar English | https://www.duvarenglish.com/rss`],
  ['Saudi Arabia', 'SA', 'SAU', 'saudi-arabia', 'middle_east', 'middle-east', `Arab News | https://www.arabnews.com/rss.xml
Saudi Gazette | https://saudigazette.com.sa/rssFeed/2
Al Arabiya English | https://english.alarabiya.net/tools/rss
Asharq Al-Awsat | https://english.aawsat.com/feed`],
  ['United Arab Emirates', 'AE', 'ARE', 'uae', 'middle_east', 'middle-east', `Gulf News | https://gulfnews.com/rss?path=/uae
The National | https://www.thenationalnews.com/rss
Khaleej Times | https://www.khaleejtimes.com/rss
Arabian Business | https://www.arabianbusiness.com/rss
Emirates 24/7 | https://www.emirates247.com/rss`],
  ['Singapore', 'SG', 'SGP', 'singapore', 'asia', 'asia-pacific', `The Straits Times | https://www.straitstimes.com/news/singapore/rss.xml
CNA Singapore | https://www.channelnewsasia.com/rssfeeds/8395986
Today Online | https://www.todayonline.com/feed
The Business Times | https://www.businesstimes.com.sg/rss/singapore
Mothership | https://mothership.sg/feed/`],
  ['Israel', 'IL', 'ISR', 'israel', 'middle_east', 'middle-east', `The Times of Israel | https://www.timesofisrael.com/feed/
The Jerusalem Post | https://www.jpost.com/rss/rssfeedsfrontpage.aspx
Haaretz | https://www.haaretz.com/srv/haaretz-latest-headlines
Ynet News | https://www.ynetnews.com/Integration/StoryRss3082.xml
i24 News | https://www.i24news.tv/en/rss`],
  ['Pakistan', 'PK', 'PAK', 'pakistan', 'asia/pakistan', 'asia-pacific', `Dawn | https://www.dawn.com/feeds/home
The Express Tribune | https://tribune.com.pk/feed/home
Geo News | https://www.geo.tv/rss/1/1
The News International | https://www.thenews.com.pk/rss/1/1
Business Recorder | https://www.brecorder.com/feeds/latest-news
ARY News | https://arynews.tv/feed/`],
  ['Bangladesh', 'BD', 'BGD', 'bangladesh', 'asia', 'asia-pacific', `The Daily Star | https://www.thedailystar.net/frontpage/rss.xml
Dhaka Tribune | https://www.dhakatribune.com/feed
Prothom Alo English | https://en.prothomalo.com/feed
bdnews24 | https://bdnews24.com/rss
The Business Standard | https://www.tbsnews.net/rss.xml`],
  ['Nigeria', 'NG', 'NGA', 'nigeria', 'world/africa/nigeria', 'africa', `Punch | https://punchng.com/feed/
Vanguard | https://www.vanguardngr.com/feed/
Premium Times | https://www.premiumtimesng.com/feed
The Guardian Nigeria | https://guardian.ng/feed/
Channels TV | https://www.channelstv.com/feed/
TheCable | https://www.thecable.ng/feed
BusinessDay | https://businessday.ng/feed/`],
  ['South Africa', 'ZA', 'ZAF', 'south-africa', 'world/africa', 'africa', `News24 | https://feeds.news24.com/articles/news24/TopStories/rss
Daily Maverick | https://www.dailymaverick.co.za/dmrss/
Mail and Guardian | https://mg.co.za/feed/
BusinessLIVE | https://www.businesslive.co.za/rss/
TimesLIVE | https://www.timeslive.co.za/rss/
IOL | https://www.iol.co.za/rss/iol/news`],
  ['Egypt', 'EG', 'EGY', 'egypt', 'middle_east', 'middle-east', `Ahram Online | https://english.ahram.org.eg/UI/Front/Inner.aspx?NewsContentID=rss
Egypt Independent | https://www.egyptindependent.com/feed/
Daily News Egypt | https://dailynewsegypt.com/feed/
Mada Masr | https://www.madamasr.com/en/feed/
Egypt Today | https://www.egypttoday.com/RSS`],
  ['Ukraine', 'UA', 'UKR', 'ukraine', 'europe', 'europe', `The Kyiv Independent | https://kyivindependent.com/news-archive/rss/
Ukrinform | https://www.ukrinform.net/rss/block-lastnews
Ukrainska Pravda English | https://www.pravda.com.ua/eng/rss/
Kyiv Post | https://www.kyivpost.com/feed
Euromaidan Press | https://euromaidanpress.com/feed/`],
  ['Netherlands', 'NL', 'NLD', 'netherlands', 'europe', 'europe', `DutchNews.nl | https://www.dutchnews.nl/feed/
NL Times | https://nltimes.nl/rss.xml
NOS English | https://feeds.nos.nl/nosnieuwsalgemeen
Radio Netherlands Worldwide | https://www.rnw.org/rss`]
]

/** Indicators of the World Bank by sector: [indicator, what it shows]. */
const WBI = {
  economy: [['NY.GDP.MKTP.CD', 'GDP'], ['NY.GDP.MKTP.KD.ZG', 'GDP growth'], ['NY.GDP.PCAP.CD', 'GDP per person'], ['FP.CPI.TOTL.ZG', 'inflation'], ['SL.UEM.TOTL.ZS', 'unemployment'], ['NY.GNP.PCAP.CD', 'income per person'], ['SI.POV.GINI', 'inequality (Gini index)'], ['GC.DOD.TOTL.GD.ZS', 'government debt'], ['BX.KLT.DINV.CD.WD', 'foreign investment coming in']],
  tech: [['IT.NET.USER.ZS', 'people using the internet'], ['IT.CEL.SETS.P2', 'mobile phones per 100 people'], ['GB.XPD.RSDV.GD.ZS', 'research and development spending'], ['TX.VAL.TECH.MF.ZS', 'high-technology exports'], ['SP.POP.SCIE.RD.P6', 'researchers per million people'], ['IT.NET.BBND.P2', 'broadband subscriptions per 100 people']],
  crime: [['VC.IHR.PSRC.P5', 'murders per 100,000 people'], ['VC.BTL.DEAT', 'deaths in battles'], ['VC.IDP.NWCV', 'people displaced by conflict'], ['SP.POP.TOTL', 'population']],
  issues: [['SH.H2O.BASW.ZS', 'people with basic drinking water'], ['EG.ELC.ACCS.ZS', 'people with electricity'], ['SN.ITK.DEFC.ZS', 'people who are undernourished'], ['SL.UEM.1524.ZS', 'youth unemployment'], ['FP.CPI.TOTL.ZG', 'inflation'], ['SI.POV.DDAY', 'people in extreme poverty'], ['SH.STA.SMSS.ZS', 'people with safe sanitation']],
  business: [['CM.MKT.LCAP.CD', 'value of listed companies'], ['CM.MKT.LCAP.GD.ZS', 'listed companies as a share of GDP'], ['CM.MKT.LDOM.NO', 'number of listed companies'], ['FS.AST.PRVT.GD.ZS', 'bank credit to business'], ['IC.TAX.TOTL.CP.ZS', 'total tax rate of companies'], ['NV.IND.TOTL.ZS', 'industry share of the economy']],
  trade: [['NE.EXP.GNFS.ZS', 'exports as a share of GDP'], ['NE.IMP.GNFS.ZS', 'imports as a share of GDP'], ['TX.VAL.MRCH.CD.WT', 'goods exported'], ['TM.VAL.MRCH.CD.WT', 'goods imported'], ['BN.CAB.XOKA.GD.ZS', 'current account balance'], ['TX.VAL.FUEL.ZS.UN', 'fuel share of exports'], ['TX.VAL.MANF.ZS.UN', 'manufactured goods share of exports'], ['TX.VAL.AGRI.ZS.UN', 'farm goods share of exports'], ['TM.VAL.FOOD.ZS.UN', 'food share of imports']],
  health: [['SP.DYN.LE00.IN', 'life expectancy'], ['SH.XPD.CHEX.GD.ZS', 'health spending'], ['SH.MED.PHYS.ZS', 'doctors per 1,000 people'], ['SP.DYN.IMRT.IN', 'baby deaths per 1,000 births'], ['SH.MED.BEDS.ZS', 'hospital beds per 1,000 people'], ['SH.DYN.MORT', 'child deaths per 1,000 births']],
  energy: [['EN.ATM.CO2E.PC', 'carbon dioxide per person'], ['EG.FEC.RNEW.ZS', 'renewable share of energy'], ['EG.ELC.ACCS.ZS', 'people with electricity'], ['AG.LND.FRST.ZS', 'forest area'], ['EN.ATM.PM25.MC.M3', 'air pollution (PM2.5)'], ['EG.USE.PCAP.KG.OE', 'energy use per person']],
  education: [['SE.ADT.LITR.ZS', 'adults who can read'], ['SE.XPD.TOTL.GD.ZS', 'education spending'], ['SE.SEC.ENRR', 'secondary school enrolment'], ['SL.TLF.CACT.ZS', 'people working or looking for work'], ['SE.TER.ENRR', 'university enrolment'], ['SL.UEM.TOTL.ZS', 'unemployment']],
  people: [['SP.POP.TOTL', 'population'], ['SP.POP.GROW', 'population growth'], ['SP.URB.TOTL.IN.ZS', 'people in cities'], ['SP.DYN.TFRT.IN', 'children per woman'], ['SM.POP.NETM', 'net migration'], ['SP.POP.65UP.TO.ZS', 'people over 65']],
  defence: [['MS.MIL.XPND.GD.ZS', 'military spending as a share of GDP'], ['MS.MIL.XPND.CD', 'military spending'], ['MS.MIL.TOTL.P1', 'armed forces personnel'], ['MS.MIL.XPRT.KD', 'arms exports'], ['MS.MIL.MPRT.KD', 'arms imports']]
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const NEWS_Q = {
  top: ['{C}', '{C} news today', '{C} government', '{C} breaking news', '{C} latest', '{C} election'],
  politics: ['{C} election', '{C} parliament', '{C} president', '{C} prime minister', '{C} minister announces', '{C} protest', '{C} opposition party', '{C} corruption'],
  economy: ['{C} economy', '{C} inflation', '{C} GDP growth', '{C} unemployment', '{C} budget', '{C} central bank', '{C} billionaires', '{C} poverty', '{C} wages', '{C} taxes'],
  tech: ['{C} technology', '{C} artificial intelligence', '{C} tech startups', '{C} semiconductor', '{C} digital economy', '{C} cyber security', '{C} space programme', '{C} tech companies'],
  crime: ['{C} crime', '{C} murder', '{C} police arrest', '{C} cybercrime', '{C} robbery theft', '{C} fraud scam', '{C} drug trafficking', '{C} terror attack', '{C} court verdict'],
  issues: ['{C} shortage', '{C} fuel shortage', '{C} food shortage', '{C} water crisis', '{C} power cuts', '{C} price rise', '{C} supply chain', '{C} strike', '{C} medicine shortage', '{C} housing crisis'],
  business: ['{C} companies', '{C} top company earnings', '{C} IPO', '{C} merger acquisition', '{C} business tycoon', '{C} stock market', '{C} banks', '{C} layoffs', '{C} startup funding'],
  trade: ['{C} exports', '{C} imports', '{C} trade deal', '{C} tariffs', '{C} trade deficit', '{C} export ban', '{C} shipping port', '{C} trade agreement', '{C} sanctions'],
  health: ['{C} health', '{C} hospital', '{C} disease outbreak', '{C} vaccine', '{C} medicine drugs', '{C} healthcare system', '{C} health minister'],
  energy: ['{C} energy', '{C} electricity', '{C} oil and gas', '{C} renewable energy', '{C} climate', '{C} air pollution', '{C} coal', '{C} floods', '{C} heatwave'],
  education: ['{C} education', '{C} university', '{C} jobs', '{C} exam results', '{C} students', '{C} layoffs hiring', '{C} skills training'],
  people: ['{C} population', '{C} migration', '{C} women', '{C} youth', '{C} religion', '{C} society', '{C} cost of living'],
  culture: ['{C} sports', '{C} cricket football', '{C} cinema', '{C} music', '{C} gaming esports', '{C} festival', '{C} tourism', '{C} food'],
  defence: ['{C} foreign policy', '{C} military', '{C} defence deal', '{C} border', '{C} diplomacy', '{C} alliance', '{C} war', '{C} security forces']
}
const PROFILES = [
  ['top', 'Top stories', 'The front pages and the biggest news of the country right now.', null],
  ['politics', 'Politics and government', 'Elections, parties, ministers, laws and protests.', null],
  ['economy', 'Economy and wealth', 'Growth, prices, jobs, income and inequality.', 'economy'],
  ['tech', 'Technology and AI', 'Technology, AI, startups and digital life.', 'tech'],
  ['crime', 'Crime and safety', 'Crime, police, courts and safety, with the murder rate.', 'crime'],
  ['issues', 'Issues and shortages', 'What is short or going wrong: fuel, food, water, power, prices.', 'issues'],
  ['business', 'Business and top companies', 'The country\'s best companies, deals, banks and stock market.', 'business'],
  ['trade', 'Trade: imports and exports', 'What the country sells and buys, trade deals and tariffs.', 'trade'],
  ['health', 'Health', 'Hospitals, diseases, medicines and the health system.', 'health'],
  ['energy', 'Energy and environment', 'Power, oil and gas, renewables, climate and pollution.', 'energy'],
  ['education', 'Education and jobs', 'Schools, universities, exams, skills and the job market.', 'education'],
  ['people', 'People and society', 'Population, cities, migration, women, youth and cost of living.', 'people'],
  ['culture', 'Culture, sports and gaming', 'Sports, cinema, music, gaming, festivals, tourism and food.', null],
  ['defence', 'Defence and foreign affairs', 'Foreign policy, the military, borders and alliances.', 'defence']
]
const BUSINESS_NEWS = /Economic Times|Mint|Business Standard|CNBC|Business|Financial|Economy|Caixin|Nikkei|Handelsblatt|BusinessLIVE|Business Recorder|Business Times|BusinessDay|Arabian Business|Korea Economic/

function country([name, cc, iso3, guard, bbc, un, outlets]) {
  const own = F(outlets)
  const regional = F(`${name}: The Guardian | ${GUARD(guard)}\n${name}: BBC News | ${BBC(bbc.replace(/^world\//, ''))}\n${name} region: UN News | ${UN(un)}`)
  const general = [...own, ...regional]
  const stats = (title) => LK(`
${name}: World Bank country data | https://data.worldbank.org/country/${cc.toLowerCase()} | no public feed
${name}: Trading Economics | https://tradingeconomics.com/${slug(name)}/indicators | login
${name}: CIA World Factbook | https://www.cia.gov/the-world-factbook/countries/${slug(name)}/ | read by hand
${name}: Our World in Data | https://ourworldindata.org/country/${slug(name)} | no public feed
${name}: IMF country page | https://www.imf.org/en/Countries/${iso3} | no public feed
${name}: UN Data | https://data.un.org/en/iso/${cc.toLowerCase()}.html | no public feed
${name}: OEC trade profile | https://oec.world/en/profile/country/${iso3.toLowerCase()} | drawn by scripts
${name}: Numbeo cost and crime | https://www.numbeo.com/crime/country_result.jsp?country=${encodeURIComponent(name)} | no public feed
${name}: Wikipedia | https://en.wikipedia.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))} | read by hand
`).map((l) => ({ ...l, name: `${l.name} (${title})` }))
  const profiles = PROFILES.map(([key, title, role, wb]) => {
    const news = G(NEWS_Q[key].map((q) => q.replace('{C}', name)), (q) => `${q}: news`)
    const feeds = key === 'top' ? [...general, ...GLOBAL_NEWS] : key === 'business' || key === 'trade' || key === 'economy' ? [...own.filter((s) => BUSINESS_NEWS.test(s.name)), ...general.slice(0, 5), ...GLOBAL_NEWS.slice(0, 3)] : [...general.slice(0, 5), ...GLOBAL_NEWS.slice(0, 3)]
    const cards = [card('1. News', [...news, ...[...new Map(feeds.map((s) => [s.name, s])).values()]])]
    if (wb) cards.push(card('2. Numbers and official data', [...WBI[wb].map(([ind, what]) => A(`${name}: ${what}`, `https://data.worldbank.org/indicator/${ind}?locations=${cc}`, `worldbank:${cc}:${ind}`, `${name}: ${what}, World Bank (latest years)`, 1)), ...stats(title)]))
    return profile(title, role, cards, `${name} ${title.split(' and ')[0].toLowerCase()}`)
  })
  return workspace(`country-${slug(name)}`, name, `${name}: ${PROFILES.length} profiles (top stories, politics, economy, technology, crime, issues and shortages, business, trade, health, energy, education, people, culture, defence), all in English: news searches, the country's outlets and World Bank numbers.`, profiles)
}
export const COUNTRY_WORKSPACES = COUNTRIES.map(country)
