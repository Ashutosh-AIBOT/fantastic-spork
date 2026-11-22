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
`) }
]
