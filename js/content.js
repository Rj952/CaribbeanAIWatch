/* Caribbean AI Watch - editorial content (sectors, scenarios, safeguards).
   Plain data so it can be edited without touching app logic. */
window.CAW = window.CAW || {};

CAW.SECTORS = [
  { id: "general", name: "General & Government", icon: "GOV", colour: "#071A5C", ink: "#FFD21F",
    where: "Governments are piloting AI in public services, customs and records, but most tools are foreign cloud services. Few Caribbean states have a published AI strategy, and many data protection laws are new or only partly in force.",
    risks: ["Public services built on a single foreign vendor", "Citizen data stored outside the region with no local copy", "Deepfakes and AI scams aimed at elections and ministers", "Staff who can no longer do the task by hand"],
    hold: ["National ID and civil registry", "Land titles and tax records", "Court and police records", "Election and voter rolls"],
    act: ["Publish a national AI policy that names who is accountable", "Require a local, readable backup of every public dataset an AI system touches", "Keep a paper/manual procedure for every AI-assisted service", "Fund the data protection regulator so the law is enforced"] },
  { id: "education", name: "Education", icon: "EDU", colour: "#1740E0", ink: "#FFFFFF",
    where: "Students and teachers already use generative AI daily, often ahead of school policy. Universities are adding AI training, but rural schools face device and bandwidth gaps, and assessment rules are still catching up.",
    risks: ["Learners who cannot think or write without the tool", "Student records and essays uploaded to foreign platforms", "Widening gap between connected and rural schools", "Exams that cannot tell student work from AI work"],
    hold: ["Student records and grades", "SBA / coursework and exam scripts", "Special-needs and counselling notes", "Teacher-made curriculum and lesson banks"],
    act: ["Teach AI literacy AND the skill without AI, side by side", "Adopt a school AI use policy with clear disclosure rules", "Keep lesson banks and records on local, exportable systems", "Design assessment that values process, oral defence and drafts"] },
  { id: "agriculture", name: "Agriculture & Food", icon: "AGR", colour: "#FFAE00", ink: "#050E33",
    where: "AI is arriving through weather apps, drones, pest identification and market-price tools. Small farmers gain the most and are also the least protected: their land, yield and location data is collected by apps owned elsewhere.",
    risks: ["Farm and soil data owned by foreign platforms", "Advice models trained on non-tropical crops and climates", "Food-security planning that fails when the app or signal drops", "Farmers locked into one input supplier's AI"],
    hold: ["Soil, yield and rainfall records", "Farm maps, GPS boundaries and land tenure", "Seed and livestock registers", "Extension officers' local knowledge"],
    act: ["Keep a national farm data registry held in the region", "Train extension officers to check AI advice against local knowledge", "Print seasonal guides as a fallback to apps", "Negotiate data-ownership clauses with agri-tech vendors"] },
  { id: "health", name: "Health & Medicine", icon: "MED", colour: "#D11A2F", ink: "#FFFFFF",
    where: "Hospitals are testing AI for imaging, triage and records, and patients use chatbots for advice. Health data is the most sensitive data a country holds, and the region has already seen health systems hit by cyberattacks.",
    risks: ["Patient records held offshore or in a single cloud", "Diagnostic tools not tested on Caribbean populations", "Clinics that stop when the system is down", "Ransomware against hospitals and ministries"],
    hold: ["Electronic health records", "Lab, imaging and pharmacy data", "Disease surveillance and vaccination registers", "Clinical protocols and drug formularies"],
    act: ["Require tested downtime (paper) procedures in every facility", "Keep health data encrypted, backed up and held in-region", "Validate any AI diagnostic tool on local patients before use", "Name a clinician who signs off every AI-assisted decision"] },
  { id: "tourism", name: "Tourism & Hospitality", icon: "TOU", colour: "#19B4F0", ink: "#050E33",
    where: "Hotels, airlines and tour operators use AI for bookings, pricing, chatbots and marketing. Global travel platforms now sell the Caribbean through AI assistants, so who controls the guest relationship is shifting away from local businesses.",
    risks: ["Bookings that depend on foreign AI platforms and their fees", "Guest passport and payment data exposed in breaches", "AI-written marketing that erases local culture and people", "Small operators invisible to AI travel assistants"],
    hold: ["Guest identity, passport and payment data", "Direct-booking customer lists", "Destination images, stories and cultural content", "Pricing and occupancy history"],
    act: ["Keep a direct-booking channel you own", "Insist on Caribbean people, places and voices in AI-made content", "Train staff to run front desk and reservations offline", "Get small operators listed on the platforms AI assistants read"] },
  { id: "risk", name: "Data Protection & Security", icon: "SEC", colour: "#FFD21F", ink: "#050E33",
    where: "Most Caribbean states now have, or are drafting, data protection laws, but regulators are small and enforcement is early. Cyberattacks on regional governments, utilities and firms show how exposed digital systems are.",
    risks: ["Laws on paper without a funded regulator", "No rule on where citizen data is stored", "Deepfake fraud and AI-powered phishing", "One cable, one cloud, one vendor: single points of failure"],
    hold: ["Encryption keys and admin passwords", "Offline backups of every critical system", "Incident response contact lists", "Records of what data each AI tool receives"],
    act: ["Bring every data protection law fully into force", "Run a yearly 'AI off' drill in each ministry", "Keep backups offline and in-region (3-2-1 rule)", "Share threat information across CARICOM"] }
];

