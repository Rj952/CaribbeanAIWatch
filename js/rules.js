/* Caribbean AI Watch - World rules tracker. Reviewed 15 December 2026. */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CHIP = { gap: "Gap", part: "Partial", ok: "In place" };

  const TOPICS = [
    { t: "Fake intimate images and deepfakes",
      us: "TAKE IT DOWN Act (2025) makes sharing non-consensual intimate images, including AI fakes, a federal crime. Since May 2026 platforms must remove them within 48 hours of a request.",
      uk: "Sharing them is a crime under the Online Safety Act. Since February 2026, creating or requesting a sexual deepfake of an adult is also a crime.",
      eu: "The AI Act requires deepfakes to be labelled as AI-made. Platform duties fall under the Digital Services Act.",
      cb: "part", cbText: "Jamaica's 2026 Cybercrimes amendment covers generated intimate images. Most other countries have no specific law and no fast-removal duty.",
      need: "A regional model law making AI intimate images a crime, with a 48-hour takedown duty on platforms." },
    { t: "Children's online safety",
      us: "Children's privacy law (COPPA) limits data collection from under-13s. Wider child safety rules are mostly state by state.",
      uk: "The Online Safety Act child-safety duties, including age checks for harmful content, apply from July 2025.",
      eu: "The Digital Services Act bans ads targeted at minors and requires large platforms to protect them.",
      cb: "gap", cbText: "No platform duties to protect Caribbean children online.",
      need: "Age-appropriate design rules and a duty of care for platforms serving Caribbean children." },
    { t: "AI companion chatbots",
      us: "California SB 243, in effect since January 2026, requires AI disclosure, break reminders every 3 hours for known minors and suicide-response protocols.",
      uk: "Covered where chatbots share user content or act as search, under the Online Safety Act.",
      eu: "The AI Act requires chatbots to tell people they are talking to an AI.",
      cb: "gap", cbText: "No rules on AI companions.",
      need: "Disclosure, age limits and crisis-response rules for companion apps." },
    { t: "Labelling AI-made content",
      us: "No general federal labelling law.",
      uk: "No general labelling law.",
      eu: "AI Act Article 50: people must be told when content is AI-generated or manipulated. Deployer duties apply from August 2026, and machine-readable marking for most tools from December 2026.",
      cb: "gap", cbText: "No labelling rules.",
      need: "Labelling rules for AI-made political ads and news, at minimum." },
    { t: "Voice-clone scam calls",
      us: "Since February 2024, the FCC treats AI-generated voices in robocalls as illegal without consent.",
      uk: "Ofcom and the telecoms industry block spoofed numbers; fraud is covered by general law.",
      eu: "Covered by general fraud and consumer law.",
      cb: "gap", cbText: "Telecom regulators have not acted on AI voice calls.",
      need: "Telecom rules on AI voices and caller ID, with public warnings." },
    { t: "High-risk AI (jobs, credit, policing, schools)",
      us: "NIST AI Risk Management Framework (voluntary). A December 2025 executive order seeks to challenge state AI laws.",
      uk: "Existing regulators apply AI principles in their sectors; no single AI law.",
      eu: "The AI Act requires strict checks, but high-risk rules were delayed to December 2027 and August 2028.",
      cb: "gap", cbText: "Governments, banks and schools buy AI tools with no required checks.",
      need: "A public-sector AI buying checklist and impact assessments for high-risk uses." },
    { t: "Quantum-safe encryption",
      us: "NIST published the first post-quantum encryption standards in August 2024.",
      uk: "The National Cyber Security Centre has set migration milestones, with full migration by 2035.",
      eu: "A coordinated EU roadmap asks member states to begin migrating critical systems.",
      cb: "part", cbText: "A CARICOM Cyber Resilience Strategy 2030 is being drafted. There is no post-quantum timetable yet.",
      need: "A regional post-quantum timetable for banks, telecoms and government." },
    { t: "Data protection",
      us: "No single federal privacy law; rules are by state and sector.",
      uk: "UK GDPR, amended by the Data (Use and Access) Act 2025.",
      eu: "GDPR, the global benchmark.",
      cb: "part", cbText: "Jamaica and Barbados have modern laws in force. Trinidad and Tobago, Guyana and The Bahamas are only partly there.",
      need: "Modern data laws fully in force everywhere, with funded regulators." },
  ];

  const col = (k, label, txt) => `<div class="rl-cell ${k}"><p class="rl-who">${label}</p><p>${esc(txt)}</p></div>`;
  document.getElementById("rl-list").innerHTML = TOPICS.map((x, i) => `
    <article class="rl-row" aria-labelledby="rl-t${i}">
      <header class="rl-row-head"><h3 id="rl-t${i}">${esc(x.t)}</h3><span class="rl-chip ${x.cb}">Caribbean: ${CHIP[x.cb]}</span></header>
      <div class="rl-cells">
        ${col("us", "USA", x.us)}${col("uk", "United Kingdom", x.uk)}${col("eu", "European Union", x.eu)}
        ${col("cb", "Caribbean today", x.cbText)}
      </div>
      <p class="rl-need"><b>What we need:</b> ${esc(x.need)}</p>
    </article>`).join("");

  const email = window.FW && FW.BRAND && FW.BRAND.contactEmail;
  if (email) document.getElementById("rl-mail").href = `mailto:${email}?subject=${encodeURIComponent("World rules tracker update")}`;
})();
