/* Caribbean AI Watch - AI hotspot map.
   Colours each country from this week's trusted headlines (world + Caribbean):
   red = danger happening now, yellow = potential danger arising, green = precautionary action.
   A news signal, not an official rating. No frameworks, no tracking. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY = 86400000;

  // name, matcher, lat, lon, caribbean?
  const PLACES = [
    ["United States", /\b(US|U\.S\.|USA|United States|American?s?|Washington|Trump|Congress|Senate|Pentagon|White House|Wall Street|Silicon Valley|Texas|California|federal)\b/, 39, -98],
    ["Canada", /\b(Canada|Canadian|Ottawa|Toronto)\b/, 57, -101],
    ["Mexico", /\b(Mexico|Mexican)\b/, 23, -102],
    ["Brazil", /\b(Brazil|Brazilian)\b/, -10, -52],
    ["Argentina", /\b(Argentina|Argentine)\b/, -35, -65],
    ["Chile", /\b(Chile|Chilean)\b/, -33, -71],
    ["Colombia", /\b(Colombia|Colombian)\b/, 4, -73],
    ["Venezuela", /\b(Venezuela|Venezuelan)\b/, 7, -66],
    ["Peru", /\b(Peru|Peruvian)\b/, -9, -75],
    ["United Kingdom", /\b(UK|U\.K\.|Britain|British|England|English|London|Scotland|Wales|MI6|MI5|NHS|Ofcom|Starmer)\b/, 54, -2],
    ["Ireland", /\b(Ireland|Irish|Dublin)\b/, 53, -8],
    ["European Union", /\b(EU|European Union|Brussels|European Commission|Europe|European)\b/, 49.5, 14],
    ["France", /\b(France|French|Paris|Macron)\b/, 46.5, 2.5],
    ["Germany", /\b(Germany|German|Berlin)\b/, 51.5, 10],
    ["Netherlands", /\b(Netherlands|Dutch|Amsterdam)\b/, 52.3, 5.3],
    ["Spain", /\b(Spain|Spanish|Madrid)\b/, 40, -4],
    ["Italy", /\b(Italy|Italian|Rome)\b/, 42.8, 12.5],
    ["Greece", /\b(Greece|Greek|Athens)\b/, 39, 22],
    ["Poland", /\b(Poland|Polish|Warsaw)\b/, 52, 19],
    ["Sweden", /\b(Sweden|Swedish)\b/, 62, 15],
    ["Ukraine", /\b(Ukraine|Ukrainian|Ukrainians|Kyiv)\b/, 49, 32],
    ["Russia", /\b(Russia|Russian|Moscow|Kremlin|Putin)\b/, 58, 60],
    ["Turkey", /\b(Turkey|Turkish|Türkiye|Ankara)\b/, 39, 35],
    ["Israel", /\b(Israel|Israeli)\b/, 31.5, 35],
    ["Iran", /\b(Iran|Iranian|Tehran)\b/, 32, 53],
    ["Saudi Arabia", /\b(Saudi|Riyadh)\b/, 24, 45],
    ["United Arab Emirates", /\b(UAE|Emirates|Dubai|Abu Dhabi)\b/, 24, 54],
    ["Egypt", /\b(Egypt|Egyptian|Cairo)\b/, 26.8, 30],
    ["Nigeria", /\b(Nigeria|Nigerian|Lagos|Abuja)\b/, 9, 8],
    ["Ghana", /\b(Ghana|Ghanaian)\b/, 7.9, -1],
    ["Kenya", /\b(Kenya|Kenyan|Nairobi)\b/, 0, 38],
    ["Ethiopia", /\b(Ethiopia|Ethiopian)\b/, 9, 40],
    ["South Africa", /\b(South Africa|South African)\b/, -29, 24],
    ["Africa", /\b(Africa|African Union)\b(?! (Caribbean|American))/, 2, 20],
    ["India", /\b(India|Indian|Delhi|Mumbai|Modi)\b/, 22, 79],
    ["Pakistan", /\b(Pakistan|Pakistani)\b/, 30, 70],
    ["Bangladesh", /\b(Bangladesh)\b/, 23.7, 90],
    ["China", /\b(China|Chinese|Beijing|Xi|Huawei|DeepSeek|Alibaba|Shanghai)\b/, 35, 104],
    ["Taiwan", /\b(Taiwan|Taiwanese|TSMC)\b/, 23.7, 121],
    ["Japan", /\b(Japan|Japanese|Tokyo)\b/, 36, 138],
    ["South Korea", /\b(South Korea|Korean|Seoul|Samsung)\b/, 36, 128],
    ["North Korea", /\b(North Korea|Pyongyang)\b/, 40, 127],
    ["Singapore", /\b(Singapore)\b/, 1.35, 103.8],
    ["Indonesia", /\b(Indonesia|Indonesian|Jakarta)\b/, -2, 118],
    ["Philippines", /\b(Philippines|Filipino|Manila)\b/, 12, 122],
    ["Vietnam", /\b(Vietnam|Vietnamese)\b/, 16, 107],
    ["Australia", /\b(Australia|Australian|Canberra|Sydney)\b/, -25, 134],
    ["New Zealand", /\b(New Zealand)\b/, -41, 174],
    // Caribbean
    ["Jamaica", /\b(Jamaica|Jamaican|Kingston)\b/, 18.1, -77.3, 1],
    ["Trinidad and Tobago", /\b(Trinidad|Tobago|Port of Spain)\b/, 10.5, -61.3, 1],
    ["Barbados", /\b(Barbados|Bajan|Bridgetown)\b/, 13.2, -59.55, 1],
    ["The Bahamas", /\b(Bahamas|Bahamian|Nassau)\b/, 24.5, -77.5, 1],
    ["Guyana", /\b(Guyana|Guyanese|Georgetown)\b/, 5, -59, 1],
    ["Suriname", /\b(Suriname|Surinamese)\b/, 4, -56, 1],
    ["Belize", /\b(Belize|Belizean)\b/, 17.2, -88.7, 1],
    ["Haiti", /\b(Haiti|Haitian)\b/, 19, -72.5, 1],
    ["Dominican Republic", /\b(Dominican Republic|Santo Domingo)\b/, 18.8, -70.2, 1],
    ["Cuba", /\b(Cuba|Cuban|Havana)\b/, 21.7, -79.5, 1],
    ["Puerto Rico", /\b(Puerto Ric\w+)\b/, 18.2, -66.5, 1],
    ["Saint Lucia", /\b(Saint Lucia|St\.? Lucia)\b/, 13.9, -61, 1],
    ["Grenada", /\b(Grenada|Grenadian)\b/, 12.1, -61.7, 1],
    ["St Vincent and the Grenadines", /\b(St\.? Vincent|Saint Vincent|SVG)\b/, 13.2, -61.2, 1],
    ["Antigua and Barbuda", /\b(Antigua|Barbuda)\b/, 17.1, -61.8, 1],
    ["Dominica", /\bDominica\b(?!n)/, 15.4, -61.35, 1],
    ["St Kitts and Nevis", /\b(St\.? Kitts|Saint Kitts|Nevis)\b/, 17.3, -62.7, 1],
    ["Cayman Islands", /\b(Cayman)\b/, 19.3, -81.2, 1],
    ["Bermuda", /\b(Bermuda)\b/, 32.3, -64.8, 1],
    ["Turks and Caicos", /\b(Turks and Caicos)\b/, 21.7, -71.8, 1],
  ];

  const DANGER = /\b(attacks?|attacked|hack(s|ed|ers|ing)?|breach(es|ed)?|stolen|theft|scams?|scammers?|fraud|deepfakes?|ransomware|weapons?|drones?|bombs?|catastroph\w*|outages?|offline|killed|deaths?|harm(ed|s)?|abuse|cyberattacks?|leak(s|ed)?|espionage|spying|exploited)\b/i;
  const CONCERN = /\b(warns?|warning|risks?|risky|riskier|fears?|concerns?|threats?|danger\w*|probe|investigat\w*|bubble|layoffs?|job losses|misinformation|disinformation|backlash|crisis|peril|slipping|anger|sell-?off|tumble|slides?|plunge|lawsuit|sued|surveillance|controversy|alarm)\b/i;
  const PRECAUTION = /\b(laws?|regulat\w*|safeguards?|protect\w*|bans?|banned|policy|policies|strategy|framework|bill|act|guidelines?|standards?|summit|training|literacy|review|oversight|rules?|treaty|agreement|task ?force|defen[cs]es?|security review|establish\w*|launch\w*|national ai)\b/i;

  const LEVELS = {
    red: { name: "Danger", word: "Danger now", colour: "#FF3B52", ink: "#FFFFFF", text: "AI harm is happening: attacks, breaches, scams or misuse reported this week." },
    amber: { name: "Potential danger", word: "Potential danger arising", colour: "#FFD21F", ink: "#050E33", text: "Warning signs: risks, investigations or concerns are being raised." },
    green: { name: "Precaution", word: "Precautionary action", colour: "#2FD47F", ink: "#050E33", text: "Protective steps: new laws, safeguards, reviews or training." },
  };

  function fresh(items) {
    const now = Date.now();
    return (items || []).filter((i) => { const t = Date.parse(i.published); return t && now - t <= 7 * DAY && t - now < DAY; });
  }
  function kind(title) {
    if (DANGER.test(title)) return "d";
    if (CONCERN.test(title)) return "c";
    if (PRECAUTION.test(title)) return "p";
    return "";
  }
  function compute(news) {
    const stories = [...fresh(news.global).map((s) => ({ ...s, scope: "world" })), ...fresh(news.items).map((s) => ({ ...s, scope: "carib" }))];
    const seen = new Set();
    const out = [];
    for (const [name, rx, lat, lon, carib] of PLACES) {
      const hits = stories.filter((s) => rx.test(s.title) && !seen.has(name + s.title)).map((s) => { seen.add(name + s.title); return { ...s, k: kind(s.title) }; });
      const d = hits.filter((h) => h.k === "d").length, c = hits.filter((h) => h.k === "c").length, p = hits.filter((h) => h.k === "p").length;
      let level = null;
      if (d >= 2 || (d >= 1 && d + c >= 2)) level = "red";
      else if (d === 1 || c >= 1) level = "amber";
      else if (p >= 1) level = "green";
      if (!level) continue;
      const order = { d: 0, c: 1, p: 2, "": 3 };
      hits.sort((a, b) => order[a.k] - order[b.k] || Date.parse(b.published) - Date.parse(a.published));
      out.push({ name, lat, lon, carib: !!carib, level, d, c, p, hits });
    }
    const rank = { red: 0, amber: 1, green: 2 };
    return out.sort((a, b) => rank[a.level] - rank[b.level] || (b.d * 3 + b.c * 2 + b.p) - (a.d * 3 + a.c * 2 + a.p));
  }

  const M = window.WORLD_MAP;
  const xy = (lat, lon) => [((lon + 180) / 360) * M.w, ((M.top - lat) / (M.top - M.bottom)) * M.h];
  const VIEWS = { world: [0, 0, M.w, M.h], carib: (() => { const [x1, y1] = xy(29, -92); const [x2, y2] = xy(2, -53); return [x1, y1, x2 - x1, y2 - y1]; })() };
  let view = "world", spots = [], selected = null;

  function shape(level, x, y, r) {
    const f = (n) => n.toFixed(2);
    if (level === "red") { const h = r * 1.25; return `<path d="M${f(x)} ${f(y - h)} L${f(x + h)} ${f(y + h * 0.78)} L${f(x - h)} ${f(y + h * 0.78)}Z"/>`; }
    if (level === "amber") { const h = r * 1.2; return `<path d="M${f(x)} ${f(y - h)} L${f(x + h)} ${f(y)} L${f(x)} ${f(y + h)} L${f(x - h)} ${f(y)}Z"/>`; }
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
  }
  function draw() {
    const box = $("#hot-map"); if (!box) return;
    const vb = VIEWS[view], k = vb[2] / M.w;
    const r = Math.max(2.2, (matchMedia("(max-width: 700px)").matches ? 13 : 9) * k);
    const list = view === "carib" ? spots.filter((s) => s.carib) : spots;
    const marks = [...list].reverse().map((s) => {
      const [x, y] = xy(s.lat, s.lon), L = LEVELS[s.level];
      return `<g class="spot ${s.level}${selected === s.name ? " sel" : ""}" tabindex="0" role="button" data-n="${esc(s.name)}" aria-label="${esc(s.name)}: ${L.word}. ${s.hits.length} stories." style="--c:${L.colour}">
        ${s.level === "red" ? `<circle class="pulse" cx="${x}" cy="${y}" r="${r * 1.6}"/>` : ""}
        <g class="mk">${shape(s.level, x, y, r)}</g>
        ${view === "carib" ? `<text x="${x + r * 1.7}" y="${y + r * 0.5}" font-size="${(r * 1.5).toFixed(1)}">${esc(s.name)}</text>` : ""}</g>`;
    }).join("");
    box.innerHTML = `<svg viewBox="${vb.map((v) => v.toFixed(1)).join(" ")}" role="group" aria-label="AI hotspot map, ${view === "carib" ? "Caribbean" : "world"} view">
      <path class="land" d="${M.land}"/>${marks}</svg>`;
  }
  function detail(name) {
    selected = name; draw();
    const s = spots.find((x) => x.name === name), out = $("#hot-detail");
    if (!s) { out.innerHTML = `<p class="hot-hint">Select a country on the map or in the list to see why it has that colour.</p>`; return; }
    const L = LEVELS[s.level];
    const tag = { d: "Harm", c: "Warning", p: "Precaution", "": "News" };
    out.innerHTML = `<p class="hot-badge" style="--c:${L.colour};--tc:${L.ink}">${L.word}</p>
      <h3>${esc(s.name)}</h3><p class="hot-why">${esc(L.text)}</p>
      <ul class="hot-heads">${s.hits.slice(0, 5).map((h) => `<li><span class="k k-${h.k || "n"}">${tag[h.k]}</span><a href="${esc(h.link)}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a> <span class="o">${esc(h.source)}</span></li>`).join("")}</ul>
      ${s.hits.length > 5 ? `<p class="hot-more">+ ${s.hits.length - 5} more ${s.hits.length - 5 === 1 ? "story" : "stories"} this week</p>` : ""}`;
  }
  function list() {
    const box = $("#hot-list"); if (!box) return;
    box.innerHTML = ["red", "amber", "green"].map((lv) => {
      const g = spots.filter((s) => s.level === lv), L = LEVELS[lv];
      return `<div class="hot-group" style="--c:${L.colour}"><h3><span class="sym ${lv}" aria-hidden="true"></span>${L.word} <span class="n">${g.length}</span></h3>
        ${g.length ? `<ul>${g.map((s) => `<li><button type="button" data-n="${esc(s.name)}">${esc(s.name)}${s.carib ? ' <span class="cb">Caribbean</span>' : ""}</button></li>`).join("")}</ul>` : `<p class="none">None this week.</p>`}</div>`;
    }).join("");
    const red = spots.filter((s) => s.level === "red").length, am = spots.filter((s) => s.level === "amber").length, gr = spots.filter((s) => s.level === "green").length;
    const cb = spots.filter((s) => s.carib);
    $("#hot-meta").textContent = spots.length ? `${red} red · ${am} yellow · ${gr} green · ${cb.length} Caribbean ${cb.length === 1 ? "country" : "countries"} on the map` : "";
  }
  function render(news) {
    if (!M || !$("#hot-map")) return;
    spots = compute(news || { items: [], global: [] });
    list(); draw();
    detail(selected && spots.some((s) => s.name === selected) ? selected : (spots.find((s) => s.carib) || spots[0] || {}).name);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#hotspots [data-n]"); if (b) { detail(b.dataset.n); if (b.tagName === "BUTTON" && matchMedia("(max-width: 900px)").matches) $("#hot-detail").scrollIntoView({ behavior: "smooth", block: "nearest" }); }
    const v = e.target.closest("#hotspots [data-view]");
    if (v) { view = v.dataset.view; document.querySelectorAll("#hotspots [data-view]").forEach((x) => x.setAttribute("aria-pressed", x === v)); draw(); }
  });
  document.addEventListener("keydown", (e) => {
    const g = e.target.closest && e.target.closest("#hot-map [data-n]");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); detail(g.dataset.n); const again = document.querySelector(`#hot-map [data-n="${CSS.escape(g.dataset.n)}"]`); if (again) again.focus(); }
  });
  window.CAW_HOTSPOTS = { render, compute, LEVELS };
})();
