/* Caribbean AI Watch - Weekly AI Briefing.
   Builds a ready-to-send digest from this week's news: 5 Caribbean stories, 5 world stories
   and the hotspot summary. Copy it into any email tool, or share it on WhatsApp. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY = 86400000;
  const SITE = location.protocol.startsWith("http") && !/localhost|127\.0\.0\.1/.test(location.host)
    ? new URL(".", location.href).href : "https://rj952.github.io/CaribbeanAIWatch/";
  const CONTACT = (window.FW && FW.BRAND && FW.BRAND.contactEmail) || "";
  const CREDIT = "Framework inspired by Dr. Rohan Jowallah, AI Consultant and Keynote Speaker";
  let NEWS = window.NEWS_DATA || { items: [], global: [] };
  let D = null; // the built digest

  function fresh(items) {
    const now = Date.now();
    return (items || []).filter((i) => { const t = Date.parse(i.published); return t && now - t <= 7 * DAY && t - now < DAY; })
      .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  }
  const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
  function similar(a, b) { const A = words(a), B = words(b); let n = 0; A.forEach((w) => B.has(w) && n++); return n / Math.max(1, Math.min(A.size, B.size)) > 0.6; }
  // Pick up to n stories, one per group first (for variety), no near-duplicates.
  function pick(items, groupsOf, order, n) {
    const out = [];
    const ok = (s) => !out.some((o) => o === s || similar(o.title, s.title));
    for (const g of order) { const s = items.find((i) => groupsOf(i).includes(g) && ok(i)); if (s && out.length < n) { s._g = g; out.push(s); } }
    for (const s of items) { if (out.length >= n) break; if (ok(s)) { s._g = groupsOf(s)[0]; out.push(s); } }
    return out;
  }
  const SECTOR = { risk: "Risk & safety", education: "Education", health: "Health", agriculture: "Agriculture", tourism: "Tourism", general: "General" };
  const TOPIC = { safety: "Safety & security", jobs: "Jobs & economy", law: "Law & government", people: "Health & education", tech: "Big tech" };
  const SECTOR_RX = { risk: /cyber|ransomware|breach|hack|data protection|privacy|deepfake|scam|fraud|regulat|safeguard|outage|surveillance|security/i,
    education: /educat|school|universit|student|teacher|curricul|UWI|UTech|exam|CXC|learn|training/i, health: /health|hospital|medic|patient|doctor|nurse|clinic|disease/i,
    agriculture: /agri|farm|crop|fisher|food security|livestock|irrigat/i, tourism: /touris|hotel|resort|travel|cruise|airline|visitor|hospitality/i };
  const caribLabel = (s) => { const k = ["risk", "education", "health", "agriculture", "tourism"].find((x) => SECTOR_RX[x].test(s.title)); return k ? SECTOR[k] : "Caribbean"; };
  const worldLabel = (s) => TOPIC[["safety", "law", "jobs", "people", "tech"].find((x) => (s.topics || []).includes(x)) || "tech"];
  const fmt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function build() {
    const carib = pick(fresh(NEWS.items), (i) => i.sectors || ["general"], ["risk", "education", "health", "agriculture", "tourism", "general"], 5);
    const world = pick(fresh(NEWS.global), (i) => i.topics || ["tech"], ["safety", "law", "jobs", "people", "tech"], 5);
    const spots = window.CAW_HOTSPOTS ? CAW_HOTSPOTS.compute(NEWS) : [];
    const by = (lv) => spots.filter((s) => s.level === lv).map((s) => s.name);
    const end = new Date(NEWS.fetched_at || Date.now()), start = new Date(end - 6 * DAY);
    D = { carib, world, red: by("red"), amber: by("amber"), green: by("green"), caribSpots: spots.filter((s) => s.carib),
      week: `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to ${fmt(end)}` };
    return D;
  }

  /* ---------- email-safe HTML (inline styles only) ---------- */
  function emailHTML() {
    const f = "font-family:Arial,Helvetica,sans-serif;";
    const story = (s, label) => `<tr><td style="padding:0 0 14px 0;${f}">
      <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#1740E0;font-weight:bold">${esc(label)}</div>
      <a href="${esc(s.link)}" style="font-size:16px;line-height:1.35;color:#050E33;font-weight:bold;text-decoration:underline">${esc(s.title)}</a>
      <div style="font-size:13px;color:#4A5280">${esc(s.source)} · ${fmt(new Date(s.published))}</div></td></tr>`;
    const lv = (name, colour, list) => `<tr><td style="padding:4px 0;${f}font-size:15px;color:#050E33"><span style="display:inline-block;background:${colour};color:${colour === "#FFD21F" || colour === "#2FD47F" ? "#050E33" : "#fff"};font-weight:bold;padding:2px 8px;border-radius:4px;font-size:12px">${name}</span>&nbsp; ${list.length ? esc(list.join(", ")) : "None this week"}</td></tr>`;
    const cb = D.caribSpots.length ? `<p style="${f}font-size:15px;color:#050E33;margin:10px 0 0">In the Caribbean: ${D.caribSpots.map((s) => `<b>${esc(s.name)}</b> (${s.level === "red" ? "danger" : s.level === "amber" ? "potential danger" : "precaution"})`).join(", ")}.</p>` : "";
    return `<div style="max-width:640px;margin:0 auto;background:#ffffff;${f}color:#050E33">
  <div style="background:#050E33;padding:22px 24px;border-bottom:6px solid #FFD21F">
    <div style="${f}font-size:12px;letter-spacing:2px;color:#FFD21F;font-weight:bold">CARIBBEAN AI WATCH · WEEKLY BRIEFING</div>
    <div style="font-family:Georgia,serif;font-size:26px;line-height:1.15;color:#ffffff;margin-top:6px">This week in AI, for the Caribbean</div>
    <div style="${f}font-size:14px;color:#C9D3F5;margin-top:6px">${esc(D.week)}</div>
  </div>
  <div style="padding:22px 24px">
    <h2 style="font-family:Georgia,serif;font-size:21px;margin:0 0 12px;color:#050E33">1. Caribbean: what happened this week</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${D.carib.map((s) => story(s, caribLabel(s))).join("") || `<tr><td style="${f}">No Caribbean AI stories this week.</td></tr>`}</table>
    <h2 style="font-family:Georgia,serif;font-size:21px;margin:18px 0 12px;color:#050E33">2. The world: stories that will reach us</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${D.world.map((s) => story(s, worldLabel(s))).join("")}</table>
    <h2 style="font-family:Georgia,serif;font-size:21px;margin:18px 0 10px;color:#050E33">3. AI hotspot map this week</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lv("RED · DANGER", "#D11A2F", D.red)}${lv("YELLOW · POTENTIAL DANGER", "#FFD21F", D.amber)}${lv("GREEN · PRECAUTION", "#2FD47F", D.green)}</table>
    ${cb}
    <p style="${f}font-size:13px;color:#4A5280;margin:6px 0 0">Based on this week's headlines; a news signal, not an official rating. <a href="${SITE}#hotspots" style="color:#1740E0">See the live map</a>.</p>
    <div style="background:#FFF4C9;border-left:5px solid #FFAE00;padding:14px 16px;margin:22px 0 0">
      <div style="${f}font-size:16px;font-weight:bold;color:#050E33">How ready is your organisation for AI, and for the day it stops?</div>
      <div style="${f}font-size:14px;color:#050E33;margin-top:4px">Take the free 5-minute readiness snapshot: <a href="${SITE}builder.html" style="color:#1740E0;font-weight:bold">start here</a>.${CONTACT ? ` For a Strategy Consultation, keynote or workshop, email <a href="mailto:${CONTACT}" style="color:#1740E0">${CONTACT}</a>.` : ""}</div>
    </div>
  </div>
  <div style="background:#050E33;padding:16px 24px;${f}font-size:12px;color:#C9D3F5;line-height:1.5">
    <b style="color:#FFD21F">Created by Dr. Rohan Jowallah</b> · ${CREDIT}.<br>
    Headlines link to their original, free-to-read publishers. <a href="${SITE}" style="color:#FFD21F">Caribbean AI Watch</a>.<br>
    You are receiving this because you asked for the weekly briefing. To stop, reply with "unsubscribe".
  </div>
</div>`;
  }

  /* ---------- plain text for WhatsApp (*bold*, short) ---------- */
  function waText() {
    const line = (s) => `• ${s.title} (${s.source})`;
    return [
      `*Caribbean AI Watch: weekly AI briefing*`, `_${D.week}_`, ``,
      `*Caribbean this week*`, ...D.carib.map(line), ``,
      `*World stories that will reach us*`, ...D.world.map(line), ``,
      `*AI hotspot map*`,
      `🔺 Danger: ${D.red.join(", ") || "none"}`,
      `🔶 Potential danger: ${D.amber.join(", ") || "none"}`,
      `🟢 Precaution: ${D.green.join(", ") || "none"}`, ``,
      `Full briefing with links: ${SITE}digest.html`,
      `Free AI readiness snapshot: ${SITE}builder.html`, ``,
      `Created by Dr. Rohan Jowallah`,
    ].join("\n");
  }

  function render() {
    build();
    $("#dg-sub").textContent = `Week of ${D.week}. Written automatically from this week's trusted, free-to-read headlines; it refreshes with the news three times a day.`;
    $("#digest").innerHTML = emailHTML();
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(waText());
  }

  async function copy(kind) {
    const msg = $("#copy-msg");
    try {
      if (kind === "email") {
        const html = $("#digest").innerHTML;
        if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
          await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([waText()], { type: "text/plain" }) })]);
        } else {
          const r = document.createRange(); r.selectNodeContents($("#digest")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
          document.execCommand("copy"); sel.removeAllRanges();
        }
        msg.textContent = "Copied. Paste it into a new email (Gmail, Outlook or your mailing tool) and it keeps its layout and links.";
      } else {
        await navigator.clipboard.writeText(waText());
        msg.textContent = "Copied. Paste it into a WhatsApp chat or group.";
      }
    } catch (e) {
      msg.textContent = "Your browser blocked copying. Select the briefing below and copy it by hand.";
    }
  }
  $("#copy-email").addEventListener("click", () => copy("email"));
  $("#copy-wa").addEventListener("click", () => copy("wa"));

  /* ---------- sign-up: sends a request to the briefing inbox ---------- */
  const form = $("#sub-form");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#sub-name").value.trim(), email = $("#sub-email").value.trim(), org = $("#sub-org").value.trim(), msg = $("#sub-msg");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please enter a valid email address."; $("#sub-email").focus(); return; }
    if (!CONTACT) { msg.textContent = "Sign-up opens soon."; return; }
    const body = `Please add me to the Caribbean AI Watch weekly briefing.\n\nName: ${name}\nEmail: ${email}\nOrganisation or country: ${org}\n\nI agree to receive the weekly briefing and can unsubscribe at any time.`;
    location.href = `mailto:${CONTACT}?subject=${encodeURIComponent("Subscribe: Weekly AI Briefing")}&body=${encodeURIComponent(body)}`;
    msg.textContent = "Your email app is opening with your request filled in. Press Send to finish signing up.";
  });

  render();
  if (location.protocol.startsWith("http")) {
    fetch("data/news.json?t=" + Date.now()).then((r) => r.ok ? r.json() : null).then((d) => {
      if (d && d.fetched_at && (!NEWS.fetched_at || d.fetched_at > NEWS.fetched_at)) { NEWS = d; render(); }
    }).catch(() => {});
  }
})();
