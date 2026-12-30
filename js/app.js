/* Caribbean AI Watch - app logic. No frameworks, no tracking. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY = 86400000;
  const MAX_AGE = 7;
  const SECT = Object.fromEntries(CAW.SECTORS.map((s) => [s.id, s]));
  const COUNTRIES = (window.COUNTRY_DATA && COUNTRY_DATA.countries) || [];
  let NEWS = window.NEWS_DATA || { items: [], fetched_at: null };

  /* ---------- helpers ---------- */
  function fresh(items) {
    const now = Date.now();
    return items.filter((i) => { const t = Date.parse(i.published); return t && now - t <= MAX_AGE * DAY && t - now < DAY; });
  }
  function ageLabel(iso) {
    const h = Math.max(0, (Date.now() - Date.parse(iso)) / 3600000);
    if (h < 1) return ["Just now", "fresh"];
    if (h < 24) return [Math.round(h) + "h ago", "fresh"];
    const d = Math.floor(h / 24);
    return [d === 1 ? "1 day ago" : d + " days ago", d <= 3 ? "mid" : "old"];
  }
  function fmtDate(iso) { return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  function lawClass(st) { st = (st || "").toLowerCase(); return st.startsWith("in force") ? "g" : (st.includes("part") || st.includes("not in force")) ? "a" : st === "none" ? "r" : ""; }
  function aiClass(st) { st = (st || "").toLowerCase(); return st === "adopted" ? "g" : (st.includes("develop") || st.includes("task")) ? "a" : st.includes("none") ? "r" : ""; }

  /* ---------- gauges ---------- */
  function gauges() {
    const items = fresh(NEWS.items);
    const law = COUNTRIES.filter((c) => lawClass(c.data_law_status) === "g").length;
    const ai = COUNTRIES.filter((c) => aiClass(c.ai_policy_status) === "g").length;
    const n = COUNTRIES.length;
    $("#g-stories").textContent = items.length;
    $("#g-risk").textContent = items.filter((i) => i.sectors.includes("risk")).length;
    $("#g-good").textContent = freshGood().length;
    $("#g-law").innerHTML = n ? `${law}<small> / ${n}</small>` : "—";
    $("#g-ai").innerHTML = n ? `${ai}<small> / ${n}</small>` : "—";
  }

  /* ---------- global alert ticker ---------- */
  // Alternate alerts with good news so the ticker carries both sides.
  function mix(a, b) { const out = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); } return out; }
  function alerts() {
    const carib = /caribbean|jamaica|trinidad|tobago|barbad|bahamas|guyan|belize|lucia|grenad|dominic|antigua|kitts|nevis|haiti|surinam|caricom|oecs|vincent|cayman|bermuda|montserrat|anguilla|turks|virgin islands|cuba/i;
    const urgent = fresh(NEWS.items).filter((i) => i.sectors.includes("risk") && carib.test(i.title)).slice(0, 5)
      .map((i) => `▲ ALERT: ${i.title} (${i.source})`);
    const world = fresh(NEWS.global || []).filter((i) => (i.topics || []).includes("safety")).slice(0, 3)
      .map((i) => `● WORLD: ${i.title} (${i.source})`);
    const good = freshGood();
    const bright = [...good.filter((i) => i.scope !== "world").slice(0, 3), ...good.filter((i) => i.scope === "world").slice(0, 3)]
      .map((i) => `★ GOOD NEWS: ${i.title} (${i.source})`);
    const standing = [
      "▲ Most AI tools used in the Caribbean are owned and hosted outside the region: they can be switched off without notice",
      "▲ Never paste personal, patient or student data into public AI chatbots",
      "▲ Hurricane season and single cable routes can take AI services offline: keep paper and offline backups",
      "▲ Deepfake voice and video scams are rising: verify through an official channel before acting",
    ];
    $("#alert-text").textContent = mix([...urgent, ...world, ...standing], bright).join("      ·      ");
  }

  /* ---------- news ---------- */
  let newsFilter = "all";
  function newsTabs() {
    const items = fresh(NEWS.items);
    const tabs = [{ id: "all", name: "All sectors", colour: "#050E33" }, ...CAW.SECTORS];
    $("#news-tabs").innerHTML = tabs.map((t) => {
      const n = t.id === "all" ? items.length : items.filter((i) => i.sectors.includes(t.id)).length;
      return `<button class="chip" role="tab" data-f="${t.id}" aria-selected="${t.id === newsFilter}"><span class="sw" style="--c:${t.colour}"></span>${esc(t.name)}<span class="n">${n}</span></button>`;
    }).join("");
  }
  function renderNews() {
    newsTabs();
    const all = fresh(NEWS.items);
    const items = newsFilter === "all" ? all : all.filter((i) => i.sectors.includes(newsFilter));
    const fa = NEWS.fetched_at ? Date.parse(NEWS.fetched_at) : 0;
    $("#news-meta").textContent = fa ? `Updated ${new Date(fa).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · only stories from the last ${MAX_AGE} days` : "";
    const stale = $("#stale");
    if (!fa || Date.now() - fa > 2 * DAY) {
      stale.hidden = false;
      stale.textContent = fa ? `The briefing was last refreshed ${Math.floor((Date.now() - fa) / DAY)} days ago. Stories past 7 days have been removed; new ones will appear at the next update.` : "News could not be loaded.";
    } else stale.hidden = true;
    if (!items.length) {
      $("#news-list").innerHTML = `<li class="empty">No ${newsFilter === "all" ? "" : esc(SECT[newsFilter].name) + " "}stories in the last 7 days. That silence is itself a signal: this sector needs more Caribbean attention.</li>`;
      return;
    }
    $("#news-list").innerHTML = items.map((i) => {
      const [age, cls] = ageLabel(i.published);
      const primary = SECT[i.sectors.find((s) => s !== "general") || "general"];
      const tags = i.sectors.map((s) => SECT[s] ? `<span class="tag-s" style="--c:${SECT[s].colour};--tc:${SECT[s].ink}">${esc(SECT[s].name.split(" ")[0])}</span>` : "").join("");
      return `<li class="story" style="--c:${primary.colour}">
        <div class="tags">${tags}</div>
        <h3><a href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3>
        <div class="src"><span>${esc(i.source)} · ${fmtDate(i.published)}</span><span class="age ${cls}">${age}</span></div></li>`;
    }).join("");
  }
  $("#news-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { newsFilter = b.dataset.f; renderNews(); } });

  // Caribbean good news stays 30 days (it is published less often); world good news 7.
  function freshGood() {
    const now = Date.now();
    return (NEWS.good || []).filter((i) => { const t = Date.parse(i.published); return t && now - t <= (i.scope === "world" ? MAX_AGE : 30) * DAY && t - now < DAY; });
  }
  /* ---------- the bright side (uplifting AI news) ---------- */
  const PLACES = [
    { id: "all", name: "All good news", colour: "#050E33" }, { id: "jamaica", name: "Jamaica", colour: "#0B8A4A" },
    { id: "caribbean", name: "Caribbean", colour: "#19B4F0" }, { id: "world", name: "World", colour: "#1740E0" },
  ];
  const THEMES = { health: "Health", learning: "Learning & skills", nature: "Farming & nature", science: "Science", work: "Business & jobs", progress: "Progress" };
  let goodFilter = "all";
  // "Caribbean" includes Jamaica; home stories come first, then the newest.
  const inPlace = (i, f) => f === "all" || i.scope === f || (f === "caribbean" && i.scope === "jamaica");
  function renderGood() {
    const box = $("#good-list"); if (!box) return;
    const rank = { jamaica: 0, caribbean: 1, world: 2 };
    const all = freshGood().sort((a, b) => rank[a.scope] - rank[b.scope] || Date.parse(b.published) - Date.parse(a.published));
    $("#good-tabs").innerHTML = PLACES.map((t) => `<button type="button" class="chip" data-g="${t.id}" aria-pressed="${t.id === goodFilter}"><span class="sw" style="--c:${t.colour}"></span>${esc(t.name)}<span class="n">${all.filter((i) => inPlace(i, t.id)).length}</span></button>`).join("");
    const items = all.filter((i) => inPlace(i, goodFilter));
    if (!items.length) {
      const where = { all: "", jamaica: " from Jamaica", caribbean: " from the Caribbean", world: " from the world newsrooms" }[goodFilter];
      box.innerHTML = `<li class="empty">No uplifting AI headlines${where} right now. This list updates three times a day.</li>`; return;
    }
    box.innerHTML = items.map((i) => {
      const [age, cls] = ageLabel(i.published), p = PLACES.find((x) => x.id === i.scope) || PLACES[3];
      return `<li class="story" style="--c:${p.colour}">
        <div class="tags"><span class="outlet">${esc(p.name)}</span><span class="theme">${esc(THEMES[i.theme] || THEMES.progress)}</span></div>
        <h3><a href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3>
        <div class="src"><span>${esc(i.source)} · ${fmtDate(i.published)}</span><span class="age ${cls}">${age}</span></div></li>`;
    }).join("");
  }
  $("#good-tabs") && $("#good-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (b) { goodFilter = b.dataset.g; renderGood(); const n = $(`#good-tabs [data-g="${goodFilter}"]`); if (n) n.focus(); } });

  /* ---------- world watch (trusted international outlets) ---------- */
  const WTOPICS = [
    { id: "all", name: "All topics", colour: "#FFD21F" },
    { id: "safety", name: "Safety & security", colour: "#FF5A6E", why: "Attacks, scams and failures abroad usually reach our banks, schools and phones soon after." },
    { id: "jobs", name: "Jobs & economy", colour: "#FFAE00", why: "AI market swings and job changes affect tourism, remittances and Caribbean employers." },
    { id: "law", name: "Law & government", colour: "#19B4F0", why: "Rules made in the US, EU and China shape the tools the Caribbean can use and what protects us." },
    { id: "people", name: "Health & education", colour: "#6EE7A8", why: "What works or goes wrong in other hospitals and schools is a preview for ours." },
    { id: "tech", name: "Big tech & models", colour: "#C9B8FF", why: "The companies that own the AI we depend on, and the decisions they take without us." },
  ];
  const WT = Object.fromEntries(WTOPICS.map((t) => [t.id, t]));
  let worldFilter = "all";
  function renderWorld() {
    const all = fresh(NEWS.global || []);
    const box = $("#world-list"); if (!box) return;
    $("#world-tabs").innerHTML = WTOPICS.map((t) => {
      const n = t.id === "all" ? all.length : all.filter((i) => (i.topics || []).includes(t.id)).length;
      return `<button class="chip" role="tab" data-w="${t.id}" aria-selected="${t.id === worldFilter}"><span class="sw" style="--c:${t.colour}"></span>${esc(t.name)}<span class="n">${n}</span></button>`;
    }).join("");
    const outlets = new Set(all.map((i) => i.source)).size;
    $("#world-meta").textContent = all.length ? `${all.length} stories from ${outlets} newsrooms · last 7 days` : "";
    const items = worldFilter === "all" ? all : all.filter((i) => (i.topics || []).includes(worldFilter));
    const why = WT[worldFilter].why ? `<li class="why"><strong>Why it matters here:</strong> ${esc(WT[worldFilter].why)}</li>` : "";
    if (!items.length) { box.innerHTML = why + `<li class="empty">No ${worldFilter === "all" ? "" : esc(WT[worldFilter].name) + " "}stories from these newsrooms in the last 7 days.</li>`; return; }
    box.innerHTML = why + items.map((i) => {
      const [age, cls] = ageLabel(i.published);
      const t = WT[(i.topics || [])[0]] || WT.tech;
      const tags = (i.topics || []).map((x) => WT[x] ? `<span class="tag-s" style="--c:${WT[x].colour};--tc:#050E33">${esc(x === "tech" ? "Big tech" : WT[x].name.split(" ")[0])}</span>` : "").join("");
      return `<li class="story" style="--c:${t.colour}">
        <div class="tags"><span class="outlet">${esc(i.source)}</span>${tags}</div>
        <h3><a href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3>
        <div class="src"><span>${fmtDate(i.published)}</span><span class="age ${cls}">${age}</span></div></li>`;
    }).join("");
  }
  $("#world-tabs") && $("#world-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-w]"); if (b) { worldFilter = b.dataset.w; renderWorld(); } });

  /* ---------- countries ---------- */
  function flagImg(iso, w) { return `https://flagcdn.com/w${w}/${iso}.png`; }
  function renderFlags() {
    if (!COUNTRIES.length) { $("#flags").innerHTML = "<li class='empty'>Country data not loaded.</li>"; return; }
    $("#flags").innerHTML = COUNTRIES.map((c) => `<li><button class="flag-btn" data-iso="${c.iso}" aria-pressed="false">
      <img src="${flagImg(c.iso, 80)}" alt="" loading="lazy" width="60" height="40">${esc(c.name)}
      <span class="dotrow" aria-label="Data law: ${esc(c.data_law_status)}; AI policy: ${esc(c.ai_policy_status)}"><span class="dot ${lawClass(c.data_law_status)}"></span><span class="dot ${aiClass(c.ai_policy_status)}"></span></span></button></li>`).join("");
    $("#flags").insertAdjacentHTML("afterend", `<p class="legend"><span><span class="dot g"></span>In force / adopted</span><span><span class="dot a"></span>Partly in force / in development</span><span><span class="dot r"></span>None</span><span><span class="dot"></span>Unconfirmed</span><span>First dot: data protection law · second: AI policy</span></p>`);
    showCountry("jm");
  }
  function showCountry(iso) {
    const c = COUNTRIES.find((x) => x.iso === iso); if (!c) return;
    document.querySelectorAll(".flag-btn").forEach((b) => b.setAttribute("aria-pressed", b.dataset.iso === iso));
    const idx = (COUNTRY_DATA.readiness_index || []).find((r) => r.iso === iso);
    const mentions = fresh(NEWS.items).filter((n) => n.title.toLowerCase().includes(c.name.toLowerCase().replace(/^the /, "").split(" ")[0]));
    $("#country").innerHTML = `<img class="big" src="${flagImg(c.iso, 320)}" alt="Flag of ${esc(c.name)}">
      <div><h3>${esc(c.name)}</h3><dl class="facts">
        <div style="--c:var(--green)"><dt>Data protection law</dt><dd>${esc(c.data_law)}<br><span class="pill ${lawClass(c.data_law_status)}">${esc(c.data_law_status)}</span></dd></div>
        <div style="--c:var(--gold)"><dt>Regulator</dt><dd>${esc(c.regulator || "—")}</dd></div>
        <div style="--c:var(--teal)"><dt>AI policy / strategy</dt><dd>${esc(c.ai_policy)}<br><span class="pill ${aiClass(c.ai_policy_status)}">${esc(c.ai_policy_status)}</span></dd></div>
        <div style="--c:var(--coral)"><dt>Latest step</dt><dd>${esc(c.recent || "—")}</dd></div>
        ${idx ? `<div style="--c:var(--sea)"><dt>Gov't AI Readiness Index</dt><dd><strong>${esc(idx.score)}</strong> / 100 (${esc(idx.year)})</dd></div>` : ""}
        <div style="--c:var(--sea)"><dt>In this week's news</dt><dd>${mentions.length ? mentions.slice(0, 3).map((m) => `<a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">${esc(m.title)}</a>`).join("<br>") : "No headline this week."}</dd></div>
      </dl>
      ${c.sources && c.sources.length ? `<p class="srcs">Sources: ${c.sources.map((s, i) => `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">[${i + 1}]</a>`).join(" ")}</p>` : ""}</div>`;
  }
  $("#flags").addEventListener("click", (e) => { const b = e.target.closest("[data-iso]"); if (b) showCountry(b.dataset.iso); });
  function renderRegional() {
    const r = (window.COUNTRY_DATA && COUNTRY_DATA.regional) || [];
    if (!r.length) return;
    $("#regional").className = "regional";
    $("#regional").innerHTML = `<h3>Regional picture</h3>` + r.map((f) => `<div class="reg"><time>${esc(f.date)}</time>${esc(f.fact)} ${f.source ? `<a href="${esc(f.source)}" target="_blank" rel="noopener noreferrer">Source</a>` : ""}</div>`).join("");
  }

  /* ---------- sectors (accordion) ---------- */
  function renderSector() {
    const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    const open = [...document.querySelectorAll("#sector-acc details[open]")].map((d) => d.dataset.id);
    $("#sector-acc").innerHTML = CAW.SECTORS.map((s, i) => {
      const latest = fresh(NEWS.items).filter((n) => n.sectors.includes(s.id)).slice(0, 3);
      const isOpen = open.length ? open.includes(s.id) : i === 0;
      return `<details class="acc" data-id="${s.id}" ${isOpen ? "open" : ""}>
        <summary><span class="acc-mark" style="--c:${s.colour};--tc:${s.ink}">${s.icon}</span>
          <span><span class="acc-title">${esc(s.name)}</span><span class="acc-sub">${esc(s.where.split(". ")[0])}.</span></span>
          <span class="acc-plus" aria-hidden="true">+</span></summary>
        <div class="acc-body">
          <p class="acc-news" style="margin:0 0 4px">${esc(s.where)}</p>
          <div class="box risk"><h3>Warning signals</h3><ul>${li(s.risks)}</ul></div>
          <div class="box hold"><h3>Data that must be held</h3><ul>${li(s.hold)}</ul></div>
          <div class="box act"><h3>What to do now</h3><ul>${li(s.act)}</ul></div>
          <div class="acc-news"><b>This week:</b> ${latest.length ? latest.map((n) => `<a href="${esc(n.link)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a>`).join(" · ") : "no stories in the last 7 days."}</div>
        </div></details>`;
    }).join("");
  }

  function renderStatic() {
    $("#sov-acc").innerHTML = CAW.SOVEREIGNTY.map((p, i) => `<details class="acc" ${i === 0 ? "open" : ""}>
      <summary><span class="acc-mark" style="--c:#FFD21F;--tc:#050E33">0${i + 1}</span><span class="acc-title">${esc(p.t)}</span><span class="acc-plus" aria-hidden="true">+</span></summary>
      <div class="acc-body one"><p style="margin:0 0 10px">${esc(p.d)}</p><p class="fine" style="margin:0"><b style="color:#FFD21F">Ask every vendor:</b> ${esc(p.ask)}</p></div></details>`).join("");
    $("#faq-acc").innerHTML = CAW.FAQ.map((f) => `<details class="acc">
      <summary><span class="acc-mark" style="--c:#1740E0">?</span><span class="acc-title" style="font-size:1.2rem">${esc(f.q)}</span><span class="acc-plus" aria-hidden="true">+</span></summary>
      <div class="acc-body one"><p style="margin:0">${esc(f.a)}</p></div></details>`).join("");
    if (window.FW && FW.BRAND.contactEmail) {
      $("#consult-btn").href = `mailto:${FW.BRAND.contactEmail}?subject=${encodeURIComponent("Consultation request: Caribbean AI Preparedness")}`;
      const ce = $("#consult-email"); if (ce) ce.innerHTML = `Or email <a href="mailto:${FW.BRAND.contactEmail}">${FW.BRAND.contactEmail}</a>`;
    }
  }

  /* ---------- scenarios ---------- */
  function initScenarios() {
    $("#sc-pick").innerHTML = CAW.SCENARIOS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    $("#sc-sector").innerHTML = CAW.SECTORS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    $("#sc-sector").value = "health";
    const draw = () => {
      const sc = CAW.SCENARIOS.find((x) => x.id === $("#sc-pick").value);
      const sec = SECT[$("#sc-sector").value];
      $("#sc-out").innerHTML = `
        <div class="sc-card"><span class="sev ${sc.level}">${sc.level}</span><h3>${esc(sc.name)}</h3><p>${esc(sc.what)}</p>
          <p><strong>Impact on ${esc(sec.name)}:</strong></p><p class="impact">${esc(sc.impact[sec.id])}</p></div>
        <div class="sc-card"><h3>Early warning signs</h3><ul>${sc.signs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="sc-card"><h3>Safeguards to put in place</h3><ul>${sc.guard.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    };
    $("#sc-pick").addEventListener("change", draw);
    $("#sc-sector").addEventListener("change", draw);
    draw();
  }

  /* ---------- self-check ---------- */
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  function initChecks() {
    $("#ck-sector").innerHTML = CAW.SECTORS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    $("#ck-sector").value = store.get("caw-sector") || "education";
    const draw = () => {
      const sec = $("#ck-sector").value; store.set("caw-sector", sec);
      const ans = store.get("caw-checks-" + sec) || [];
      $("#checks").innerHTML = CAW.CHECKS.map((q, i) => `<li><label><input type="checkbox" data-i="${i}" ${ans[i] ? "checked" : ""}><span>${esc(q)}</span></label></li>`).join("");
      $("#hold-list").innerHTML = SECT[sec].hold.map((h) => `<li>${esc(h)}</li>`).join("");
      score();
    };
    const score = () => {
      const sec = $("#ck-sector").value;
      const ans = [...document.querySelectorAll("#checks input")].map((c) => c.checked);
      store.set("caw-checks-" + sec, ans);
      const pct = Math.round((ans.filter(Boolean).length / ans.length) * 100);
      $("#score").textContent = pct + "%";
      const [txt, col] = pct >= 80 ? ["Prepared: keep drilling and reviewing.", "var(--green)"] : pct >= 50 ? ["Partly prepared: close the gaps before you add more AI.", "#a16207"] : ["In the risk zone: you would struggle if AI stopped tomorrow.", "var(--coral)"];
      $("#score-zone").textContent = txt; $("#score").style.color = col;
    };
    $("#ck-sector").addEventListener("change", draw);
    $("#checks").addEventListener("change", score);
    $("#ck-print").addEventListener("click", () => window.print());
    draw();
  }

  /* ---------- locked 5-year plan (AES-GCM, key from access code via PBKDF2) ---------- */
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function decrypt(code) {
    const E = window.ROADMAP_ENC; if (!E) throw new Error("missing");
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code.trim()), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(E.salt), iterations: E.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(E.iv) }, key, b64(E.ct));
    return new TextDecoder().decode(pt);
  }
  async function unlock(code, quiet) {
    const msg = $("#unlock-msg");
    if (!window.crypto || !crypto.subtle) { msg.textContent = "This browser cannot open the plan. Use an up-to-date browser over https."; return; }
    try {
      msg.textContent = quiet ? "" : "Checking…";
      const html = await decrypt(code);
      $("#plan").innerHTML = html; $("#plan").hidden = false; $("#lock").hidden = true;
      try { sessionStorage.setItem("caw-code", code); } catch {}
    } catch { if (!quiet) msg.textContent = "That code did not work. Check it and try again."; }
  }
  $("#unlock-form").addEventListener("submit", (e) => { e.preventDefault(); unlock($("#code").value); });

  /* ---------- boot ---------- */
  function renderAll() { alerts(); gauges(); renderNews(); renderGood(); renderWorld(); renderSector(); if (window.CAW_HOTSPOTS) CAW_HOTSPOTS.render(NEWS); }
  renderAll(); renderStatic(); renderFlags(); renderRegional(); initScenarios(); initChecks();
  try { const c = sessionStorage.getItem("caw-code"); if (c) unlock(c, true); } catch {}
  // When served over http(s), pull the newest news.json (the .js copy may be cached).
  if (location.protocol.startsWith("http")) {
    fetch("data/news.json?t=" + Date.now()).then((r) => r.ok ? r.json() : null).then((d) => {
      if (d && d.fetched_at && (!NEWS.fetched_at || d.fetched_at > NEWS.fetched_at)) { NEWS = d; renderAll(); }
    }).catch(() => {});
  }
})();

/* Pause / resume all motion (WCAG 2.2.2). Remembered on this device. */
(function(){
  const b=document.getElementById("motion-btn"); if(!b) return;
  const set=(on)=>{document.body.classList.toggle("still",on);b.setAttribute("aria-pressed",on?"true":"false");b.textContent=on?"Play motion":"Pause motion";try{localStorage.setItem("caw-still",on?"1":"0")}catch(e){}};
  let saved=null; try{saved=localStorage.getItem("caw-still")}catch(e){}
  set(saved==="1"||(saved===null&&matchMedia("(prefers-reduced-motion: reduce)").matches));
  b.addEventListener("click",()=>set(!document.body.classList.contains("still")));
})();
