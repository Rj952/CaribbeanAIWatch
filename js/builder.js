/* Caribbean AI Preparedness Assessment: public edition.
   Free: profile, readiness matrix and readiness snapshot (about 20%).
   The full assessment is encrypted in data/assessment.enc.js and opens only with a consultation code.
   Framework inspired by Dr. Rohan Jowallah, AI Consultant and Keynote Speaker. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "caw-plan-v1", CODE_KEY = "caw-consult-code";
  const STEPS = [["Profile", 0], ["Readiness matrix", 0], ["Your snapshot", 0], ["Skills", 1], ["Dependency & data", 1], ["Your 5-year plan", 1]];
  const SECT = Object.fromEntries(CAW.SECTORS.map((s) => [s.id, s]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let S = load() || {};
  S = Object.assign({ step: 1, profile: {}, matrix: {}, skills: {}, answers: {} }, S);
  if (S.step > 4) S.step = 3;
  let booted = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); $("#saved-note").textContent = "Saved on this device · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch {} }

  /* ---------- rail ---------- */
  function drawRail() {
    $("#rail").innerHTML = STEPS.map(([t, locked], i) => {
      const n = i + 1, cur = locked ? S.step === 4 && n === 4 : n === S.step;
      const label = `Step ${n}: ${t}${locked ? " (locked: needs a consultation code)" : n < S.step ? " (done)" : ""}`;
      return `<li><button type="button" aria-label="${label}" data-go="${locked ? 4 : n}" class="${!locked && n < S.step ? "done" : ""} ${locked ? "locked" : ""}" ${cur ? 'aria-current="step"' : ""}><span class="n">${locked ? '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>' : "0" + n}</span><span>${t}</span></button></li>`;
    }).join("");
    $("#rail-bar").style.width = Math.min(20, (S.step - 1) * 10) + "%";
  }
  $("#rail").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(+b.dataset.go); });

  function go(n) {
    S.step = Math.max(1, Math.min(4, n)); save();
    $$(".step").forEach((el) => (el.hidden = +el.dataset.step !== S.step));
    $("#prev").style.visibility = S.step === 1 ? "hidden" : "visible";
    $("#next").hidden = S.step === 4;
    $("#next").textContent = S.step === 2 ? "See my snapshot →" : S.step === 3 ? "Continue →" : "Next →";
    if (S.step === 3) renderSnapshot();
    drawRail();
    if (booted) {
      $(".stage").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      const h = $(`.step[data-step="${S.step}"] h2`); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
  }
  $("#prev").addEventListener("click", () => go(S.step - 1));
  $("#next").addEventListener("click", () => go(S.step + 1));

  /* ---------- step 1 ---------- */
  function initProfile() {
    $("#f-country").innerHTML = FW.COUNTRIES.map((c) => `<option>${esc(c)}</option>`).join("");
    $("#f-type").innerHTML = FW.PROFILES.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
    $("#f-sector").innerHTML = CAW.SECTORS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    const pr = S.profile;
    $("#f-name").value = pr.name || ""; $("#f-country").value = pr.country || "Jamaica";
    $("#f-type").value = pr.type || "school"; $("#f-sector").value = pr.sector || "education"; $("#f-size").value = pr.size || "11–50";
    const read = () => { S.profile = Object.assign({}, S.profile, { name: $("#f-name").value.trim(), country: $("#f-country").value, type: $("#f-type").value, sector: $("#f-sector").value, size: $("#f-size").value }); save(); };
    $("#f-type").addEventListener("change", () => { const p = FW.PROFILES.find((x) => x.id === $("#f-type").value); if (p) $("#f-sector").value = p.sector; read(); });
    ["#f-name", "#f-country", "#f-sector", "#f-size"].forEach((s) => $(s).addEventListener("input", read));
    read();
  }

  /* ---------- step 2 ---------- */
  const seg = (name, labels, val, label) => `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${labels.map((l, i) => `<label><input type="radio" name="${name}" value="${i}" ${val !== "" && +val === i ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`;
  function initMatrix() {
    $("#matrix").innerHTML = `<div class="mx-row" style="padding-top:0" aria-hidden="true"><span class="mx-head">Pillar</span><span class="mx-head">Where we are now</span><span class="mx-head">Importance</span></div>` +
      FW.PILLARS.map((p) => { const m = S.matrix[p.id] || {}; return `<div class="mx-row">
        <div><div class="mx-name"><i style="--c:${p.colour}"></i>${esc(p.name)}</div><div class="mx-q">${esc(p.q)}</div></div>
        ${seg("lv-" + p.id, FW.LEVELS, m.level ?? "", p.name + ": where we are now")}${seg("im-" + p.id, FW.IMPORTANCE, m.imp ?? "", p.name + ": importance")}</div>`; }).join("");
    $("#matrix").addEventListener("change", (e) => {
      const [k, id] = e.target.name.split("-"); S.matrix[id] = S.matrix[id] || {};
      S.matrix[id][k === "lv" ? "level" : "imp"] = +e.target.value; save(); drawHeat();
    });
    drawHeat();
  }
  const gap = (id) => { const m = S.matrix[id] || {}; return (3 - (m.level ?? 0)) * ((m.imp ?? 1) + 1); };
  const heatColour = (g) => (g >= 7 ? "#FF7A86" : g >= 4 ? "#FFAE00" : g >= 2 ? "#FFD21F" : "#7BE3B0");
  function drawHeat() {
    $("#heat").innerHTML = FW.PILLARS.map((p) => { const done = S.matrix[p.id]?.level != null, g = gap(p.id);
      return `<div style="background:${done ? heatColour(g) : "rgba(255,255,255,.08)"};${done ? "" : "color:#AFC0EE"}"><span>${esc(p.name)}</span><b>${done ? "gap " + g : "—"}</b></div>`; }).join("");
  }

  /* ---------- step 3: snapshot ---------- */
  function analysis() {
    const ranked = FW.PILLARS.map((p) => ({ p, g: gap(p.id), m: S.matrix[p.id] || {} })).sort((a, b) => b.g - a.g);
    const levels = FW.PILLARS.map((p) => S.matrix[p.id]?.level ?? 0);
    const readiness = Math.round((levels.reduce((a, b) => a + b, 0) / (3 * levels.length)) * 100);
    const rated = FW.PILLARS.filter((p) => S.matrix[p.id]?.level != null).length;
    return { ranked, readiness, rated, priorities: ranked.slice(0, 3).map((r) => r.p) };
  }
  const band = (r) => (r < 25 ? ["High risk", "#FF7A86"] : r < 50 ? ["Exposed", "#FFAE00"] : r < 75 ? ["Developing", "#FFD21F"] : ["Well placed", "#7BE3B0"]);
  function renderSnapshot() {
    const X = analysis(), [bLabel, bCol] = band(X.readiness);
    const rows = X.ranked.map((r) => `<tr><th scope="row">${esc(r.p.name)}</th><td>${r.m.level != null ? FW.LEVELS[r.m.level] : "Not rated"}</td><td>${r.m.imp != null ? FW.IMPORTANCE[r.m.imp] : "Not rated"}</td><td><span class="gapbar" aria-label="gap ${r.g} of 9"><i style="width:${(r.g / 9) * 100}%"></i></span></td></tr>`).join("");
    $("#snapshot").innerHTML = `
      ${X.rated < 6 ? `<p class="flag-note">You rated ${X.rated} of 6 pillars. Go back to complete the matrix for an accurate snapshot.</p>` : ""}
      <div class="snap-top">
        <div class="snap-score" style="--b:${bCol}"><span class="mono">Overall readiness</span><b>${X.readiness}%</b><em>${bLabel}</em></div>
        <div class="snap-prio"><span class="mono">Your priority pillars</span><ol>${X.priorities.map((p) => `<li>${esc(p.name)}</li>`).join("")}</ol></div>
      </div>
      <div class="table-wrap"><table class="snap-table"><caption class="sr-only">Readiness by pillar, largest gap first</caption><thead><tr><th scope="col">Pillar</th><th scope="col">Now</th><th scope="col">Importance</th><th scope="col">Gap</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="snap-progress"><div class="mono">Assessment complete: 20%</div><div class="rail-progress"><span style="width:20%"></span></div>
      <p>Your snapshot shows <b>where</b> your gaps are. The full assessment shows <b>what to do about them</b>, year by year, with and without AI.</p></div>`;
  }

  /* ---------- the full assessment (encrypted) ---------- */
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const cat = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  async function open(key64, box) {
    const iv = b64(box.iv), ct = b64(box.ct);
    const mk = await crypto.subtle.importKey("raw", key64.slice(32), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", mk, b64(box.t), cat(iv, ct)))) return null;
    const ek = await crypto.subtle.importKey("raw", key64.slice(0, 32), { name: "AES-CBC" }, false, ["decrypt"]);
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-CBC", iv }, ek, ct));
  }
  async function unlock(code) {
    const E = window.ASSESS_ENC; if (!E || !crypto.subtle) throw new Error("unavailable");
    const norm = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(norm), "PBKDF2", false, ["deriveBits"]);
    const k = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64(E.salt), iterations: E.iter, hash: "SHA-256" }, base, 512));
    for (const w of E.wraps) {
      const master = await open(k, w);
      if (master) { const p = await open(master, E.payload); if (p) return JSON.parse(new TextDecoder().decode(p)); }
    }
    return null;
  }
  function startFull(P) {
    S.step = Math.max(3, Math.min(5, S.step === 4 ? 3 : S.step)); save();
    $("#app").innerHTML = P.html;
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([P.js], { type: "text/javascript" }));
    s.onload = () => {
      const f = $("#forget-code");
      if (f) f.addEventListener("click", () => { try { localStorage.removeItem(CODE_KEY); } catch {} location.reload(); });
    };
    document.body.appendChild(s);
    const nav = $(".top .links"); if (nav) nav.innerHTML = '<a href="index.html">← Back to the Watch</a><a href="#consult" class="nav-cta">Years 3–5</a>';
  }
  $("#code-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("#code-in").value.trim(), msg = $("#code-msg");
    if (!code) { msg.textContent = "Enter the code from your consultation."; return; }
    msg.textContent = "Checking your code…";
    try {
      const P = await unlock(code);
      if (!P) { msg.textContent = "That code did not work. Check it and try again, or request a consultation."; return; }
      try { localStorage.setItem(CODE_KEY, code); } catch {}
      startFull(P);
    } catch { msg.textContent = "Your browser could not open the assessment. Please use an up-to-date browser over https."; }
  });

  /* ---------- consultation brief ---------- */
  const DOC_CSS = `body{font-family:Verdana,Arial,sans-serif;font-size:11pt;color:#050E33}h1{font-family:Georgia,serif;font-size:22pt;color:#071A5C}h2{font-family:Georgia,serif;font-size:15pt;color:#071A5C;border-top:2pt solid #071A5C;padding-top:8pt;margin-top:18pt}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:5pt;text-align:left}th{background:#FFD21F}.tag{font-size:8pt;letter-spacing:1pt;text-transform:uppercase;color:#1740E0;font-weight:bold}.foot{border-top:2pt solid #071A5C;margin-top:20pt;padding-top:6pt;font-size:9pt}`;
  function briefHTML() {
    const X = analysis(), pr = S.profile;
    return `<p class="tag">Consultation Brief · ${esc(FW.BRAND.framework)}</p>
      <h1>${esc(pr.name || "Our organisation")}: request for a Strategy Consultation</h1>
      <p><b>Type:</b> ${esc((FW.PROFILES.find((p) => p.id === pr.type) || {}).name || "")} · <b>Sector:</b> ${esc((SECT[pr.sector] || {}).name || "")} · <b>Country:</b> ${esc(pr.country || "")} · <b>People:</b> ${esc(pr.size || "")}</p>
      <h2>Readiness snapshot</h2><p>Overall readiness: <b>${X.readiness}%</b> (${band(X.readiness)[0]}). Priority pillars: <b>${esc(X.priorities.map((p) => p.name).join(", "))}</b>.</p>
      <table><tr><th>Pillar</th><th>Now</th><th>Importance</th><th>Gap (of 9)</th></tr>${X.ranked.map((r) => `<tr><td>${esc(r.p.name)}</td><td>${r.m.level != null ? FW.LEVELS[r.m.level] : "Not rated"}</td><td>${r.m.imp != null ? FW.IMPORTANCE[r.m.imp] : "Not rated"}</td><td>${r.g}</td></tr>`).join("")}</table>
      <h2>We would like</h2><p>☐ To complete the full assessment and our 5-year plan &nbsp; ☐ A review of our priorities &nbsp; ☐ Data sovereignty and vendor contract guidance &nbsp; ☐ A keynote or staff workshop &nbsp; ☐ Other: ____________</p>
      <p><b>Contact person:</b> ______________________ &nbsp; <b>Email / phone:</b> ______________________</p>
      <p class="foot"><b>${esc(FW.BRAND.credit)}.</b><br>${esc(FW.BRAND.copyright)}<br>${FW.BRAND.contactEmail ? "Send this brief to " + esc(FW.BRAND.contactEmail) + "." : esc(FW.BRAND.contactNote)}</p>`;
  }
  $("#dl-brief").addEventListener("click", () => {
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Consultation Brief</title><style>${DOC_CSS}</style></head><body>${briefHTML()}</body></html>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿", doc], { type: "application/msword" }));
    a.download = `${(S.profile.name || "my").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my"}-Consultation-Brief.doc`;
    document.body.appendChild(a); a.click(); a.remove();
    if (FW.BRAND.contactEmail) location.href = `mailto:${FW.BRAND.contactEmail}?subject=${encodeURIComponent("Strategy Consultation request: " + (S.profile.name || "AI Preparedness Assessment"))}&body=${encodeURIComponent("Hello Dr. Jowallah,\n\nI have completed the free readiness snapshot and would like a Strategy Consultation. Our Consultation Brief is attached.\n\n")}`;
  });
  $("#contact-line").textContent = FW.BRAND.contactEmail ? "Or email " + FW.BRAND.contactEmail : FW.BRAND.contactNote;
  $("#full-list").innerHTML = FW.FULL.map((f) => `<li>${esc(f)}</li>`).join("");

  /* ---------- boot ---------- */
  initProfile(); initMatrix();
  go(S.step); booted = true;
  let saved = null; try { saved = localStorage.getItem(CODE_KEY); } catch {}
  if (saved) unlock(saved).then((P) => { if (P) startFull(P); else { try { localStorage.removeItem(CODE_KEY); } catch {} } }).catch(() => {});
  if (location.hash === "#consult") setTimeout(() => $("#consult").scrollIntoView(), 200);
})();
