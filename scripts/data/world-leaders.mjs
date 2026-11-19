// World leaders: 20 fields, each with well-known PUBLIC people (name | what they are known for | country).
// Only public, widely documented facts. No wealth figures and no private data are stored here.
// Edit this file, then run: node scripts/gen-all-scrapping.mjs
const L = (rows) => rows.trim().split('\n').map((r) => { const [name, role, country] = r.split('|').map((x) => x.trim()); return { name, role, country } })

// Roles are as of 2025 and can change; check a current source before relying on one.
export const CATEGORIES = [
  { key: 'trending-leaders', title: 'Trending Leaders', about: 'The most famous and most talked-about people in the world right now.', people: L(`
Elon Musk | CEO of Tesla and SpaceX, owner of X | USA
Jensen Huang | CEO of NVIDIA | USA
Sam Altman | CEO of OpenAI | USA
Mark Zuckerberg | Co-founder and CEO of Meta | USA
Jeff Bezos | Founder of Amazon and Blue Origin | USA
Sundar Pichai | CEO of Google and Alphabet | India
Satya Nadella | CEO of Microsoft | India
Tim Cook | CEO of Apple | USA
Bill Gates | Co-founder of Microsoft, philanthropist | USA
Warren Buffett | Chairman of Berkshire Hathaway | USA
Larry Ellison | Co-founder of Oracle | USA
Lisa Su | CEO of AMD | Taiwan
Demis Hassabis | CEO of Google DeepMind, Nobel laureate | UK
Dario Amodei | CEO of Anthropic | USA
Aravind Srinivas | CEO of Perplexity | India
Masayoshi Son | Founder of SoftBank | Japan
Narendra Modi | Prime Minister of India | India
Donald Trump | President of the United States | USA
Xi Jinping | President of China | China
Vladimir Putin | President of Russia | Russia
Volodymyr Zelensky | President of Ukraine | Ukraine
Mukesh Ambani | Chair of Reliance Industries | India
Gautam Adani | Chair of Adani Group | India
Ratan Tata | Former chair of Tata Group | India
Shah Rukh Khan | Actor | India
Virat Kohli | Cricketer | India
Lionel Messi | Footballer | Argentina
Cristiano Ronaldo | Footballer | Portugal
Taylor Swift | Singer and songwriter | USA
MrBeast | YouTube creator | USA
`) },
  { key: 'famous-richest-people', title: 'Famous Richest People', about: 'People widely known as among the richest in the world (public Forbes and Bloomberg lists). No wealth figures are stored here.', people: L(`
Elon Musk | Founder and CEO of Tesla and SpaceX; among the world's richest | USA
Jeff Bezos | Founder of Amazon; among the world's richest | USA
Bernard Arnault | Chair of LVMH; among the world's richest | France
Mark Zuckerberg | Co-founder and CEO of Meta; among the world's richest | USA
Larry Ellison | Co-founder of Oracle; among the world's richest | USA
Warren Buffett | Chairman of Berkshire Hathaway; among the world's richest | USA
Bill Gates | Co-founder of Microsoft; among the world's richest | USA
Larry Page | Co-founder of Google; among the world's richest | USA
Sergey Brin | Co-founder of Google; among the world's richest | USA
Steve Ballmer | Former CEO of Microsoft; among the world's richest | USA
Michael Dell | Founder of Dell Technologies; among the world's richest | USA
Jensen Huang | Co-founder and CEO of NVIDIA; among the world's richest | USA
Amancio Ortega | Founder of Inditex (Zara); among the world's richest | Spain
Carlos Slim | Businessman, telecom and finance; among the world's richest | Mexico
Mukesh Ambani | Chair of Reliance Industries; one of Asia's best-known tycoons | India
Gautam Adani | Chair of Adani Group; among the world's richest | India
Changpeng Zhao | Founder of Binance; among the world's richest | China
Zhang Yiming | Founder of ByteDance (TikTok); among the world's richest | China
Zhong Shanshan | Founder of Nongfu Spring; among China's richest | China
Ma Huateng | Founder of Tencent; among China's richest | China
Jack Ma | Founder of Alibaba; among China's richest | China
Li Ka-shing | Businessman and investor; Hong Kong's best-known tycoon | Hong Kong
Jim Walton | Walmart heir; among the world's richest | USA
Rob Walton | Walmart heir, former chairman; among the world's richest | USA
Alice Walton | Walmart heir and art collector; among the world's richest | USA
Michael Bloomberg | Founder of Bloomberg LP; among the world's richest | USA
Françoise Bettencourt Meyers | L'Oréal heiress; among the world's richest women | France
Julia Koch | Koch Industries heir; among the world's richest women | USA
Ken Griffin | Founder of Citadel; among the world's richest | USA
Phil Knight | Co-founder of Nike; among the world's richest | USA
Lakshmi Mittal | Chair of ArcelorMittal; among India's richest | India
Savitri Jindal | Chair of Jindal Group; among India's richest women | India
Gina Rinehart | Mining businesswoman; Australia's richest | Australia
`) },
  { key: 'indian-top-founders', title: 'Indian Top Founders', about: 'The best-known founders of Indian companies and start-ups.', people: L(`
Nandan Nilekani | Co-founder of Infosys, architect of Aadhaar | India
N. R. Narayana Murthy | Co-founder of Infosys | India
Shiv Nadar | Founder of HCL | India
Kiran Mazumdar-Shaw | Founder of Biocon | India
Dhirubhai Ambani | Founder of Reliance Industries | India
Sunil Bharti Mittal | Founder of Bharti Enterprises and Airtel | India
Uday Kotak | Founder of Kotak Mahindra Bank | India
Sanjeev Bikhchandani | Founder of Info Edge (Naukri.com) | India
Bhavish Aggarwal | Co-founder of Ola | India
Vijay Shekhar Sharma | Founder of Paytm | India
Kunal Shah | Founder of CRED | India
Nithin Kamath | Co-founder of Zerodha | India
Nikhil Kamath | Co-founder of Zerodha | India
Deepinder Goyal | Founder of Zomato | India
Sachin Bansal | Co-founder of Flipkart | India
Binny Bansal | Co-founder of Flipkart | India
Byju Raveendran | Founder of BYJU'S | India
Divya Gokulnath | Co-founder of BYJU'S | India
Ritesh Agarwal | Founder of OYO | India
Falguni Nayar | Founder of Nykaa | India
Aman Gupta | Co-founder of boAt | India
Sridhar Vembu | Co-founder of Zoho | India
Girish Mathrubootham | Founder of Freshworks | India
Harshil Mathur | Co-founder of Razorpay | India
Peyush Bansal | Founder of Lenskart | India
Vidit Aatrey | Co-founder of Meesho | India
Alakh Pandey | Founder of Physics Wallah | India
Gaurav Munjal | Co-founder of Unacademy | India
Roman Saini | Co-founder of Unacademy | India
Phanindra Sama | Founder of redBus | India
Naveen Tewari | Founder of InMobi | India
Aravind Srinivas | Co-founder and CEO of Perplexity | India
`) },
  { key: 'ai-leaders', title: 'AI Leaders', about: 'People who lead or shaped modern artificial intelligence.', people: L(`
Sam Altman | CEO of OpenAI | USA
Demis Hassabis | CEO of Google DeepMind | UK
Dario Amodei | CEO of Anthropic | USA
Ilya Sutskever | Co-founder of OpenAI, founder of Safe Superintelligence | Canada
Geoffrey Hinton | Deep learning pioneer, Nobel laureate | UK
Yann LeCun | Deep learning pioneer, Meta chief AI scientist | France
Yoshua Bengio | Deep learning pioneer, Turing Award winner | Canada
Andrew Ng | Founder of DeepLearning.AI and Coursera | USA
Fei-Fei Li | Computer vision researcher, Stanford | USA
Jensen Huang | CEO of NVIDIA | USA
Mustafa Suleyman | CEO of Microsoft AI, co-founder of DeepMind | UK
Andrej Karpathy | AI researcher, former Tesla AI director | Slovakia
Jeff Dean | Chief scientist of Google DeepMind and Google Research | USA
Satya Nadella | CEO of Microsoft | India
Sundar Pichai | CEO of Google and Alphabet | India
Lisa Su | CEO of AMD | Taiwan
Daniela Amodei | President and co-founder of Anthropic | USA
Greg Brockman | Co-founder of OpenAI | USA
Aravind Srinivas | CEO of Perplexity | India
Arthur Mensch | CEO of Mistral AI | France
Noam Shazeer | Transformer co-author, Character.AI co-founder | USA
Ashish Vaswani | Lead author of the Transformer paper | India
Alec Radford | Researcher behind GPT and CLIP | USA
Ian Goodfellow | Inventor of generative adversarial networks | USA
Stuart Russell | AI textbook author, AI safety researcher | UK
Shane Legg | Co-founder and chief AGI scientist of DeepMind | New Zealand
Oriol Vinyals | Deep learning researcher at DeepMind | Spain
Richard Sutton | Reinforcement learning pioneer, Turing Award winner | Canada
Jürgen Schmidhuber | Co-inventor of LSTM networks | Germany
Alex Krizhevsky | Author of AlexNet | Ukraine
`) },
  { key: 'tech-founders', title: 'Tech Founders', about: 'Founders who built the biggest technology companies.', people: L(`
Elon Musk | CEO of Tesla and SpaceX, owner of X | USA
Jeff Bezos | Founder of Amazon and Blue Origin | USA
Bill Gates | Co-founder of Microsoft | USA
Mark Zuckerberg | Co-founder and CEO of Meta | USA
Larry Page | Co-founder of Google | USA
Sergey Brin | Co-founder of Google | USA
Steve Jobs | Co-founder of Apple | USA
Steve Wozniak | Co-founder of Apple | USA
Larry Ellison | Co-founder of Oracle | USA
Jack Dorsey | Co-founder of Twitter and Block | USA
Peter Thiel | Co-founder of PayPal and Palantir | Germany
Reid Hoffman | Co-founder of LinkedIn | USA
Brian Chesky | Co-founder and CEO of Airbnb | USA
Jack Ma | Founder of Alibaba | China
Pony Ma | Founder of Tencent | China
Masayoshi Son | Founder of SoftBank | Japan
Michael Dell | Founder of Dell Technologies | USA
Marc Benioff | Founder of Salesforce | USA
Jensen Huang | Co-founder of NVIDIA | USA
Travis Kalanick | Co-founder of Uber | USA
Evan Spiegel | Co-founder of Snap | USA
Daniel Ek | Co-founder of Spotify | Sweden
Patrick Collison | Co-founder of Stripe | Ireland
John Collison | Co-founder of Stripe | Ireland
Brian Armstrong | Co-founder of Coinbase | USA
Drew Houston | Co-founder of Dropbox | USA
Tobias Lütke | Founder of Shopify | Germany
Stewart Butterfield | Co-founder of Slack | Canada
Jan Koum | Co-founder of WhatsApp | Ukraine
Ben Silbermann | Co-founder of Pinterest | USA
Ren Zhengfei | Founder of Huawei | China
Lei Jun | Founder of Xiaomi | China
Bhavish Aggarwal | Co-founder of Ola | India
Nandan Nilekani | Co-founder of Infosys | India
Vijay Shekhar Sharma | Founder of Paytm | India
Kunal Shah | Founder of CRED | India
Sam Altman | Co-founder and CEO of OpenAI | USA
Dario Amodei | Co-founder and CEO of Anthropic | USA
Demis Hassabis | Co-founder of DeepMind | UK
Mustafa Suleyman | Co-founder of DeepMind and Inflection AI | UK
Ilya Sutskever | Co-founder of OpenAI and Safe Superintelligence | Canada
Alexandr Wang | Founder of Scale AI | USA
Palmer Luckey | Founder of Oculus and Anduril | USA
Pavel Durov | Founder of Telegram | Russia
Zhang Yiming | Founder of ByteDance (TikTok) | China
Reed Hastings | Co-founder of Netflix | USA
Marc Andreessen | Co-founder of Netscape | USA
Paul Allen | Co-founder of Microsoft | USA
Jerry Yang | Co-founder of Yahoo | Taiwan
Steve Chen | Co-founder of YouTube | Taiwan
`) },
  { key: 'biology-researchers', title: 'Biology Researchers', about: 'Leading researchers in biology, genetics and the life sciences.', people: L(`
Jennifer Doudna | Co-inventor of CRISPR gene editing, Nobel laureate | USA
Emmanuelle Charpentier | Co-inventor of CRISPR gene editing, Nobel laureate | France
Feng Zhang | Pioneer of CRISPR genome editing | China
Svante Pääbo | Founder of paleogenomics, Nobel laureate | Sweden
Venki Ramakrishnan | Structural biologist, ribosome, Nobel laureate | India
Francis Collins | Led the Human Genome Project | USA
Craig Venter | Genome sequencing pioneer | USA
Eric Lander | Genomics pioneer, Broad Institute founder | USA
Shinya Yamanaka | Discovered induced pluripotent stem cells, Nobel laureate | Japan
Katalin Karikó | mRNA technology researcher, Nobel laureate | Hungary
Drew Weissman | mRNA technology researcher, Nobel laureate | USA
Frances Arnold | Directed evolution of enzymes, Nobel laureate | USA
David Baker | Protein design, Nobel laureate | USA
John Jumper | AlphaFold protein structure prediction, Nobel laureate | USA
George Church | Genetics and synthetic biology pioneer | USA
Eric Kandel | Neuroscientist, memory research, Nobel laureate | Austria
Elizabeth Blackburn | Telomere research, Nobel laureate | Australia
Carol Greider | Telomerase discoverer, Nobel laureate | USA
Jane Goodall | Primatologist and conservationist | UK
E. O. Wilson | Biodiversity and ecology, ant researcher | USA
Richard Dawkins | Evolutionary biologist and author | UK
Sean Carroll | Evolutionary developmental biologist | USA
Robert Langer | Biomedical engineer, drug delivery | USA
Kary Mullis | Inventor of PCR, Nobel laureate | USA
James Allison | Cancer immunotherapy, Nobel laureate | USA
Tasuku Honjo | Cancer immunotherapy, Nobel laureate | Japan
Yoshinori Ohsumi | Autophagy research, Nobel laureate | Japan
Randy Schekman | Cell biology, Nobel laureate | USA
Michael Levin | Bioelectricity and regeneration researcher | USA
Nick Lane | Biochemist, origin of life researcher | UK
`) },
  { key: 'top-doctors', title: 'Top Doctors', about: 'Doctors and surgeons known worldwide for their work.', people: L(`
Anthony Fauci | Infectious disease expert, former NIAID director | USA
Sanjay Gupta | Neurosurgeon and medical journalist | USA
Atul Gawande | Surgeon and author | USA
Siddhartha Mukherjee | Oncologist and author | India
Devi Shetty | Cardiac surgeon, founder of Narayana Health | India
Naresh Trehan | Cardiothoracic surgeon, Medanta founder | India
Randeep Guleria | Pulmonologist, former AIIMS director | India
Prathap Reddy | Founder of Apollo Hospitals | India
Ben Carson | Neurosurgeon, first to separate twins joined at the head | USA
Paul Farmer | Physician and global health pioneer | USA
Mehmet Oz | Cardiothoracic surgeon and television host | USA
Eric Topol | Cardiologist and digital medicine author | USA
Peter Attia | Longevity physician | Canada
Andrew Huberman | Neuroscientist and health educator | USA
David Sinclair | Longevity researcher | Australia
Michael DeBakey | Heart surgery pioneer | USA
Christiaan Barnard | Performed the first human heart transplant | South Africa
Denton Cooley | Heart surgeon, first artificial heart implant | USA
Richard Besser | Physician and public health leader | USA
Tedros Adhanom Ghebreyesus | Director-General of the World Health Organization | Ethiopia
Rochelle Walensky | Physician, former CDC director | USA
Leana Wen | Emergency physician and public health expert | China
Vivek Murthy | Physician, US Surgeon General | UK
Marc Siegel | Physician and medical analyst | USA
Jonathan Reiner | Interventional cardiologist | USA
Allan Hamilton | Neurosurgeon and author | USA
Jay Bhattacharya | Physician and health economist | India
Sarah Gilbert | Vaccinologist, Oxford COVID-19 vaccine | UK
Ugur Sahin | Physician, co-founder of BioNTech | Turkey
Özlem Türeci | Physician, co-founder of BioNTech | Germany
`) },
  { key: 'top-scientists', title: 'Top Scientists', about: 'Scientists whose work changed how we understand the world.', people: L(`
Stephen Hawking | Theoretical physicist, black holes | UK
Albert Einstein | Theory of relativity | Germany
Isaac Newton | Laws of motion and gravitation | UK
Marie Curie | Radioactivity, two Nobel Prizes | Poland
Charles Darwin | Theory of evolution by natural selection | UK
Nikola Tesla | Inventor, alternating current systems | Serbia
Richard Feynman | Quantum electrodynamics, physics teacher | USA
Niels Bohr | Atomic structure and quantum theory | Denmark
Max Planck | Founder of quantum theory | Germany
Galileo Galilei | Observational astronomy | Italy
Carl Sagan | Astronomer and science communicator | USA
Neil deGrasse Tyson | Astrophysicist and science communicator | USA
Brian Cox | Particle physicist and broadcaster | UK
Kip Thorne | Gravitational wave physics, Nobel laureate | USA
Roger Penrose | Black hole theory, Nobel laureate | UK
Peter Higgs | Predicted the Higgs boson, Nobel laureate | UK
Jocelyn Bell Burnell | Discovered pulsars | UK
Katherine Johnson | NASA mathematician | USA
Rosalind Franklin | DNA structure X-ray crystallography | UK
Alan Turing | Founder of computer science | UK
Ada Lovelace | First computer programmer | UK
Louis Pasteur | Germ theory and vaccination | France
Alexander Fleming | Discovered penicillin | UK
C. V. Raman | Raman scattering, Nobel laureate | India
Srinivasa Ramanujan | Self-taught mathematician | India
Abdul Kalam | Aerospace scientist, missile programme | India
Jagadish Chandra Bose | Radio and plant physiology pioneer | India
Michio Kaku | Theoretical physicist and author | USA
Lisa Randall | Theoretical physicist | USA
Sabine Hossenfelder | Theoretical physicist and author | Germany
`) },
  { key: 'space-and-aerospace', title: 'Space and Aerospace', about: 'Leaders and pioneers of space exploration.', people: L(`
Elon Musk | Founder of SpaceX | USA
Jeff Bezos | Founder of Blue Origin | USA
Gwynne Shotwell | President and COO of SpaceX | USA
Peter Beck | Founder of Rocket Lab | New Zealand
Richard Branson | Founder of Virgin Galactic | UK
Bill Nelson | Former NASA Administrator | USA
S. Somanath | Former ISRO chairman | India
K. Sivan | Former ISRO chairman | India
Abdul Kalam | Missile and space programme leader | India
Vikram Sarabhai | Founder of the Indian space programme | India
Neil Armstrong | First person on the Moon | USA
Buzz Aldrin | Second person on the Moon | USA
Yuri Gagarin | First human in space | Russia
Sally Ride | First American woman in space | USA
Chris Hadfield | Astronaut and commander of the ISS | Canada
Scott Kelly | Astronaut, year-long ISS mission | USA
Peggy Whitson | Astronaut with the most days in space by an American | USA
Kalpana Chawla | Astronaut and aerospace engineer | India
Sunita Williams | Astronaut | USA
Rakesh Sharma | First Indian in space | India
Wernher von Braun | Rocket engineer, Saturn V | Germany
Sergei Korolev | Chief designer of the Soviet space programme | Ukraine
Burt Rutan | Aerospace designer, SpaceShipOne | USA
Robert Goddard | Father of modern rocketry | USA
Eugene Cernan | Last person on the Moon | USA
Mae Jemison | First African American woman in space | USA
Thomas Zurbuchen | Former NASA science chief | Switzerland
Jim Bridenstine | Former NASA Administrator | USA
`) },
  { key: 'energy-and-climate', title: 'Energy and Climate', about: 'People leading clean energy, climate science and sustainability.', people: L(`
Elon Musk | Tesla, solar and battery energy | USA
Al Gore | Climate campaigner, Nobel Peace Prize | USA
Greta Thunberg | Climate activist | Sweden
Bill Gates | Breakthrough Energy, climate investor | USA
Fatih Birol | Executive director of the International Energy Agency | Turkey
Christiana Figueres | Led the Paris climate agreement talks | Costa Rica
Michael Mann | Climate scientist | USA
James Hansen | Climate scientist, NASA | USA
Katharine Hayhoe | Climate scientist and communicator | Canada
Johan Rockström | Earth system scientist | Sweden
David Attenborough | Natural history broadcaster | UK
Vandana Shiva | Environmental activist | India
Sunita Narain | Environmentalist, Centre for Science and Environment | India
Gautam Adani | Chair of Adani Group, renewable energy | India
Mukesh Ambani | Chair of Reliance, new energy | India
Rob Jackson | Earth system scientist | USA
Jennifer Granholm | Former US Secretary of Energy | USA
Ursula von der Leyen | European Commission president, Green Deal | Germany
Fatima Denton | Climate and development expert | Ghana
Mark Carney | Economist and climate finance leader | Canada
Jigar Shah | Clean energy investor | USA
Varun Sivaram | Clean energy policy expert | USA
Daniel Yergin | Energy historian and author | USA
Vaclav Smil | Energy and environment scientist | Czechia
Hannah Ritchie | Environmental data scientist | UK
Bill McKibben | Environmentalist, 350.org founder | USA
Paul Hawken | Environmentalist, Project Drawdown | USA
Jane Lubchenco | Marine ecologist | USA
Kristalina Georgieva | IMF managing director, climate finance | Bulgaria
`) },
  { key: 'finance-and-investors', title: 'Finance and Investors', about: 'Investors and finance leaders with a worldwide reputation.', people: L(`
Warren Buffett | Chairman of Berkshire Hathaway | USA
Charlie Munger | Vice chairman of Berkshire Hathaway | USA
Ray Dalio | Founder of Bridgewater Associates | USA
George Soros | Investor and philanthropist | Hungary
Jamie Dimon | CEO of JPMorgan Chase | USA
Larry Fink | CEO of BlackRock | USA
Stephen Schwarzman | Co-founder of Blackstone | USA
Carl Icahn | Activist investor | USA
Bill Ackman | Founder of Pershing Square | USA
Michael Burry | Investor, predicted the 2008 housing crash | USA
Peter Lynch | Former manager of the Magellan Fund | USA
John Bogle | Founder of Vanguard, index funds | USA
Benjamin Graham | Father of value investing | UK
Howard Marks | Co-founder of Oaktree Capital | USA
Seth Klarman | Founder of Baupost Group | USA
Cathie Wood | Founder of ARK Invest | USA
Chamath Palihapitiya | Venture investor | Sri Lanka
Marc Andreessen | Co-founder of Andreessen Horowitz | USA
Ben Horowitz | Co-founder of Andreessen Horowitz | UK
Peter Thiel | Venture investor | Germany
Rakesh Jhunjhunwala | Indian stock market investor | India
Radhakishan Damani | Founder of DMart, investor | India
Uday Kotak | Founder of Kotak Mahindra Bank | India
Raghuram Rajan | Economist, former RBI governor | India
Christine Lagarde | President of the European Central Bank | France
Jerome Powell | Chair of the US Federal Reserve | USA
Janet Yellen | Former US Treasury Secretary | USA
Mario Draghi | Former ECB president and Italian prime minister | Italy
Masayoshi Son | Founder of SoftBank, technology investor | Japan
Nassim Nicholas Taleb | Risk analyst and author | Lebanon
`) },
  { key: 'business-icons', title: 'Business Icons', about: 'Business leaders who built large, lasting companies.', people: L(`
Bernard Arnault | Chair of LVMH | France
Amancio Ortega | Founder of Zara and Inditex | Spain
Mukesh Ambani | Chair of Reliance Industries | India
Gautam Adani | Chair of Adani Group | India
Ratan Tata | Former chair of Tata Group | India
Anand Mahindra | Chair of Mahindra Group | India
Azim Premji | Founder of Wipro | India
Kumar Mangalam Birla | Chair of Aditya Birla Group | India
Shiv Nadar | Founder of HCL | India
Lakshmi Mittal | Chair of ArcelorMittal | India
Warren Buffett | Chairman of Berkshire Hathaway | USA
Jack Welch | Former CEO of General Electric | USA
Tim Cook | CEO of Apple | USA
Mary Barra | CEO of General Motors | USA
Indra Nooyi | Former CEO of PepsiCo | India
Jensen Huang | CEO of NVIDIA | USA
Akio Morita | Co-founder of Sony | Japan
Konosuke Matsushita | Founder of Panasonic | Japan
Ingvar Kamprad | Founder of IKEA | Sweden
Howard Schultz | Former CEO of Starbucks | USA
Phil Knight | Co-founder of Nike | USA
Walt Disney | Founder of The Walt Disney Company | USA
Henry Ford | Founder of Ford Motor Company | USA
Sam Walton | Founder of Walmart | USA
Richard Branson | Founder of Virgin Group | UK
Oprah Winfrey | Media owner and entrepreneur | USA
Sara Blakely | Founder of Spanx | USA
Elon Musk | CEO of Tesla and SpaceX | USA
Jeff Bezos | Founder of Amazon | USA
Michael Bloomberg | Founder of Bloomberg LP | USA
`) },
  { key: 'crypto-and-fintech', title: 'Crypto and Fintech', about: 'People who built crypto networks and financial technology.', people: L(`
Satoshi Nakamoto | Pseudonymous creator of Bitcoin | Unknown
Vitalik Buterin | Co-founder of Ethereum | Russia
Changpeng Zhao | Founder of Binance | China
Brian Armstrong | Co-founder and CEO of Coinbase | USA
Michael Saylor | Executive chairman of Strategy, Bitcoin advocate | USA
Charles Hoskinson | Co-founder of Ethereum and founder of Cardano | USA
Gavin Wood | Co-founder of Ethereum and founder of Polkadot | UK
Anatoly Yakovenko | Co-founder of Solana | USA
Chris Larsen | Co-founder of Ripple | USA
Brad Garlinghouse | CEO of Ripple | USA
Jack Dorsey | Block and Bitcoin advocate | USA
Patrick Collison | Co-founder of Stripe | Ireland
Jeremy Allaire | Co-founder of Circle | USA
Hayden Adams | Founder of Uniswap | USA
Cameron Winklevoss | Co-founder of Gemini | USA
Tyler Winklevoss | Co-founder of Gemini | USA
Adam Back | Inventor of Hashcash, Blockstream CEO | UK
Nick Szabo | Computer scientist, smart contracts concept | USA
Hal Finney | Cypherpunk, early Bitcoin contributor | USA
Andreas Antonopoulos | Bitcoin author and educator | Greece
Balaji Srinivasan | Technologist and investor | USA
Sandeep Nailwal | Co-founder of Polygon | India
Nithin Kamath | Founder of Zerodha | India
Kunal Shah | Founder of CRED | India
Vijay Shekhar Sharma | Founder of Paytm | India
Nandan Nilekani | Aadhaar and UPI architect | India
Sam Bankman-Fried | Founder of FTX (convicted of fraud in 2023) | USA
Arthur Hayes | Co-founder of BitMEX | 
Cathie Wood | Investor and crypto advocate | USA
`) },
  { key: 'heads-of-state', title: 'Heads of State', about: 'Current and well-known political leaders.', people: L(`
Narendra Modi | Prime Minister of India | India
Joe Biden | Former President of the United States | USA
Donald Trump | President of the United States | USA
Xi Jinping | President of China | China
Vladimir Putin | President of Russia | Russia
Emmanuel Macron | President of France | France
Olaf Scholz | Former Chancellor of Germany | Germany
Keir Starmer | Prime Minister of the United Kingdom | UK
Justin Trudeau | Former Prime Minister of Canada | Canada
Anthony Albanese | Prime Minister of Australia | Australia
Fumio Kishida | Former Prime Minister of Japan | Japan
Giorgia Meloni | Prime Minister of Italy | Italy
Luiz Inácio Lula da Silva | President of Brazil | Brazil
Recep Tayyip Erdoğan | President of Türkiye | Türkiye
Mohammed bin Salman | Crown Prince of Saudi Arabia | Saudi Arabia
Volodymyr Zelensky | President of Ukraine | Ukraine
Cyril Ramaphosa | President of South Africa | South Africa
Yoon Suk Yeol | Former President of South Korea | South Korea
Joko Widodo | Former President of Indonesia | Indonesia
Pedro Sánchez | Prime Minister of Spain | Spain
Angela Merkel | Former Chancellor of Germany | Germany
Barack Obama | Former President of the United States | USA
Nelson Mandela | Former President of South Africa | South Africa
Mahatma Gandhi | Leader of India's independence movement | India
Shinzo Abe | Former Prime Minister of Japan | Japan
Jawaharlal Nehru | First Prime Minister of India | India
Abraham Lincoln | 16th President of the United States | USA
Winston Churchill | Prime Minister of the United Kingdom in WWII | UK
Margaret Thatcher | Former Prime Minister of the United Kingdom | UK
Mikhail Gorbachev | Last leader of the Soviet Union | Russia
Lee Kuan Yew | Founding Prime Minister of Singapore | Singapore
`) },
  { key: 'philosophers-and-thinkers', title: 'Philosophers and Thinkers', about: 'Philosophers and thinkers whose ideas are still read.', people: L(`
Socrates | Founder of Western philosophy | Greece
Plato | Founder of the Academy, student of Socrates | Greece
Aristotle | Logic, ethics and natural science | Greece
Confucius | Ethics and social philosophy | China
Lao Tzu | Founder of Taoism | China
Buddha | Founder of Buddhism | Nepal
Marcus Aurelius | Stoic emperor, Meditations | Rome
Seneca | Stoic philosopher | Rome
Epictetus | Stoic philosopher | Greece
Immanuel Kant | Critique of Pure Reason, ethics | Germany
Friedrich Nietzsche | Will to power, critique of morality | Germany
Arthur Schopenhauer | Philosophy of the will | Germany
Søren Kierkegaard | Father of existentialism | Denmark
Jean-Paul Sartre | Existentialism | France
Albert Camus | Absurdism | France
Simone de Beauvoir | Feminist philosopher | France
René Descartes | I think, therefore I am | France
Baruch Spinoza | Rationalist philosopher | Netherlands
David Hume | Empiricism | UK
John Locke | Liberalism and empiricism | UK
Thomas Hobbes | Social contract theory | UK
Jean-Jacques Rousseau | Social contract, education | Switzerland
Karl Marx | Critique of political economy | Germany
Adam Smith | Father of modern economics | UK
Bertrand Russell | Logic, analytic philosophy | UK
Ludwig Wittgenstein | Philosophy of language | Austria
Hannah Arendt | Political philosophy | Germany
Chanakya | Author of the Arthashastra | India
Swami Vivekananda | Vedanta philosopher and monk | India
Jiddu Krishnamurti | Philosopher and speaker | India
Osho | Spiritual teacher and speaker | India
`) },
  { key: 'authors-and-writers', title: 'Authors and Writers', about: 'Authors with a worldwide readership.', people: L(`
William Shakespeare | Playwright and poet | UK
J. K. Rowling | Author of Harry Potter | UK
Stephen King | Horror and suspense author | USA
George R. R. Martin | Author of A Song of Ice and Fire | USA
J. R. R. Tolkien | Author of The Lord of the Rings | UK
Agatha Christie | Detective fiction author | UK
Leo Tolstoy | Author of War and Peace | Russia
Fyodor Dostoevsky | Author of Crime and Punishment | Russia
Franz Kafka | Author of The Trial | Czechia
Ernest Hemingway | Author of The Old Man and the Sea | USA
Mark Twain | Author of Tom Sawyer | USA
Charles Dickens | Author of Oliver Twist | UK
Jane Austen | Author of Pride and Prejudice | UK
George Orwell | Author of 1984 | UK
Gabriel García Márquez | Author of One Hundred Years of Solitude | Colombia
Haruki Murakami | Novelist | Japan
Paulo Coelho | Author of The Alchemist | Brazil
Rabindranath Tagore | Poet, Nobel laureate | India
Chetan Bhagat | Novelist | India
Arundhati Roy | Author of The God of Small Things | India
Salman Rushdie | Author of Midnight's Children | India
Amitav Ghosh | Novelist | India
R. K. Narayan | Author of Malgudi Days | India
Premchand | Hindi and Urdu author | India
Yuval Noah Harari | Author of Sapiens | Israel
Malcolm Gladwell | Non-fiction author | UK
Robert Greene | Author of The 48 Laws of Power | USA
Robert Kiyosaki | Author of Rich Dad Poor Dad | USA
Napoleon Hill | Author of Think and Grow Rich | USA
Dale Carnegie | Author of How to Win Friends and Influence People | USA
Stephen Covey | Author of The 7 Habits of Highly Effective People | USA
`) },
  { key: 'sports-legends', title: 'Sports Legends', about: 'Sports stars known across the world.', people: L(`
Lionel Messi | Footballer | Argentina
Cristiano Ronaldo | Footballer | Portugal
Pelé | Footballer, three World Cups | Brazil
Diego Maradona | Footballer | Argentina
Sachin Tendulkar | Cricketer | India
Virat Kohli | Cricketer | India
M. S. Dhoni | Cricketer and former India captain | India
Don Bradman | Cricketer | Australia
Michael Jordan | Basketball player | USA
LeBron James | Basketball player | USA
Kobe Bryant | Basketball player | USA
Usain Bolt | Sprinter | Jamaica
Michael Phelps | Swimmer with the most Olympic gold medals | USA
Serena Williams | Tennis player | USA
Roger Federer | Tennis player | Switzerland
Rafael Nadal | Tennis player | Spain
Novak Djokovic | Tennis player | Serbia
Muhammad Ali | Boxer | USA
Mike Tyson | Boxer | USA
Tiger Woods | Golfer | USA
Lewis Hamilton | Formula One driver | UK
Michael Schumacher | Formula One driver | Germany
Neeraj Chopra | Javelin thrower, Olympic gold | India
P. V. Sindhu | Badminton player | India
Mary Kom | Boxer | India
Milkha Singh | Sprinter | India
Dhyan Chand | Hockey player | India
Viswanathan Anand | Chess grandmaster | India
Magnus Carlsen | Chess grandmaster | Norway
Simone Biles | Gymnast | USA
`) },
  { key: 'film-and-media', title: 'Film and Media', about: 'Directors, actors and media leaders.', people: L(`
Steven Spielberg | Film director | USA
Christopher Nolan | Film director | UK
Martin Scorsese | Film director | USA
James Cameron | Film director | Canada
Quentin Tarantino | Film director | USA
Alfred Hitchcock | Film director | UK
Stanley Kubrick | Film director | USA
Akira Kurosawa | Film director | Japan
Satyajit Ray | Film director | India
S. S. Rajamouli | Film director | India
Amitabh Bachchan | Actor | India
Shah Rukh Khan | Actor | India
Rajinikanth | Actor | India
Aamir Khan | Actor and producer | India
Leonardo DiCaprio | Actor | USA
Tom Hanks | Actor | USA
Robert Downey Jr. | Actor | USA
Meryl Streep | Actress | USA
Morgan Freeman | Actor | USA
Denzel Washington | Actor | USA
Priyanka Chopra | Actress and producer | India
Oprah Winfrey | Media executive and talk show host | USA
Rupert Murdoch | Media owner | Australia
Bob Iger | CEO of Disney | USA
Reed Hastings | Co-founder of Netflix | USA
George Lucas | Creator of Star Wars | USA
Peter Jackson | Director of The Lord of the Rings | New Zealand
Hayao Miyazaki | Animator and director | Japan
Ang Lee | Film director | Taiwan
Bong Joon-ho | Film director | South Korea
`) },
  { key: 'music-icons', title: 'Music Icons', about: 'Musicians and composers known worldwide.', people: L(`
Michael Jackson | Singer | USA
Elvis Presley | Singer | USA
Madonna | Singer | USA
Taylor Swift | Singer and songwriter | USA
Beyoncé | Singer | USA
Bob Dylan | Singer and songwriter, Nobel laureate | USA
Freddie Mercury | Singer of Queen | UK
David Bowie | Singer | UK
Elton John | Singer and pianist | UK
Ed Sheeran | Singer and songwriter | UK
Adele | Singer | UK
Eminem | Rapper | USA
Jay-Z | Rapper and businessman | USA
Drake | Rapper | Canada
Ludwig van Beethoven | Composer | Germany
Wolfgang Amadeus Mozart | Composer | Austria
Johann Sebastian Bach | Composer | Germany
A. R. Rahman | Composer, Oscar winner | India
Lata Mangeshkar | Playback singer | India
Kishore Kumar | Playback singer | India
Mohammed Rafi | Playback singer | India
Ravi Shankar | Sitar player | India
Zakir Hussain | Tabla player | India
Arijit Singh | Playback singer | India
Shreya Ghoshal | Playback singer | India
Hans Zimmer | Film composer | Germany
John Williams | Film composer | USA
Bob Marley | Reggae singer | Jamaica
Ilaiyaraaja | Music composer | India
`) },
  { key: 'inventors-and-engineers', title: 'Inventors and Engineers', about: 'Inventors and engineers who changed daily life.', people: L(`
Thomas Edison | Electric light and phonograph | USA
Nikola Tesla | Alternating current systems | Serbia
Alexander Graham Bell | Telephone | UK
Orville Wright | Co-inventor of the first powered airplane | USA
Wilbur Wright | Co-inventor of the first powered airplane | USA
Guglielmo Marconi | Radio | Italy
Tim Berners-Lee | Inventor of the World Wide Web | UK
Vint Cerf | Co-designer of internet protocols | USA
Robert Kahn | Co-designer of internet protocols | USA
Linus Torvalds | Creator of Linux | Finland
Dennis Ritchie | Creator of the C language | USA
Ken Thompson | Co-creator of Unix | USA
Guido van Rossum | Creator of Python | Netherlands
James Gosling | Creator of Java | Canada
Bjarne Stroustrup | Creator of C++ | Denmark
Brendan Eich | Creator of JavaScript | USA
Grace Hopper | Compiler pioneer | USA
Margaret Hamilton | Apollo flight software lead | USA
Hedy Lamarr | Actress and frequency-hopping inventor | Austria
James Dyson | Inventor of the bagless vacuum cleaner | UK
Elon Musk | Reusable rockets and electric cars | USA
Dean Kamen | Inventor of the Segway | USA
Ray Kurzweil | Inventor and futurist | USA
Mark Dean | Co-inventor of the IBM PC | USA
Ajay Bhatt | Co-inventor of USB | India
Satya Nadella | Cloud computing leader | India
Pranav Mistry | Inventor of SixthSense | India
Anil Kakodkar | Nuclear scientist | India
Mokshagundam Visvesvaraya | Civil engineer | India
Isambard Kingdom Brunel | Civil and mechanical engineer | UK
Leonardo da Vinci | Inventor and artist | Italy
`) },
  { key: 'mathematicians-and-physicists', title: 'Mathematicians and Physicists', about: 'Mathematicians and physicists with major results.', people: L(`
Carl Friedrich Gauss | Number theory and statistics | Germany
Leonhard Euler | Analysis and graph theory | Switzerland
Euclid | Geometry | Greece
Archimedes | Mathematics and physics | Greece
Pythagoras | Geometry | Greece
Bernhard Riemann | Geometry and number theory | Germany
Henri Poincaré | Topology and dynamical systems | France
David Hilbert | Foundations of mathematics | Germany
Kurt Gödel | Incompleteness theorems | Austria
Alan Turing | Computability | UK
John von Neumann | Mathematics and computing | Hungary
Emmy Noether | Abstract algebra, Noether's theorem | Germany
Paul Erdős | Combinatorics and number theory | Hungary
Andrew Wiles | Proved Fermat's Last Theorem | UK
Terence Tao | Analysis and number theory | Australia
Grigori Perelman | Proved the Poincaré conjecture | Russia
Maryam Mirzakhani | Fields Medal, geometry | Iran
Srinivasa Ramanujan | Number theory and series | India
Manjul Bhargava | Fields Medal, number theory | Canada
Shakuntala Devi | Mental calculation | India
Aryabhata | Astronomer and mathematician | India
Brahmagupta | Mathematician and astronomer | India
Paul Dirac | Quantum mechanics | UK
Werner Heisenberg | Uncertainty principle | Germany
Erwin Schrödinger | Wave mechanics | Austria
Enrico Fermi | Nuclear physics | Italy
J. Robert Oppenheimer | Led the Manhattan Project | USA
Murray Gell-Mann | Quarks | USA
Edward Witten | String theory | USA
Satyendra Nath Bose | Bose-Einstein statistics | India
`) },
  { key: 'educators-and-universities', title: 'Educators and Universities', about: 'Educators and leaders of well-known education organisations.', people: L(`
Salman Khan | Founder of Khan Academy | USA
Sebastian Thrun | Co-founder of Udacity | Germany
Andrew Ng | Co-founder of Coursera | USA
Daphne Koller | Co-founder of Coursera | Israel
Anant Agarwal | Founder of edX | India
Alakh Pandey | Founder of Physics Wallah | India
Byju Raveendran | Founder of BYJU'S | India
Maria Montessori | Founder of the Montessori method | Italy
John Dewey | Philosopher and education reformer | USA
Paulo Freire | Author of Pedagogy of the Oppressed | Brazil
Ken Robinson | Education speaker | UK
Angela Duckworth | Author of Grit | USA
Carol Dweck | Author of Mindset | USA
Howard Gardner | Theory of multiple intelligences | USA
Sugata Mitra | Hole in the Wall education experiment | India
Anand Kumar | Founder of Super 30 | India
Rabindranath Tagore | Founder of Visva-Bharati | India
Savitribai Phule | Pioneer of girls' education | India
Sarvepalli Radhakrishnan | Philosopher and educator | India
Lawrence Bacow | Former president of Harvard University | USA
Marc Tessier-Lavigne | Former president of Stanford University | USA
Christina Paxson | President of Brown University | USA
Michael Crow | President of Arizona State University | USA
Sanjay Sarma | Education technology leader | India
Richard Feynman | Famous teacher of physics | USA
Walter Lewin | Physics lecturer | Netherlands
Grant Sanderson | Creator of 3Blue1Brown | USA
Derek Muller | Creator of Veritasium | Australia
Hank Green | Creator of Crash Course | USA
`) },
  { key: 'philanthropists-and-humanitarians', title: 'Philanthropists and Humanitarians', about: 'People known for giving and humanitarian work.', people: L(`
Bill Gates | Co-chair of the Gates Foundation | USA
Melinda French Gates | Philanthropist | USA
Warren Buffett | Giving Pledge supporter | USA
Mark Zuckerberg | Chan Zuckerberg Initiative | USA
Priscilla Chan | Chan Zuckerberg Initiative | USA
Azim Premji | Philanthropist | India
Ratan Tata | Philanthropist | India
Shiv Nadar | Philanthropist | India
Rohini Nilekani | Philanthropist | India
Mother Teresa | Missionary, Nobel Peace Prize | North Macedonia
Malala Yousafzai | Education activist, Nobel Peace Prize | Pakistan
Kailash Satyarthi | Child rights activist, Nobel laureate | India
Muhammad Yunus | Microfinance pioneer, Nobel laureate | Bangladesh
Desmond Tutu | Archbishop and peace campaigner | South Africa
Dalai Lama | Spiritual leader | Tibet
Nelson Mandela | Peace leader | South Africa
Martin Luther King Jr. | Civil rights leader | USA
Mahatma Gandhi | Leader of non-violence | India
Jimmy Carter | Former US president and humanitarian | USA
George Soros | Open Society Foundations | Hungary
Michael Bloomberg | Bloomberg Philanthropies | USA
Jack Ma | Jack Ma Foundation | China
Angelina Jolie | Actress and UN special envoy | USA
Bono | Singer and anti-poverty campaigner | Ireland
Paul Farmer | Partners In Health co-founder | USA
Bunker Roy | Founder of Barefoot College | India
Sudha Murty | Philanthropist and author | India
Dolly Parton | Singer and literacy philanthropist | USA
Oprah Winfrey | Philanthropist | USA
`) }
]
