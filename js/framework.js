/* Caribbean AI Preparedness Framework — public edition.
   Framework inspired by Dr. Rohan Jowallah, AI Consultant and Keynote Speaker.
   Only the free readiness snapshot lives here. The full assessment and the 5-year plan
   are delivered through a Strategy Consultation and are not published. */
window.FW = {};

FW.BRAND = {
  framework: "The Caribbean AI Preparedness Framework",
  credit: "Framework inspired by Dr. Rohan Jowallah, AI Consultant and Keynote Speaker",
  copyright: "© 2026 Dr. Rohan Jowallah. The framework, pillars and plan structure are his intellectual property. You may use your own plan freely; please do not republish the framework without permission.",
  consultName: "Strategy Consultation with Dr. Rohan Jowallah",
  /* Set an email address here to turn the consultation buttons into a pre-filled email.
     Left empty, people download their Consultation Brief to send through the contact route shown. */
  contactEmail: "caribbeanaiready@gmail.com",
  contactNote: "Booking details for consultations, keynotes and workshops are coming soon."
};

FW.PROFILES = [
  { id: "individual", name: "Individual professional or educator", sector: "education" },
  { id: "school", name: "School, college or university department", sector: "education" },
  { id: "public", name: "Ministry, government agency or public body", sector: "general" },
  { id: "business", name: "Business or SME", sector: "general" },
  { id: "agri", name: "Farm, fisheries or agricultural organisation", sector: "agriculture" },
  { id: "health", name: "Clinic, hospital or health organisation", sector: "health" },
  { id: "tourism", name: "Hotel, attraction or tourism business", sector: "tourism" },
  { id: "community", name: "NGO, church or community organisation", sector: "general" }
];

FW.COUNTRIES = ["Jamaica","Trinidad and Tobago","Barbados","The Bahamas","Guyana","Suriname","Belize","Haiti","Antigua and Barbuda","Dominica","Grenada","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Montserrat","Dominican Republic","Cayman Islands","Bermuda","British Virgin Islands","Turks and Caicos Islands","Anguilla","Cuba","Caribbean diaspora (outside the region)","Other"];

/* Six pillars = the rows of the free readiness matrix. */
FW.PILLARS = [
  { id: "people", name: "People and Skills", colour: "#1740E0", q: "Our people understand AI, use it well, and can still do the work without it." },
  { id: "sovereignty", name: "Data Sovereignty", colour: "#071A5C", q: "We own our data, know where it is stored, keep a copy we control, and decide who can use it." },
  { id: "continuity", name: "Continuity: the AI-off test", colour: "#C8102E", q: "If our AI tools were switched off tomorrow, we would keep working." },
  { id: "governance", name: "Governance and Human Judgement", colour: "#FFAE00", ink: "#071A5C", q: "We have clear AI rules, a named person accountable, and human judgement on every decision that affects people." },
  { id: "culture", name: "Caribbean Voice, Language and Inclusion", colour: "#19B4F0", ink: "#071A5C", q: "The AI we use respects Caribbean language, culture and people, and works for everyone, including people with disabilities." },
  { id: "infrastructure", name: "Infrastructure and Partnerships", colour: "#050E33", q: "Our devices, connectivity, vendors and partners can support AI safely, and we are not locked in." }
];

FW.LEVELS = ["Not started", "Starting", "Developing", "Established"];
FW.IMPORTANCE = ["Low", "Medium", "High"];

/* What the full assessment includes: names only, no content (delivered after consultation). */
FW.FULL = [
  "Skills assessment and learning plan",
  "Dependency and data sovereignty review",
  "Your 5-year AI preparedness plan, with and without AI",
  "Your first 90 days",
  "Human judgement and review checks",
  "Downloadable plan in Word and PDF"
];