/* "When the AI stops" scenarios. impact[sectorId] = what happens. */
CAW.SCENARIOS = [
  { id: "cutoff", name: "Access is switched off", level: "severe",
    what: "A foreign provider, government or sanction blocks Caribbean access to a major AI service overnight.",
    signs: ["New export or trade rules on AI", "Terms of service that let the vendor suspend a country", "Providers withdrawing from small markets"],
    impact: { general: "Public chatbots, document processing and translation stop. Queues return.", education: "Lessons, marking aids and study tools vanish mid-term.", agriculture: "Pest, weather and price apps go silent in the growing season.", health: "Triage, transcription and imaging support stop; clinicians must work unaided.", tourism: "Booking bots and dynamic pricing fail; guests can't reach you through AI assistants.", risk: "Security tools that rely on AI detection go blind." },
    guard: ["Map every AI tool you depend on and who can switch it off", "Keep a manual procedure for each one", "Use more than one provider, including open models you can run locally", "Store your own data and prompts so you can move"] },
  { id: "outage", name: "Global or regional outage", level: "high",
    what: "A cloud failure, hurricane or cut undersea cable takes AI services offline for hours or days.",
    signs: ["Hurricane season", "Single internet route out of the island", "All services hosted with one cloud"],
    impact: { general: "Online public services freeze.", education: "Online classes and exams halt.", agriculture: "Disaster-response data and early warnings are unreachable when most needed.", health: "Records and e-prescribing are unavailable during an emergency.", tourism: "Check-in, payments and guest messaging stop at full occupancy.", risk: "Monitoring is down while attackers exploit the confusion." },
    guard: ["Offline copies of critical records", "Paper forms and printed contact lists", "Satellite or second-route connectivity for key sites", "Practise a downtime drill twice a year"] },
  { id: "price", name: "Price shock or lock-in", level: "high",
    what: "The provider raises prices sharply or changes terms, and you cannot afford to stay or to leave.",
    signs: ["Free tiers ending", "Proprietary formats you cannot export", "Contracts paid in US dollars with no cap"],
    impact: { general: "Budgets overrun; services are cut.", education: "Schools lose licences; poorer students lose access first.", agriculture: "Small farmers drop the tools and the data inside them.", health: "Clinics choose between AI tools and medicines.", tourism: "Platform commissions eat margins.", risk: "Security subscriptions lapse." },
    guard: ["Negotiate price caps and exit clauses", "Insist on data export in open formats", "Pool regional purchasing through CARICOM/OECS", "Build local capacity with open-source models"] },
  { id: "breach", name: "Data breach or ransomware", level: "severe",
    what: "Data given to an AI system, or the system itself, is stolen, leaked or locked by criminals.",
    signs: ["Staff pasting personal data into public chatbots", "No inventory of what data each tool receives", "Untested backups"],
    impact: { general: "Citizen identities exposed; trust in government falls.", education: "Student records and minors' data leak.", agriculture: "Land and location data used for fraud or theft.", health: "Medical records published or held to ransom.", tourism: "Guest passports and cards stolen; reputation damage.", risk: "Regulator fines and lawsuits under data protection law." },
    guard: ["Never put personal data into public AI tools", "Encrypt data and keep offline backups", "Report breaches as the law requires", "Test restoring from backup, not just making it"] },
  { id: "deepfake", name: "Deepfake and misinformation crisis", level: "high",
    what: "AI-made audio, video or news imitates leaders, banks or doctors and spreads faster than the truth.",
    signs: ["Elections or a disaster approaching", "Voice-note scams on WhatsApp", "No official verification channel"],
    impact: { general: "False announcements cause panic or move votes.", education: "Students and teachers are targeted with fake content.", agriculture: "Fake price or disease alerts trigger losses.", health: "False cures and vaccine scares spread.", tourism: "Fake safety warnings cancel bookings.", risk: "Fraud using cloned voices of executives." },
    guard: ["One verified official channel per institution", "Code-word checks before acting on voice or video requests", "Media literacy in schools and churches", "Rapid public rebuttal plan"] },
  { id: "drift", name: "Silent change or wrong answers", level: "moderate",
    what: "The model is updated, retired or simply wrong for Caribbean conditions, and nobody notices for months.",
    signs: ["Outputs that ignore local law, crops or dialect", "No human review step", "Vendor changes models without notice"],
    impact: { general: "Wrong legal or benefit decisions affect citizens.", education: "Inaccurate content taught as fact.", agriculture: "Advice suited to temperate farms damages tropical crops.", health: "Unsafe clinical suggestions for local populations.", tourism: "Wrong prices, policies or directions given to guests.", risk: "Accountability is unclear when harm happens." },
    guard: ["A named human checks AI output that affects people", "Test tools on local cases before and after updates", "Keep a log of AI-assisted decisions", "Keep local expertise strong enough to spot errors"] }
];

