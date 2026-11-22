// Market: crypto (the top 52 coins, one card for each coin, in profiles by risk level), share markets by country (one card for each company, in profiles by risk),
// currencies, commodities and bonds, and market news. Read from public sources that allow it: CoinPaprika and Coinbase (prices), alternative.me (fear and greed), the European Central Bank
// rates (Frankfurter), World Bank indicators and GDELT news searches. Share prices are NOT read: every free quote source forbids automated reading (Yahoo, Google, Stooq, NSE, Nasdaq),
// so a share card has its news, its market's World Bank numbers and links to the quote pages. Edit this file, then: node scripts/add-board-sources.mjs --board=market
import { A, card, G, LK, profile, workspace } from './board-lib.mjs'
import { BUSINESS, CRYPTO_NEWS } from './feeds-catalog.mjs'

const by = (list, re) => list.filter((s) => re.test(s.name))
const FEAR = A('Crypto Fear and Greed index', 'https://alternative.me/crypto/fear-and-greed-index/', 'fear-greed', 'The 0 to 100 mood of the crypto market, last 7 days', 4)
const CRYPTO_FEEDS = by(CRYPTO_NEWS, /^(CoinDesk|Cointelegraph|Decrypt|The Block|Bitcoin Magazine|CryptoSlate)$/)

