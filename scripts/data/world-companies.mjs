// World companies: industries (each one is a workspace), each with well-known companies (each one is a profile): name | what it does | country | stage.
// Stage is a rough size tier used only to order the profiles from the most grown to the youngest: Public, Late-stage (private, large), Growth, Early.
// Only public, widely documented facts. Edit this file, then run: node scripts/gen-all-scrapping.mjs (folders) and node scripts/enrich-companies.mjs (research).
const C = (rows) => rows.trim().split('\n').map((r) => { const [name, about, country, stage] = r.split('|').map((x) => x.trim()); return { name, about, country, stage } })

export const COMPANY_DOMAINS = [
  { key: 'ai-and-machine-learning', title: 'AI and Machine Learning', about: 'Companies that build AI models, chips-for-AI software and AI products.', companies: C(`
OpenAI | Builds ChatGPT and the GPT models | USA | Late-stage
Anthropic | Builds the Claude AI models | USA | Late-stage
Google DeepMind | Google's AI research lab | UK | Public
xAI | Builds the Grok AI models | USA | Late-stage
Mistral AI | European open and commercial AI models | France | Growth
Databricks | Data and AI platform | USA | Late-stage
Scale AI | Data labelling and AI infrastructure | USA | Late-stage
Perplexity AI | AI answer engine | USA | Growth
Cohere | Enterprise language models | Canada | Growth
Hugging Face | Hub for open AI models | USA | Growth
Stability AI | Open image generation models | UK | Growth
Runway | AI video generation tools | USA | Growth
Midjourney | AI image generation | USA | Growth
Character.AI | Chat with AI characters | USA | Growth
Glean | Enterprise AI search | USA | Growth
Cerebras | AI computer chips | USA | Growth
Inflection AI | Personal AI (Pi) | USA | Growth
Sarvam AI | Indian language AI models | India | Early
DeepSeek | Chinese open AI models | China | Growth
Moonshot AI | Kimi chatbot and long-context models | China | Growth
Zhipu AI | Chinese GLM language models | China | Growth
SenseTime | Chinese computer vision AI | China | Public
Baidu | Chinese search and Ernie AI models | China | Public
ElevenLabs | AI voice generation | UK | Growth
Synthesia | AI video avatars | UK | Growth
Groq | Fast AI inference chips | USA | Growth
SambaNova Systems | AI chips and software | USA | Growth
Graphcore | AI processors | UK | Growth
Tenstorrent | AI and RISC-V chips | Canada | Growth
Safe Superintelligence | Safe superintelligence research | USA | Early
`) },
  { key: 'big-tech', title: 'Big Tech', about: 'The largest technology companies in the world.', companies: C(`
Apple | iPhone, Mac and services | USA | Public
Microsoft | Windows, Azure, Office and AI | USA | Public
Alphabet | Google, YouTube, Android and Waymo | USA | Public
Amazon | Online retail and AWS cloud | USA | Public
Meta Platforms | Facebook, Instagram and WhatsApp | USA | Public
Nvidia | Graphics and AI chips | USA | Public
Tesla | Electric cars and energy | USA | Public
Oracle | Databases and cloud | USA | Public
Salesforce | Business software in the cloud | USA | Public
Adobe | Creative and document software | USA | Public
IBM | Enterprise computing and consulting | USA | Public
Intel | Processors and chip making | USA | Public
AMD | Processors and graphics chips | USA | Public
Qualcomm | Mobile chips | USA | Public
Samsung Electronics | Phones, memory chips and displays | South Korea | Public
TSMC | The world's largest chip maker | Taiwan | Public
Netflix | Video streaming | USA | Public
Cisco | Networking equipment | USA | Public
SAP | Business software | Germany | Public
Broadcom | Chips and infrastructure software | USA | Public
ASML | Chip making machines | Netherlands | Public
Arm Holdings | Chip designs used in most phones | UK | Public
Micron Technology | Memory chips | USA | Public
Dell Technologies | PCs and servers | USA | Public
Lenovo | PCs and servers | China | Public
Huawei | Telecom equipment and phones | China | Late-stage
Foxconn | Makes iPhones and electronics | Taiwan | Public
Tata Consultancy Services | Indian IT services | India | Public
Infosys | Indian IT services | India | Public
Accenture | Consulting and IT services | Ireland | Public
`) },
  { key: 'fintech-and-crypto', title: 'Fintech and Crypto', about: 'Payments, banking technology, trading and crypto companies.', companies: C(`
Stripe | Online payments | USA | Late-stage
PayPal | Digital payments | USA | Public
Block | Square, Cash App and Bitcoin tools | USA | Public
Coinbase | Crypto exchange | USA | Public
Adyen | Payments platform | Netherlands | Public
Nubank | Digital bank for Latin America | Brazil | Public
Revolut | Digital bank and money app | UK | Late-stage
Klarna | Buy now, pay later | Sweden | Public
Robinhood | Commission-free trading app | USA | Public
Wise | International money transfers | UK | Public
Plaid | Connects apps to bank accounts | USA | Late-stage
Chime | US neobank | USA | Late-stage
Ripple | Cross-border payments and XRP | USA | Late-stage
Binance | Largest crypto exchange | Cayman Islands | Late-stage
Razorpay | Indian payments gateway | India | Late-stage
PhonePe | Indian digital payments | India | Late-stage
Paytm | Indian payments and financial services | India | Public
Monzo | UK digital bank | UK | Growth
Visa | Card payments network | USA | Public
Mastercard | Card payments network | USA | Public
American Express | Cards and payments | USA | Public
Affirm | Buy now, pay later | USA | Public
SoFi | Online bank and lender | USA | Public
Circle | USDC stablecoin | USA | Late-stage
Kraken | Crypto exchange | USA | Late-stage
Checkout.com | Online payments | UK | Late-stage
N26 | German digital bank | Germany | Growth
Brex | Business cards and spend software | USA | Growth
Marqeta | Card issuing platform | USA | Public
Upstart | AI lending | USA | Public
`) },
  { key: 'space-and-aerospace', title: 'Space and Aerospace', about: 'Rockets, satellites, aircraft and defence technology.', companies: C(`
SpaceX | Rockets, Starlink and Starship | USA | Late-stage
Boeing | Aircraft, space and defence | USA | Public
Airbus | Aircraft and space | France | Public
Lockheed Martin | Defence and space systems | USA | Public
Northrop Grumman | Defence and space systems | USA | Public
Blue Origin | Rockets and space travel | USA | Late-stage
Palantir | Data analysis for governments and firms | USA | Public
Anduril | Defence technology | USA | Late-stage
Rocket Lab | Small rockets and spacecraft | USA | Public
Planet Labs | Earth imaging satellites | USA | Public
Axiom Space | Private space station | USA | Growth
Sierra Space | Spaceplane and space stations | USA | Growth
Relativity Space | 3D printed rockets | USA | Growth
Firefly Aerospace | Small rockets and landers | USA | Growth
Virgin Galactic | Space tourism | USA | Public
Skyroot Aerospace | Indian private rockets | India | Early
Agnikul Cosmos | Indian 3D printed rocket engines | India | Early
United Launch Alliance | Atlas and Vulcan rockets | USA | Late-stage
Arianespace | European rocket launches | France | Late-stage
Maxar Technologies | Earth imaging and satellites | USA | Late-stage
Viasat | Satellite internet | USA | Public
Iridium Communications | Satellite phones | USA | Public
Intuitive Machines | Moon landers | USA | Public
ispace | Japanese Moon landers | Japan | Public
ICEYE | Radar imaging satellites | Finland | Growth
Spire Global | Satellite data | USA | Public
BlackSky | Satellite imagery | USA | Public
AST SpaceMobile | Phone service from space | USA | Public
Redwire | Space infrastructure | USA | Public
`) },
  { key: 'electric-vehicles-and-mobility', title: 'Electric Vehicles and Mobility', about: 'Electric cars, ride hailing and new ways of moving people.', companies: C(`
Tesla | Electric cars and energy | USA | Public
BYD | Electric cars and batteries | China | Public
Toyota | Cars and hybrids | Japan | Public
Volkswagen Group | Cars and trucks | Germany | Public
Ford Motor Company | Cars and trucks | USA | Public
General Motors | Cars and trucks | USA | Public
Tata Motors | Indian cars and trucks | India | Public
Mahindra | Indian SUVs, tractors and electric vehicles | India | Public
NIO | Premium electric cars | China | Public
Rivian | Electric trucks and vans | USA | Public
Lucid Motors | Luxury electric cars | USA | Public
Uber | Ride hailing and delivery | USA | Public
Waymo | Self-driving cars | USA | Public
Ola Electric | Indian electric scooters | India | Public
Ather Energy | Indian electric scooters | India | Public
Joby Aviation | Electric air taxis | USA | Public
Polestar | Electric performance cars | Sweden | Public
BMW | Cars and motorcycles | Germany | Public
Mercedes-Benz Group | Cars and vans | Germany | Public
Hyundai Motor Company | Cars and electric vehicles | South Korea | Public
Honda | Cars and motorcycles | Japan | Public
Stellantis | Jeep, Peugeot and Fiat | Netherlands | Public
XPeng | Chinese electric cars | China | Public
Li Auto | Chinese extended-range electric SUVs | China | Public
Lyft | Ride hailing | USA | Public
Grab | Southeast Asian ride hailing and delivery | Singapore | Public
Maruti Suzuki | India's largest car maker | India | Public
Bajaj Auto | Indian motorcycles and three-wheelers | India | Public
Archer Aviation | Electric air taxis | USA | Public
`) },
  { key: 'biotech-and-health', title: 'Biotech and Health', about: 'Medicines, gene tools, longevity and medical technology.', companies: C(`
Pfizer | Medicines and vaccines | USA | Public
Eli Lilly | Diabetes and weight loss medicines | USA | Public
Novo Nordisk | Diabetes and weight loss medicines | Denmark | Public
Moderna | mRNA medicines and vaccines | USA | Public
BioNTech | mRNA vaccines and cancer medicines | Germany | Public
Regeneron | Antibody medicines | USA | Public
Illumina | DNA sequencing machines | USA | Public
Intuitive Surgical | Robotic surgery | USA | Public
CRISPR Therapeutics | Gene editing medicines | Switzerland | Public
Ginkgo Bioworks | Cell programming platform | USA | Public
Recursion | AI drug discovery | USA | Public
Biocon | Indian biologic medicines | India | Public
23andMe | Consumer DNA tests | USA | Public
Tempus AI | Cancer data and AI | USA | Public
Insilico Medicine | AI drug discovery | Hong Kong | Growth
Altos Labs | Cell rejuvenation research | USA | Growth
Neuralink | Brain-computer interfaces | USA | Growth
Calico | Longevity research (Alphabet) | USA | Growth
Johnson & Johnson | Medicines and medical devices | USA | Public
Roche | Medicines and diagnostics | Switzerland | Public
Novartis | Medicines | Switzerland | Public
AstraZeneca | Medicines and vaccines | UK | Public
Merck & Co. | Medicines and vaccines | USA | Public
AbbVie | Medicines | USA | Public
Amgen | Biotech medicines | USA | Public
Vertex Pharmaceuticals | Cystic fibrosis medicines and gene therapy | USA | Public
Gilead Sciences | Antiviral medicines | USA | Public
Sanofi | Medicines and vaccines | France | Public
Serum Institute of India | World's largest vaccine maker by volume | India | Late-stage
Sun Pharmaceutical | Indian medicines | India | Public
`) },
  { key: 'ecommerce-and-consumer', title: 'E-commerce and Consumer', about: 'Online shopping, food delivery and consumer brands.', companies: C(`
Amazon | Online retail and AWS cloud | USA | Public
Alibaba | Chinese e-commerce and cloud | China | Public
Walmart | The largest retailer | USA | Public
Shopify | Online store software | Canada | Public
Airbnb | Home rentals | USA | Public
eBay | Online marketplace | USA | Public
JD.com | Chinese e-commerce | China | Public
Mercado Libre | Latin American e-commerce | Argentina | Public
DoorDash | Food delivery | USA | Public
Instacart | Grocery delivery | USA | Public
Etsy | Handmade goods marketplace | USA | Public
Shein | Fast fashion online | Singapore | Late-stage
Flipkart | Indian e-commerce | India | Late-stage
Zomato | Indian food delivery | India | Public
Swiggy | Indian food and grocery delivery | India | Public
Nykaa | Indian beauty retailer | India | Public
Meesho | Indian social commerce | India | Late-stage
Zepto | Indian 10-minute grocery delivery | India | Growth
Costco | Warehouse retailer | USA | Public
Target Corporation | Retailer | USA | Public
Coupang | South Korean e-commerce | South Korea | Public
Sea Limited | Shopee, gaming and digital bank | Singapore | Public
Rakuten | Japanese e-commerce and fintech | Japan | Public
Zalando | European online fashion | Germany | Public
PDD Holdings | Pinduoduo and Temu | China | Public
Wayfair | Online furniture | USA | Public
Booking Holdings | Online travel booking | USA | Public
Expedia Group | Online travel booking | USA | Public
Myntra | Indian online fashion | India | Late-stage
BigBasket | Indian online grocery | India | Late-stage
`) },
  { key: 'social-media-and-gaming', title: 'Social Media and Gaming', about: 'Social networks, streaming, game makers and platforms.', companies: C(`
Meta Platforms | Facebook, Instagram and WhatsApp | USA | Public
Tencent | WeChat and games | China | Public
ByteDance | TikTok and Douyin | China | Late-stage
Sony | PlayStation, music and film | Japan | Public
Nintendo | Game consoles and games | Japan | Public
Spotify | Music and podcast streaming | Sweden | Public
Electronic Arts | Video games | USA | Public
Take-Two Interactive | Grand Theft Auto publisher | USA | Public
Roblox | User-made game platform | USA | Public
Snap | Snapchat | USA | Public
Pinterest | Visual discovery | USA | Public
Reddit | Community forums | USA | Public
Unity | Game engine | USA | Public
Epic Games | Fortnite and Unreal Engine | USA | Late-stage
Discord | Chat for communities | USA | Late-stage
Krafton | PUBG maker | South Korea | Public
Dream11 | Indian fantasy sports | India | Late-stage
Nazara Technologies | Indian gaming | India | Public
Activision Blizzard | Call of Duty and World of Warcraft | USA | Public
Ubisoft | Assassin's Creed publisher | France | Public
Valve Corporation | Steam and Half-Life | USA | Late-stage
NetEase | Chinese games and music | China | Public
Bilibili | Chinese video and anime platform | China | Public
Kuaishou | Chinese short video | China | Public
Naver | Korean search and LINE | South Korea | Public
Kakao | Korean messaging app | South Korea | Public
Match Group | Tinder and dating apps | USA | Public
Bumble | Dating app | USA | Public
Square Enix | Final Fantasy publisher | Japan | Public
Capcom | Resident Evil publisher | Japan | Public
`) },
  { key: 'cloud-and-software', title: 'Cloud and Software', about: 'Cloud infrastructure, developer tools, security and business software.', companies: C(`
Microsoft | Windows, Azure, Office and AI | USA | Public
ServiceNow | Workflow software | USA | Public
Snowflake | Cloud data platform | USA | Public
Palo Alto Networks | Cybersecurity | USA | Public
CrowdStrike | Endpoint security | USA | Public
Workday | HR and finance software | USA | Public
Atlassian | Jira and Confluence | Australia | Public
Datadog | Monitoring for cloud apps | USA | Public
Cloudflare | Web security and network | USA | Public
MongoDB | Document database | USA | Public
Zoom | Video meetings | USA | Public
Twilio | Messaging and calling APIs | USA | Public
Okta | Identity and login | USA | Public
GitLab | Code hosting and DevOps | USA | Public
Canva | Online design | Australia | Late-stage
Figma | Collaborative design | USA | Late-stage
Notion | Notes and workspace | USA | Growth
Vercel | Web hosting for developers | USA | Growth
Supabase | Open source database platform | USA | Growth
Zoho | Indian business software | India | Late-stage
Freshworks | Customer support software | USA | Public
Intuit | TurboTax and QuickBooks | USA | Public
HubSpot | Marketing and sales software | USA | Public
Splunk | Data and security analytics | USA | Public
VMware | Virtualisation software | USA | Public
Red Hat | Enterprise Linux and open source | USA | Public
Elastic | Search and observability | USA | Public
Confluent | Data streaming (Kafka) | USA | Public
Dropbox | File storage and sharing | USA | Public
DocuSign | Electronic signatures | USA | Public
Zscaler | Cloud security | USA | Public
Fortinet | Network security | USA | Public
Autodesk | Design and engineering software | USA | Public
`) },
  { key: 'energy-and-climate', title: 'Energy and Climate', about: 'Solar, batteries, nuclear, fusion and carbon removal.', companies: C(`
NextEra Energy | Largest wind and solar utility | USA | Public
CATL | Largest battery maker | China | Public
First Solar | Solar panels | USA | Public
Enphase Energy | Solar microinverters | USA | Public
Adani Green Energy | Indian renewable energy | India | Public
Tata Power | Indian power company | India | Public
Plug Power | Hydrogen fuel cells | USA | Public
Sunrun | Home solar | USA | Public
QuantumScape | Solid-state batteries | USA | Public
Northvolt | European battery maker | Sweden | Late-stage
Commonwealth Fusion Systems | Fusion energy | USA | Growth
Helion Energy | Fusion energy | USA | Growth
Form Energy | Iron-air grid batteries | USA | Growth
Redwood Materials | Battery recycling | USA | Growth
Fervo Energy | Geothermal power | USA | Growth
Climeworks | Carbon dioxide removal | Switzerland | Growth
Ørsted | Offshore wind | Denmark | Public
Vestas | Wind turbines | Denmark | Public
Iberdrola | Spanish renewable utility | Spain | Public
Enel | Italian utility and renewables | Italy | Public
ExxonMobil | Oil and gas | USA | Public
Shell | Oil, gas and energy | UK | Public
BP | Oil, gas and energy | UK | Public
Chevron | Oil and gas | USA | Public
TotalEnergies | Oil, gas and energy | France | Public
Saudi Aramco | World's largest oil company | Saudi Arabia | Public
Reliance Industries | Indian energy, retail and telecom | India | Public
Siemens Energy | Turbines and grid equipment | Germany | Public
`) },
  { key: 'indian-startups', title: 'Indian Startups', about: 'Indian startups and unicorns, from early rounds to listing.', companies: C(`
Flipkart | E-commerce | India | Late-stage
Zomato | Food delivery | India | Public
Paytm | Payments | India | Public
Nykaa | Beauty retail | India | Public
PolicyBazaar | Insurance marketplace | India | Public
Delhivery | Logistics | India | Public
Swiggy | Food and grocery delivery | India | Public
Lenskart | Eyewear | India | Late-stage
Razorpay | Payments gateway | India | Late-stage
PhonePe | Digital payments | India | Late-stage
CRED | Credit card payments and rewards | India | Late-stage
Groww | Investing app | India | Public
Zerodha | Stock broker | India | Late-stage
Ola | Ride hailing | India | Late-stage
OYO | Hotels | India | Late-stage
Meesho | Social commerce | India | Late-stage
Dream11 | Fantasy sports | India | Late-stage
ShareChat | Social media in Indian languages | India | Late-stage
PhysicsWallah | Online education | India | Public
upGrad | Online degrees | India | Late-stage
Urban Company | Home services | India | Growth
Byju's | Online education | India | Late-stage
Unacademy | Online education | India | Late-stage
Zepto | 10-minute grocery delivery | India | Growth
Pine Labs | Payments and merchant tech | India | Public
Cars24 | Used cars | India | Late-stage
Spinny | Used cars | India | Growth
Licious | Meat and seafood delivery | India | Growth
Rapido | Bike taxis | India | Growth
Freshworks | Customer support software | India | Public
Postman | API platform | India | Late-stage
BharatPe | Merchant payments | India | Growth
Zetwerk | Manufacturing marketplace | India | Growth
`) },
  { key: 'robotics-and-hardware', title: 'Robotics and Hardware', about: 'Robots, drones, consumer devices and the chips behind them.', companies: C(`
Apple | iPhone, Mac and wearables | USA | Public
Xiaomi | Phones and devices | China | Public
Sony | Cameras, consoles and sensors | Japan | Public
DJI | Drones | China | Late-stage
GoPro | Action cameras | USA | Public
iRobot | Robot vacuum cleaners | USA | Public
Intuitive Surgical | Robotic surgery | USA | Public
Boston Dynamics | Walking robots | USA | Late-stage
Figure AI | Humanoid robots | USA | Growth
Apptronik | Humanoid robots | USA | Growth
Agility Robotics | Walking warehouse robots | USA | Growth
1X Technologies | Humanoid robots | Norway | Growth
Oura | Smart ring | Finland | Growth
Nothing | Phones and earbuds | UK | Growth
Raspberry Pi | Small computers | UK | Public
Garmin | GPS and sports watches | USA | Public
Sonos | Wireless speakers | USA | Public
Logitech | Keyboards, mice and webcams | Switzerland | Public
Canon | Cameras and printers | Japan | Public
Fanuc | Industrial robots | Japan | Public
ABB | Industrial robots and electrification | Switzerland | Public
KUKA | Industrial robots | Germany | Public
Yaskawa Electric | Industrial robots | Japan | Public
Universal Robots | Collaborative robots | Denmark | Public
Teradyne | Test equipment and robots | USA | Public
Unitree Robotics | Quadruped and humanoid robots | China | Growth
Peloton | Connected fitness equipment | USA | Public
`) }
]