/* Self-check questions (sector-agnostic, answered per sector). */
CAW.CHECKS = [
  "We know every AI tool we use and who supplies it",
  "We could keep working for 7 days if those tools stopped",
  "Our important data has a backup we control, held in the region",
  "Personal data is never pasted into public AI tools",
  "Staff can still do the core task without AI",
  "We have more than one provider, or an open/local option",
  "A named person checks AI output that affects people",
  "We have practised an 'AI off' or downtime drill this year",
  "Our contracts let us export our data and leave",
  "We follow our country's data protection law and know the regulator"
];

/* Data sovereignty principles (Caribbean AI Preparedness Framework, Dr. Rohan Jowallah) */
CAW.SOVEREIGNTY = [
  { t: "Own it", d: "Contracts must say plainly that the data belongs to you, and that the vendor may not use it to train their models without written permission.", ask: "Who owns the data, and the outputs made from it?" },
  { t: "Know where it lives", d: "Every dataset should have a known home: which company, which country, and which laws apply to it.", ask: "In which country is our data stored and processed?" },
  { t: "Hold a copy", d: "Keep a current copy of critical data that you control, held in the region and offline, so a foreign outage or shutdown cannot take it away.", ask: "Can we get a full copy at any time, in an open format?" },
  { t: "Control access", d: "Decide who may read it, including vendors, foreign governments and AI systems, and keep a record of every access.", ask: "Who at your company, or in your government, can access our data?" },
  { t: "Be free to leave", d: "No lock-in: you must be able to export everything and switch provider without losing your history.", ask: "What happens to our data if we end the contract?" },
  { t: "Keep our voice", d: "Caribbean language, culture and knowledge are data too. They should be represented fairly in AI systems and stay under Caribbean control.", ask: "Has your tool been tested on Caribbean language and people?" }
];

CAW.FAQ = [
  { q: "Is the news really never older than 7 days?", a: "Yes. The briefing refreshes automatically three times a day, and any story older than 7 days is removed, both when the news is collected and again in your browser." },
  { q: "Does the plan builder use AI?", a: "No. It runs entirely in your browser with no AI and no account, and your answers never leave your device. That is deliberate: a preparedness plan should not depend on the tools it prepares you to live without. " },
  { q: "Why is only the snapshot free?", a: "The snapshot shows where your gaps are. The full assessment and 5-year plan are the Caribbean AI Preparedness Framework itself, Dr. Rohan Jowallah's intellectual property, and they work best fitted to your sector, your country's laws, your contracts and your budget. After a Strategy Consultation you receive a personal code that opens the rest of the assessment, continuing from your snapshot." },
  { q: "Who is behind Caribbean AI Watch?", a: "Dr. Rohan Jowallah, AI consultant and keynote speaker, author of AI, Pedagogy and Inclusion (2025) and AI-Ready: A Complete Workforce Guide (2026). The Caribbean AI Preparedness Framework is his work." },
  { q: "Can my ministry, school or company use this?", a: "Yes. Individuals and organisations may use the site and the plan builder freely for their own planning. To republish the framework, or to use it in training you deliver, please ask for permission." },
  { q: "How accurate are the country facts?", a: "Each country profile lists its sources, checked in December 2026. Where a law's status could not be confirmed, it is marked 'unconfirmed'. Always check with the relevant ministry or regulator before acting." }
];