/** [paprika id, name, symbol, on Coinbase?, what it is] */
const COINS = {
  'Level 1 – Stable and low risk': ['Coins pegged to a currency or to gold: the price barely moves; the risk is the issuer and the reserves, not the price.', [
    ['usdt-tether', 'Tether', 'USDT', 1, 'US dollar stablecoin'], ['usdc-usd-coin', 'USD Coin', 'USDC', 1, 'US dollar stablecoin'], ['dai-dai', 'Dai', 'DAI', 1, 'decentralised dollar stablecoin'], ['tusd-trueusd', 'TrueUSD', 'TUSD', 0, 'US dollar stablecoin'],
    ['fdusd-first-digital-usd', 'First Digital USD', 'FDUSD', 0, 'US dollar stablecoin'], ['usde-ethena-usde', 'Ethena USDe', 'USDE', 0, 'synthetic dollar'], ['paxg-pax-gold', 'PAX Gold', 'PAXG', 1, 'token backed by gold'], ['xaut-tether-gold', 'Tether Gold', 'XAUT', 0, 'token backed by gold']]],
  'Level 2 – Blue chips': ['The two oldest and largest coins: the lowest risk of the volatile ones.', [['btc-bitcoin', 'Bitcoin', 'BTC', 1, 'digital gold, the first and largest coin'], ['eth-ethereum', 'Ethereum', 'ETH', 1, 'the main smart-contract network']]],
  'Level 3 – Large caps': ['Large, established networks, well traded.', [
    ['bnb-binance-coin', 'BNB', 'BNB', 1, 'the Binance ecosystem coin'], ['sol-solana', 'Solana', 'SOL', 1, 'fast smart-contract network'], ['xrp-xrp', 'XRP', 'XRP', 1, 'payments network'], ['ada-cardano', 'Cardano', 'ADA', 1, 'research-driven smart-contract network'],
    ['trx-tron', 'TRON', 'TRX', 1, 'network used for stablecoin transfers'], ['avax-avalanche', 'Avalanche', 'AVAX', 1, 'smart-contract network with subnets'], ['dot-polkadot', 'Polkadot', 'DOT', 1, 'network of connected chains'], ['link-chainlink', 'Chainlink', 'LINK', 1, 'oracle network that feeds data to contracts'],
    ['ltc-litecoin', 'Litecoin', 'LTC', 1, 'older payments coin'], ['bch-bitcoin-cash', 'Bitcoin Cash', 'BCH', 1, 'Bitcoin fork for payments'], ['xlm-stellar', 'Stellar', 'XLM', 1, 'cross-border payments network']]],
  'Level 4 – Mid caps and infrastructure': ['Smaller networks and infrastructure: more growth, more risk.', [
    ['atom-cosmos', 'Cosmos', 'ATOM', 1, 'internet of blockchains'], ['near-near-protocol', 'NEAR Protocol', 'NEAR', 1, 'sharded smart-contract network'], ['apt-aptos', 'Aptos', 'APT', 1, 'Move-language network'], ['sui-sui', 'Sui', 'SUI', 1, 'Move-language network'],
    ['icp-internet-computer', 'Internet Computer', 'ICP', 1, 'decentralised cloud'], ['etc-ethereum-classic', 'Ethereum Classic', 'ETC', 1, 'original Ethereum chain'], ['fil-filecoin', 'Filecoin', 'FIL', 1, 'decentralised storage'], ['hbar-hedera-hashgraph', 'Hedera', 'HBAR', 1, 'enterprise-governed network'],
    ['algo-algorand', 'Algorand', 'ALGO', 1, 'proof-of-stake network'], ['vet-vechain', 'VeChain', 'VET', 1, 'supply-chain network'], ['arb-arbitrum', 'Arbitrum', 'ARB', 1, 'Ethereum scaling network'], ['op-optimism', 'Optimism', 'OP', 1, 'Ethereum scaling network'],
    ['inj-injective-protocol', 'Injective', 'INJ', 1, 'finance-focused network'], ['kas-kaspa', 'Kaspa', 'KAS', 0, 'fast proof-of-work network'], ['xmr-monero', 'Monero', 'XMR', 0, 'privacy coin']]],
  'Level 5 – DeFi, AI and gaming': ['Applications on top of the networks: finance, AI and games.', [
    ['uni-uniswap', 'Uniswap', 'UNI', 1, 'the largest decentralised exchange'], ['mkr-maker', 'Maker', 'MKR', 1, 'the lender behind Dai'], ['ldo-lido-dao', 'Lido DAO', 'LDO', 1, 'liquid staking'], ['rndr-render-token', 'Render', 'RENDER', 1, 'decentralised GPU rendering for AI'],
    ['tao-bittensor', 'Bittensor', 'TAO', 1, 'decentralised AI network'], ['grt-the-graph', 'The Graph', 'GRT', 1, 'indexing of blockchain data'], ['imx-immutable-x', 'Immutable', 'IMX', 1, 'gaming network'], ['sand-the-sandbox', 'The Sandbox', 'SAND', 1, 'virtual world game'],
    ['mana-decentraland', 'Decentraland', 'MANA', 1, 'virtual world'], ['axs-axie-infinity', 'Axie Infinity', 'AXS', 1, 'play-to-earn game']]],
  'Level 6 – Meme and high risk': ['Coins driven by attention: the biggest swings, and the highest risk of losing everything.', [
    ['doge-dogecoin', 'Dogecoin', 'DOGE', 1, 'the original meme coin'], ['shib-shiba-inu', 'Shiba Inu', 'SHIB', 1, 'dog-themed meme coin'], ['pepe-pepe', 'Pepe', 'PEPE', 1, 'frog-themed meme coin'], ['bonk-bonk', 'Bonk', 'BONK', 1, 'Solana meme coin'],
    ['wif-dogwifhat', 'dogwifhat', 'WIF', 1, 'Solana meme coin'], ['floki-floki-inu', 'FLOKI', 'FLOKI', 1, 'meme coin with a game and a payments project']]]
}
const coinCard = ([id, name, sym, cb, what]) => card(`${name} (${sym})`, [
  A(`${name}: price and market data`, `https://coinpaprika.com/coin/${id}/`, `coin:${id}`, `${name}: price, change over 1 hour to 1 year, volume, market value, supply and all-time high (CoinPaprika)`, 24),
  ...(cb ? [A(`${name}: Coinbase spot price`, `https://www.coinbase.com/price/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, `spot:${sym}`, `${sym} in US dollars on Coinbase`, 24)] : []),
  A(`${name}: about`, `https://coinpaprika.com/coin/${id}/`, `coin-info:${id}`, `${name}: what it is (${what}), when it began, team, whitepaper and links (CoinPaprika)`, 1),
  ...G([`${name} crypto`, `${name} ${sym} price`, `${name} ${sym} news`], (q) => `${q}: news`), FEAR, ...CRYPTO_FEEDS,
  ...LK(`
${name} on CoinPaprika | https://coinpaprika.com/coin/${id}/ | the page of the data that is read
${name} on CoinMarketCap | https://coinmarketcap.com/currencies/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/ | forbids automated reading
${name} on CoinGecko | https://www.coingecko.com/en/search?query=${encodeURIComponent(name)} | forbids automated reading
${name} on TradingView | https://www.tradingview.com/symbols/${sym}USD/ | no public feed
${name} on Binance | https://www.binance.com/en/trade/${sym}_USDT | forbids automated reading
${name} on Coinbase | https://www.coinbase.com/price/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')} | no public feed
${name} on Wikipedia | https://en.wikipedia.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))} | read by hand
`)
])
const crypto = Object.entries(COINS).map(([level, [role, coins]]) => profile(level, role, coins.map(coinCard)))

// --- share markets: [company, search name, symbol, risk 1 large | 2 mid | 3 high] ---
const SHARES = {
  india: ['India (NSE and BSE)', 'IN', 'IND', [
    ['Reliance Industries', 'RELIANCE', 1], ['Tata Consultancy Services', 'TCS', 1], ['HDFC Bank', 'HDFCBANK', 1], ['Infosys', 'INFY', 1], ['ICICI Bank', 'ICICIBANK', 1], ['Bharti Airtel', 'BHARTIARTL', 1], ['ITC', 'ITC', 1], ['Larsen and Toubro', 'LT', 1], ['State Bank of India', 'SBIN', 1], ['Hindustan Unilever', 'HINDUNILVR', 1],
    ['Tata Motors', 'TATAMOTORS', 2], ['Adani Ports', 'ADANIPORTS', 2], ['Eternal (Zomato)', 'ETERNAL', 2], ['Trent', 'TRENT', 2], ['Hindustan Aeronautics', 'HAL', 2], ['Bharat Electronics', 'BEL', 2], ['Pidilite Industries', 'PIDILITIND', 2], ['Polycab India', 'POLYCAB', 2], ['Dixon Technologies', 'DIXON', 2], ['Persistent Systems', 'PERSISTENT', 2],
    ['Paytm (One 97 Communications)', 'PAYTM', 3], ['Yes Bank', 'YESBANK', 3], ['Suzlon Energy', 'SUZLON', 3], ['Indian Railway Finance Corporation', 'IRFC', 3], ['Vodafone Idea', 'IDEA', 3], ['Tata Power', 'TATAPOWER', 3], ['Adani Power', 'ADANIPOWER', 3], ['Nykaa', 'NYKAA', 3]]],
  usa: ['United States (NYSE and Nasdaq)', 'US', 'USA', [
    ['Apple', 'AAPL', 1], ['Microsoft', 'MSFT', 1], ['NVIDIA', 'NVDA', 1], ['Alphabet (Google)', 'GOOGL', 1], ['Amazon', 'AMZN', 1], ['Meta Platforms', 'META', 1], ['Berkshire Hathaway', 'BRK-B', 1], ['JPMorgan Chase', 'JPM', 1], ['Visa', 'V', 1], ['Johnson and Johnson', 'JNJ', 1],
    ['Tesla', 'TSLA', 2], ['Palantir', 'PLTR', 2], ['Advanced Micro Devices', 'AMD', 2], ['Snowflake', 'SNOW', 2], ['CrowdStrike', 'CRWD', 2], ['Uber', 'UBER', 2], ['Shopify', 'SHOP', 2], ['Netflix', 'NFLX', 2], ['Broadcom', 'AVGO', 2], ['Salesforce', 'CRM', 2],
    ['GameStop', 'GME', 3], ['AMC Entertainment', 'AMC', 3], ['Rivian', 'RIVN', 3], ['Lucid', 'LCID', 3], ['Coinbase', 'COIN', 3], ['MicroStrategy (Strategy)', 'MSTR', 3], ['SoFi', 'SOFI', 3], ['Super Micro Computer', 'SMCI', 3]]],
  china: ['China and Hong Kong', 'CN', 'CHN', [
    ['Alibaba', 'BABA', 1], ['Tencent', '0700', 1], ['Kweichow Moutai', '600519', 1], ['ICBC', '1398', 1], ['China Mobile', '0941', 1], ['PetroChina', '0857', 1],
    ['BYD', '1211', 2], ['Xiaomi', '1810', 2], ['Meituan', '3690', 2], ['PDD Holdings', 'PDD', 2], ['JD.com', 'JD', 2], ['Baidu', 'BIDU', 2], ['NetEase', 'NTES', 2], ['CATL', '300750', 2],
    ['NIO', 'NIO', 3], ['XPeng', 'XPEV', 3], ['Li Auto', 'LI', 3], ['Bilibili', 'BILI', 3], ['Kuaishou', '1024', 3], ['Zhihu', 'ZH', 3]]],
  uk: ['United Kingdom (London)', 'GB', 'GBR', [['Shell', 'SHEL', 1], ['AstraZeneca', 'AZN', 1], ['HSBC', 'HSBA', 1], ['Unilever', 'ULVR', 1], ['BP', 'BP', 1], ['Diageo', 'DGE', 1], ['GSK', 'GSK', 1], ['Rio Tinto', 'RIO', 1], ['Barclays', 'BARC', 2], ['Rolls-Royce', 'RR', 2], ['BAE Systems', 'BA', 2], ['Tesco', 'TSCO', 2], ['Lloyds Banking Group', 'LLOY', 2], ['ARM Holdings', 'ARM', 2], ['Ocado', 'OCDO', 3], ['Wise', 'WISE', 3], ['Deliveroo', 'ROO', 3], ['Darktrace', 'DARK', 3], ['Burberry', 'BRBY', 3], ['Vodafone', 'VOD', 3]]],
  japan: ['Japan (Tokyo)', 'JP', 'JPN', [['Toyota', '7203', 1], ['Sony Group', '6758', 1], ['SoftBank Group', '9984', 1], ['Mitsubishi UFJ', '8306', 1], ['Keyence', '6861', 1], ['Nintendo', '7974', 1], ['Honda', '7267', 2], ['Tokyo Electron', '8035', 2], ['Fast Retailing (Uniqlo)', '9983', 2], ['Hitachi', '6501', 2], ['Recruit Holdings', '6098', 2], ['Shin-Etsu Chemical', '4063', 2], ['Rakuten', '4755', 3], ['Nissan', '7201', 3], ['Mercari', '4385', 3], ['Sanrio', '8136', 3], ['Square Enix', '9684', 3], ['Z Holdings (LY Corp)', '4689', 3], ['Japan Airlines', '9201', 3], ['Toshiba', '6502', 3]]],
  germany: ['Germany (Frankfurt)', 'DE', 'DEU', [['SAP', 'SAP', 1], ['Siemens', 'SIE', 1], ['Allianz', 'ALV', 1], ['Deutsche Telekom', 'DTE', 1], ['Mercedes-Benz', 'MBG', 1], ['BMW', 'BMW', 1], ['Volkswagen', 'VOW3', 2], ['Adidas', 'ADS', 2], ['BASF', 'BAS', 2], ['Infineon', 'IFX', 2], ['Deutsche Bank', 'DBK', 2], ['Bayer', 'BAYN', 2], ['Zalando', 'ZAL', 3], ['Delivery Hero', 'DHER', 3], ['HelloFresh', 'HFG', 3], ['Lufthansa', 'LHA', 3], ['Porsche', 'P911', 3], ['Siemens Energy', 'ENR', 3], ['Commerzbank', 'CBK', 3], ['Rheinmetall', 'RHM', 3]]],
  korea: ['South Korea (Seoul)', 'KR', 'KOR', [['Samsung Electronics', '005930', 1], ['SK Hynix', '000660', 1], ['Hyundai Motor', '005380', 1], ['LG Energy Solution', '373220', 1], ['Naver', '035420', 1], ['Kakao', '035720', 2], ['POSCO', '005490', 2], ['Kia', '000270', 2], ['Samsung Biologics', '207940', 2], ['KB Financial', '105560', 2], ['Celltrion', '068270', 2], ['Hanwha Aerospace', '012450', 2], ['HYBE', '352820', 3], ['Krafton', '259960', 3], ['Netmarble', '251270', 3], ['NCSoft', '036570', 3], ['Ecopro', '086520', 3], ['SM Entertainment', '041510', 3], ['Coupang', 'CPNG', 3], ['Korean Air', '003490', 3]]],
  saudi: ['Saudi Arabia and the Gulf', 'SA', 'SAU', [['Saudi Aramco', '2222', 1], ['Al Rajhi Bank', '1120', 1], ['SABIC', '2010', 1], ['Saudi National Bank', '1180', 1], ['stc (Saudi Telecom)', '7010', 1], ['Maaden', '1211', 2], ['ACWA Power', '2082', 2], ['Emirates NBD', 'EMIRATESNBD', 2], ['First Abu Dhabi Bank', 'FAB', 2], ['Emaar Properties', 'EMAAR', 2], ['ADNOC Drilling', 'ADNOCDRILL', 3], ['Careem', 'CAREEM', 3], ['Talabat', 'TALABAT', 3], ['Dubai Electricity and Water', 'DEWA', 3], ['Saudi Airlines Catering', '6004', 3], ['Dr Sulaiman Al Habib', '4013', 3], ['Jarir Bookstore', '4190', 3], ['Almarai', '2280', 3], ['Etihad Etisalat (Mobily)', '7020', 3], ['Aldrees Petroleum', '4200', 3]]]
}
const WB = (cc, c) => [['CM.MKT.LCAP.GD.ZS', 'listed companies value as a share of GDP'], ['CM.MKT.LCAP.CD', 'market value of listed companies'], ['CM.MKT.INDX.ZG', 'yearly change of the S&P Global stock index'], ['CM.MKT.TRAD.GD.ZS', 'value of shares traded as a share of GDP'], ['FR.INR.RINR', 'real interest rate']].map(([ind, label]) => A(`${c}: ${label}`, `https://data.worldbank.org/indicator/${ind}?locations=${cc}`, `worldbank:${cc}:${ind}`, `${c}, World Bank: ${label}`, 1))
const MARKET_FEEDS = { IN: /Economic Times: Markets|Mint: Markets|Moneycontrol: Markets|Business Standard: Markets|Economic Times: Top|Mint: Companies|Financial Express/, US: /CNBC|MarketWatch|WSJ|Yahoo Finance|Benzinga|Barron|Motley|Seeking|Bloomberg Markets/, default: /CNBC Business|MarketWatch Top|Bloomberg Markets|WSJ Markets|Financial Times|The Economist/ }
const shareCard = (cc, market, [co, sym]) => card(`${co} (${sym})`, [
  ...G([`${co} shares`, `${co} stock price`, `${co} results earnings`, `${co} ${market.split(' (')[0]}`], (q) => `${q}: news`), ...by(BUSINESS, MARKET_FEEDS[cc] ?? MARKET_FEEDS.default).slice(0, 6), ...WB(cc, market.split(' (')[0]),
  ...LK(`
${co} on Google Finance | https://www.google.com/finance/?q=${encodeURIComponent(sym)} | forbids automated reading
${co} on Yahoo Finance | https://finance.yahoo.com/quote/${encodeURIComponent(sym)} | forbids automated reading
${co} on TradingView | https://www.tradingview.com/symbols/${encodeURIComponent(sym)}/ | no public feed
${co} on Investing.com | https://www.investing.com/search/?q=${encodeURIComponent(co)} | forbids automated reading
${co} on Wikipedia | https://en.wikipedia.org/wiki/${encodeURIComponent(co.replace(/ \(.*/, '').replace(/ /g, '_'))} | read by hand
${co} on Reuters | https://www.reuters.com/site-search/?query=${encodeURIComponent(co)} | forbids automated reading
`)
])
const RISK = ['Large caps (lower risk)', 'Mid caps and growth', 'Small caps and high risk']
const RISK_ABOUT = ['The largest, most traded companies of the market: the lowest risk of shares.', 'Medium-sized and fast-growing companies: more growth, more swings.', 'Small, young or troubled companies: the biggest swings and the highest risk.']
const shareProfiles = (key) => { const [market, cc, , list] = SHARES[key]; return [1, 2, 3].map((r) => profile(`Level ${r} – ${RISK[r - 1]}`, RISK_ABOUT[r - 1], list.filter((s) => s[2] === r).map((s) => shareCard(cc, market, s)))) }
const shareWs = Object.entries(SHARES).map(([key, [market, cc]]) => workspace(`market-shares-${key}`, `Share Market: ${market}`, `Shares of ${market}: one card for each company, in profiles by risk. Prices are not read (every free quote source forbids it); each card has the company's news, the market's World Bank numbers and links to the quote pages.`, shareProfiles(key)))

// --- currencies, commodities, bonds, market news ---
const FXROWS = (base, list) => list.map((c) => A(`${base} to ${c}: rate`, 'https://www.frankfurter.app/', `fx:${base}:${c}`, `1 ${base} in ${c}, European Central Bank reference rate (daily)`, 4))
const CUR = ['EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'INR', 'SGD', 'HKD', 'KRW', 'BRL', 'MXN', 'ZAR', 'TRY', 'SEK', 'NOK', 'PLN', 'THB', 'IDR', 'MYR', 'PHP']
const fxProfile = (base) => profile(`${base} against the world`, `How much of each currency one ${base} buys, with news.`, [card(`${base} rates and news`, [...FXROWS(base, CUR.filter((c) => c !== base)), ...G([`${base} exchange rate`, 'currency markets', 'dollar index', 'central bank interest rate'], (q) => `${q}: news`), ...by(BUSINESS, /Bloomberg Markets|CNBC Finance|Economic Times: Markets|Mint: Markets/)])])
const COMMOD = profile('Gold, oil and commodities', 'Gold, silver, oil, gas, metals and farm goods: news searches and links.', [card('Commodity news', [...G(['gold price', 'silver price', 'crude oil price', 'natural gas price', 'copper price', 'wheat price', 'coffee price', 'lithium price', 'OPEC', 'commodity market', 'rice export', 'palm oil'], (q) => `${q}: news`), ...by(BUSINESS, /CNBC|Bloomberg Markets|Financial Times|Economist/).slice(0, 6), ...LK(`
Kitco (gold and silver) | https://www.kitco.com/ | no public feed
TradingEconomics Commodities | https://tradingeconomics.com/commodities | login
OilPrice.com | https://oilprice.com/ | no public feed
MCX India | https://www.mcxindia.com/ | forbids automated reading
CME Group | https://www.cmegroup.com/markets.html | forbids automated reading
London Metal Exchange | https://www.lme.com/ | forbids automated reading
World Gold Council | https://www.gold.org/goldhub | no public feed
Investing.com Commodities | https://www.investing.com/commodities/ | forbids automated reading
`)])])
const BONDS = profile('Bonds and interest rates', 'Interest rates and government bonds, the safest side of the market: World Bank numbers and news.', [card('Rates and bonds', [...['US', 'IN', 'GB', 'DE', 'JP', 'CN', 'BR', 'ZA'].flatMap((cc) => [A(`${cc}: real interest rate`, `https://data.worldbank.org/indicator/FR.INR.RINR?locations=${cc}`, `worldbank:${cc}:FR.INR.RINR`, `${cc}: real interest rate, World Bank`, 1), A(`${cc}: inflation (consumer prices)`, `https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=${cc}`, `worldbank:${cc}:FP.CPI.TOTL.ZG`, `${cc}: inflation, World Bank`, 1)]), ...G(['bond yields', 'Treasury yields', 'RBI repo rate', 'Federal Reserve rate decision', 'ECB interest rate', 'government bond auction'], (q) => `${q}: news`)])])
const news = profile('Market news', 'Business and market news from the world and from India.', [card('1. Markets and companies', by(BUSINESS, /CNBC|MarketWatch|WSJ|Bloomberg|Financial Times|Economist|Yahoo|Benzinga|Barron|Motley|Seeking|Investopedia|Kiplinger/)), card('2. India markets', by(BUSINESS, /Economic Times|Mint|Business Standard|Moneycontrol|Financial Express|BusinessLine/)), card('3. Market searches', G(['stock market today', 'Sensex Nifty', 'Wall Street', 'Dow Jones', 'Nasdaq', 'FTSE 100', 'Nikkei', 'Hang Seng', 'IPO', 'earnings season', 'stock market crash', 'rate cut'], (q) => `${q}: news`))])

export const MARKET_WORKSPACES = [
  workspace('market-crypto', 'Crypto Market', 'The top 52 coins, one card for each coin, in profiles by risk level (stable and low risk to meme and high risk): price, change, volume, supply, all-time high, what the coin is, news and links.', crypto),
  ...shareWs,
  workspace('market-currencies', 'Currencies', 'Exchange rates of the main currencies (European Central Bank) with news.', [fxProfile('USD'), fxProfile('EUR'), fxProfile('GBP')]),
  workspace('market-commodities-and-bonds', 'Commodities and Bonds', 'Gold, oil and farm goods; interest rates and government bonds.', [COMMOD, BONDS]),
  workspace('market-news', 'Market News', 'Market and company news from the world and India.', [news])
]
