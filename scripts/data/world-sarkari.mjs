// Sarkari (government) job portals: official recruitment sites of the Indian central and state governments, PSUs, banks, railways, defence and research bodies,
// plus the aggregators that list them. Each group becomes one card of 20+ websites. Official sites are opened as links (most have no feed);
// those that publish a feed are read (kind 'feed'). Reachability is probed by scripts/probe-sarkari.mjs, which writes .scratch/sarkari-probe.json.
const L = (rows) => rows.trim().split('\n').map((r) => { const [name, url, kind = 'link', ref = ''] = r.split('|').map((x) => x.trim()); return { name, url, kind, ref } })

export const SARKARI_GROUPS = [
  { key: 'central-exams', title: 'Central Exams and Commissions', sites: L(`
UPSC | https://upsc.gov.in/
UPSC Online Application | https://upsconline.nic.in/
SSC | https://ssc.gov.in/
SSC Exam Portal | https://ssc.digialm.com/
Employment News | https://www.employmentnews.gov.in/
National Career Service | https://www.ncs.gov.in/
NTA | https://nta.ac.in/
NTA Exams | https://exams.nta.ac.in/
Staff Selection Commission CHSL Info | https://ssc.gov.in/portal/home
Public Enterprises Selection | https://www.pesb.gov.in/
Central Recruitment (DoPT) | https://dopt.gov.in/
Indian Government Jobs Portal | https://www.india.gov.in/
Digital India Jobs | https://www.digitalindia.gov.in/
NIC Recruitment | https://www.nic.in/recruitment/
National Recruitment Agency | https://www.nra.gov.in/
CBSE Recruitment | https://www.cbse.gov.in/
KVS Recruitment | https://kvsangathan.nic.in/
NVS Recruitment | https://navodaya.gov.in/
NCERT Recruitment | https://ncert.nic.in/
UGC Jobs | https://www.ugc.gov.in/
AICTE Recruitment | https://www.aicte-india.org/
Union Public Service Commission Notifications | https://upsc.gov.in/whats-new
CSIR NET | https://csirnet.nta.nic.in/
UGC NET | https://ugcnet.nta.nic.in/
`) },
  { key: 'railways', title: 'Indian Railways (RRB and zones)', sites: L(`
Indian Railways | https://indianrailways.gov.in/
RRB Ahmedabad | https://www.rrbahmedabad.gov.in/
RRB Ajmer | https://www.rrbajmer.gov.in/
RRB Allahabad (Prayagraj) | https://www.rrbald.gov.in/
RRB Bangalore | https://www.rrbbnc.gov.in/
RRB Bhopal | https://www.rrbbhopal.gov.in/
RRB Bhubaneswar | https://www.rrbbbs.gov.in/
RRB Bilaspur | https://www.rrbbilaspur.gov.in/
RRB Chandigarh | https://www.rrbcdg.gov.in/
RRB Chennai | https://www.rrbchennai.gov.in/
RRB Gorakhpur | https://www.rrbgkp.gov.in/
RRB Guwahati | https://www.rrbguwahati.gov.in/
RRB Jammu Srinagar | https://www.rrbjammu.nic.in/
RRB Kolkata | https://www.rrbkolkata.gov.in/
RRB Malda | https://www.rrbmalda.gov.in/
RRB Mumbai | https://www.rrbmumbai.gov.in/
RRB Muzaffarpur | https://www.rrbmuzaffarpur.gov.in/
RRB Patna | https://www.rrbpatna.gov.in/
RRB Ranchi | https://www.rrbranchi.gov.in/
RRB Secunderabad | https://www.rrbsecunderabad.nic.in/
RRB Siliguri | https://www.rrbsiliguri.gov.in/
RRB Thiruvananthapuram | https://www.rrbthiruvananthapuram.gov.in/
RRC Group D Portal | https://www.rrcb.gov.in/
RPF Recruitment | https://rpf.indianrailways.gov.in/
Central Railway | https://cr.indianrailways.gov.in/
Western Railway | https://wr.indianrailways.gov.in/
Northern Railway | https://nr.indianrailways.gov.in/
Southern Railway | https://sr.indianrailways.gov.in/
Eastern Railway | https://er.indianrailways.gov.in/
South Central Railway | https://scr.indianrailways.gov.in/
IRCTC Careers | https://www.irctc.com/
Konkan Railway | https://konkanrailway.com/
RITES | https://www.rites.com/
IRCON | https://www.ircon.org/
RailTel | https://www.railtelindia.com/
Dedicated Freight Corridor | https://dfccil.com/
`) },
  { key: 'banking-insurance', title: 'Banks and Insurance', sites: L(`
IBPS | https://www.ibps.in/
SBI Careers | https://sbi.co.in/web/careers
RBI Opportunities | https://opportunities.rbi.org.in/
NABARD Careers | https://www.nabard.org/
SIDBI Careers | https://www.sidbi.in/
Bank of Baroda Careers | https://www.bankofbaroda.in/career
Punjab National Bank Careers | https://www.pnbindia.in/Recruitments.aspx
Canara Bank Careers | https://canarabank.com/
Union Bank of India Careers | https://www.unionbankofindia.co.in/english/recruitment.aspx
Bank of India Careers | https://bankofindia.co.in/Career
Indian Bank Careers | https://www.indianbank.in/career/
Central Bank of India Careers | https://www.centralbankofindia.co.in/en/recruitments
UCO Bank Careers | https://www.ucobank.com/english/recruitment.aspx
Indian Overseas Bank Careers | https://www.iob.in/
Bank of Maharashtra Careers | https://bankofmaharashtra.in/current_recruitment
Punjab and Sind Bank Careers | https://punjabandsindbank.co.in/content/recruitment
IDBI Bank Careers | https://www.idbibank.in/idbi-bank-careers-current-openings.asp
EXIM Bank Careers | https://www.eximbankindia.in/careers
LIC Careers | https://licindia.in/Bottom-Links/careers
GIC Re Careers | https://www.gicre.in/en/careers
New India Assurance Careers | https://www.newindia.co.in/portal/recruitment
United India Insurance Careers | https://uiic.co.in/
Oriental Insurance Careers | https://orientalinsurance.org.in/web/guest/recruitment
National Insurance Careers | https://nationalinsurance.nic.co.in/en/recruitment
ECGC Careers | https://www.ecgc.in/careers/
India Post Payments Bank Careers | https://www.ippbonline.com/web/ippb/careers
India Post Recruitment | https://www.indiapost.gov.in/
India Post GDS | https://indiapostgdsonline.gov.in/
SEBI Careers | https://www.sebi.gov.in/
IRDAI Careers | https://irdai.gov.in/
PFRDA Careers | https://www.pfrda.org.in/
NHB Careers | https://nhb.org.in/
`) },
  { key: 'state-service-commissions', title: 'State Public Service Commissions', sites: L(`
Andhra Pradesh PSC | https://psc.ap.gov.in/
Arunachal Pradesh PSC | https://appsc.gov.in/
Assam PSC | https://apsc.nic.in/
Bihar PSC | https://www.bpsc.bih.nic.in/
Chhattisgarh PSC | https://psc.cg.gov.in/
Goa PSC | https://gpsc.goa.gov.in/
Gujarat PSC | https://gpsc.gujarat.gov.in/
Haryana PSC | https://hpsc.gov.in/
Himachal Pradesh PSC | https://www.hppsc.hp.gov.in/
Jharkhand PSC | https://www.jpsc.gov.in/
Karnataka PSC | https://kpsc.kar.nic.in/
Kerala PSC | https://www.keralapsc.gov.in/
Madhya Pradesh PSC | https://mppsc.mp.gov.in/
Maharashtra PSC | https://mpsc.gov.in/
Manipur PSC | https://mpscmanipur.gov.in/
Meghalaya PSC | https://mpsc.nic.in/
Mizoram PSC | https://mpsc.mizoram.gov.in/
Nagaland PSC | https://npsc.nagaland.gov.in/
Odisha PSC | https://www.opsc.gov.in/
Punjab PSC | https://ppsc.gov.in/
Rajasthan PSC | https://rpsc.rajasthan.gov.in/
Sikkim PSC | https://spsc.sikkim.gov.in/
Tamil Nadu PSC | https://www.tnpsc.gov.in/
Telangana PSC | https://www.tspsc.gov.in/
Tripura PSC | https://tpsc.tripura.gov.in/
Uttar Pradesh PSC | https://uppsc.up.nic.in/
Uttarakhand PSC | https://psc.uk.gov.in/
West Bengal PSC | https://wbpsc.gov.in/
Jammu and Kashmir PSC | https://jkpsc.nic.in/
Delhi Subordinate Services (DSSSB) | https://dsssb.delhi.gov.in/
Puducherry Recruitment | https://recruitment.py.gov.in/
Chandigarh Recruitment | https://chandigarh.gov.in/
Andaman and Nicobar Recruitment | https://andaman.gov.in/
Ladakh Recruitment | https://ladakh.gov.in/
`) },
  { key: 'state-subordinate-boards', title: 'State Recruitment Boards and Police', sites: L(`
UP Subordinate Service Selection (UPSSSC) | https://upsssc.gov.in/
UP Police Recruitment Board | https://uppbpb.gov.in/
UP Education Service Selection | https://upessc.up.gov.in/
Bihar Staff Selection (BSSC) | https://bssc.bihar.gov.in/
Bihar Police (CSBC) | https://csbc.bihar.gov.in/
Bihar Technical Service Commission | https://btsc.bihar.gov.in/
Rajasthan Staff Selection Board | https://rssb.rajasthan.gov.in/
Rajasthan Police Recruitment | https://police.rajasthan.gov.in/
Rajasthan Recruitment Portal | https://sso.rajasthan.gov.in/
MP Professional Examination Board | https://esb.mp.gov.in/
MP Police Recruitment | https://www.mppolice.gov.in/
Haryana Staff Selection Commission | https://hssc.gov.in/
Haryana Police | https://haryanapolice.gov.in/
Punjab Subordinate Services Selection Board | https://sssb.punjab.gov.in/
Punjab Police Recruitment | https://punjabpolice.gov.in/
Gujarat Subordinate Services (GSSSB) | https://gsssb.gujarat.gov.in/
Gujarat Police Recruitment | https://lrdgujarat2021.in/
Maharashtra Police Recruitment | https://policerecruitment2022.mahait.org/
Karnataka Examinations Authority | https://kea.kar.nic.in/
Karnataka State Police | https://ksp.karnataka.gov.in/
Tamil Nadu Uniformed Services Board | https://www.tnusrb.tn.gov.in/
Tamil Nadu Teachers Recruitment Board | https://trb.tn.gov.in/
Kerala Police | https://keralapolice.gov.in/
Andhra Pradesh Police Recruitment | https://slprb.ap.gov.in/
Telangana Police Recruitment | https://www.tslprb.in/
West Bengal Police Recruitment | https://wbpolice.gov.in/
West Bengal Staff Selection | https://westbengalssc.com/
Odisha Subordinate Staff Selection | https://www.osssc.gov.in/
Odisha Police Recruitment | https://odishapolice.gov.in/
Jharkhand Staff Selection | https://www.jssc.nic.in/
Chhattisgarh Vyapam | https://vyapam.cgstate.gov.in/
Uttarakhand Subordinate Services | https://sssc.uk.gov.in/
Himachal Subordinate Selection | https://hpsssb.hp.gov.in/
Assam Direct Recruitment Board | https://slprbassam.in/
Delhi Police Recruitment | https://delhipolice.gov.in/
J&K Services Selection Board | https://jkssb.nic.in/
`) },
  { key: 'psu-and-maharatna', title: 'Public Sector Companies (PSU)', sites: L(`
ONGC Careers | https://ongcindia.com/web/eng/career
NTPC Careers | https://careers.ntpc.co.in/
Coal India Careers | https://www.coalindia.in/en-us/careers.aspx
Indian Oil Careers | https://iocl.com/latest-job-opening
BPCL Careers | https://www.bharatpetroleum.in/careers/current-openings.aspx
HPCL Careers | https://hindustanpetroleum.com/jobopenings
GAIL Careers | https://gailonline.com/
Power Grid Careers | https://www.powergrid.in/en/job-opportunities
SAIL Careers | https://sailcareers.com/
BHEL Careers | https://careers.bhel.in/
HAL Careers | https://hal-india.co.in/Careers/M__98
BEL Careers | https://bel-india.in/careers/
NHPC Careers | https://www.nhpcindia.com/
NMDC Careers | https://www.nmdc.co.in/careers/
Oil India Careers | https://www.oil-india.com/Career.aspx
NLC India Careers | https://www.nlcindia.in/
SJVN Careers | https://sjvn.nic.in/
REC Careers | https://recindia.nic.in/careers
PFC Careers | https://www.pfcindia.com/Home/VacancyDetails
Mazagon Dock Careers | https://mazagondock.in/Career
Cochin Shipyard Careers | https://cochinshipyard.in/Careers
Garden Reach Shipbuilders | https://grse.in/career
Hindustan Copper Careers | https://www.hindustancopper.com/
NALCO Careers | https://nalcoindia.com/careers/
MOIL Careers | https://www.moil.nic.in/
Bharat Dynamics Careers | https://bdl-india.in/careers
Mishra Dhatu Nigam | https://midhani-india.in/
Engineers India Careers | https://engineersindia.com/careers
NBCC Careers | https://www.nbccindia.in/
National Fertilizers Careers | https://www.nfl.co.in/
RCF Careers | https://www.rcfltd.com/careers
Container Corporation Careers | https://concorindia.co.in/careers
AAI Careers | https://www.aai.aero/en/careers/recruitment
Air India Careers | https://www.airindia.com/in/en/careers.html
Shipping Corporation Careers | https://www.shipindia.com/
BSNL Careers | https://www.bsnl.co.in/opencms/bsnl/BSNL/about_us/recruitment.html
MTNL Careers | https://www.mtnl.in/
ECIL Careers | https://www.ecil.co.in/jobs.php
ITI Limited Careers | https://itiltd-india.com/careers
`) },
  { key: 'defence-and-paramilitary', title: 'Defence and Paramilitary', sites: L(`
Join Indian Army | https://joinindianarmy.nic.in/
Join Indian Navy | https://www.joinindiannavy.gov.in/
Join Indian Air Force | https://indianairforce.nic.in/
Agniveer Air Force | https://agnipathvayu.cdac.in/
Indian Coast Guard | https://joinindiancoastguard.cdac.in/
DRDO Recruitment | https://www.drdo.gov.in/
DRDO RAC | https://rac.gov.in/
BSF Recruitment | https://rectt.bsf.gov.in/
CRPF Recruitment | https://crpf.gov.in/recruitment.htm
CISF Recruitment | https://www.cisfrecruitment.in/
ITBP Recruitment | https://recruitment.itbpolice.nic.in/
SSB Recruitment | https://ssbrectt.gov.in/
Assam Rifles Recruitment | https://assamrifles.gov.in/
NSG Recruitment | https://nsg.gov.in/
NDA UPSC | https://upsc.gov.in/
Ordnance Factory Board | https://ddpdoo.gov.in/
Indian Army Civilian | https://indianarmy.nic.in/
Territorial Army | https://indianarmy.nic.in/Site/FormTemplete/frmTemplete1C.aspx
Military Engineer Services | https://mes.gov.in/
Border Roads Organisation | https://bro.gov.in/
Armed Forces Medical Services | https://amcsscentre.gov.in/
Naval Dockyard Apprentices | https://dasapprentice.in/
Indian Army Education Corps | https://indianarmy.nic.in/Site/FormTemplete/frmTempSimple.aspx
National Defence Academy | https://nda.nic.in/
Indian Military Academy | https://joinindianarmy.nic.in/Authentication.aspx
`) },
  { key: 'research-education-health', title: 'Research, Education and Health Bodies', sites: L(`
ISRO Careers | https://www.isro.gov.in/Careers.html
ISRO Centralised Recruitment | https://www.isro.gov.in/
CSIR Recruitment | https://www.csir.res.in/
ICMR Recruitment | https://www.icmr.gov.in/
ICAR Recruitment | https://www.icar.org.in/
ASRB Recruitment | https://www.asrb.org.in/
AIIMS Delhi Recruitment | https://www.aiims.edu/
AIIMS Recruitment Portal | https://www.aiimsexams.ac.in/
PGIMER Recruitment | https://pgimer.edu.in/
NIMHANS Recruitment | https://nimhans.ac.in/
JIPMER Recruitment | https://jipmer.edu.in/
IIT Recruitment Portal | https://www.iitd.ac.in/
IIT Bombay Jobs | https://www.iitb.ac.in/
IIT Madras Jobs | https://www.iitm.ac.in/
IISc Bangalore Jobs | https://iisc.ac.in/
IISER Recruitment | https://www.iiserpune.ac.in/
NIT Recruitment | https://www.nitt.edu/
IIM Recruitment | https://www.iima.ac.in/
BARC Recruitment | https://barc.gov.in/
Department of Atomic Energy | https://dae.gov.in/
NPCIL Careers | https://npcilcareers.co.in/
TIFR Recruitment | https://www.tifr.res.in/
ISI Recruitment | https://www.isical.ac.in/
IGNOU Recruitment | https://www.ignou.ac.in/
Delhi University Recruitment | https://www.du.ac.in/
JNU Recruitment | https://www.jnu.ac.in/
BHU Recruitment | https://www.bhu.ac.in/
Aligarh Muslim University | https://www.amu.ac.in/
ESIC Recruitment | https://www.esic.gov.in/recruitments
EPFO Recruitment | https://www.epfindia.gov.in/
NHM Recruitment | https://nhm.gov.in/
Indian Council of Social Science | https://icssr.org/
Survey of India | https://surveyofindia.gov.in/
Indian Meteorological Department | https://mausam.imd.gov.in/
Geological Survey of India | https://www.gsi.gov.in/
Wildlife Institute of India | https://wii.gov.in/
National Informatics Centre | https://www.nic.in/
C-DAC Careers | https://www.cdac.in/index.aspx?id=careers
STPI Careers | https://www.stpi.in/
`) },
  { key: 'government-job-aggregators', title: 'Government Job Aggregators', sites: L(`
FreeJobAlert | https://www.freejobalert.com/ | feed | https://www.freejobalert.com/feed/
Sarkari Result | https://www.sarkariresult.com/ | feed | https://www.sarkariresult.com/feed/
Sarkari Naukri | https://www.sarkarinaukri.com/
Rojgar Result | https://www.rojgarresult.com/
Govt Job Guru | https://www.govtjobguru.in/
Jagran Josh Government Jobs | https://www.jagranjosh.com/
Adda247 Government Jobs | https://www.adda247.com/jobs/
Testbook Government Jobs | https://testbook.com/
Oliveboard | https://www.oliveboard.in/blog/
Careers360 | https://www.careers360.com/
Indian Express Jobs | https://www.indianexpress.com/about/jobs/
Hindustan Times Jobs | https://www.hindustantimes.com/education/jobs
Sarkari Exam | https://www.sarkariexam.com/
Sarkari Job Find | https://www.sarkarijobfind.com/
Latest Jobs India | https://www.latestjobsindia.com/
Naukri Government Jobs | https://www.naukri.com/government-jobs
Employment Samachar | https://www.employmentsamachar.in/
Rozgar Samachar | https://www.rozgarsamachar.gov.in/
Recruitment India | https://www.recruitmentindia.in/
Sarkari Job News | https://www.sarkarijobnews.com/
Bharat Sarkari Naukri | https://www.bharatsarkarinaukri.com/
Naukri Day | https://www.naukriday.com/
Govt Jobs Alert | https://www.govtjobsalert.in/
Job Alert Today | https://www.jobalerttoday.com/
Result Bharat | https://www.resultbharat.com/
All Govt Jobs | https://www.allgovernmentjobs.in/
Mahasarkar Result | https://www.mahasarkarresult.com/
Sarkari Prep | https://www.sarkariprep.in/
Naukri Sarkari | https://www.naukri.com/sarkari-jobs
`) }
]
