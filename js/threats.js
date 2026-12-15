/* Caribbean AI Watch - Frontier Threats page: live news strips, print plan, contact link. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY = 86400000;
  let NEWS = window.NEWS_DATA || { items: [], global: [] };

  const TOPICS = {
    "#ft-news-crypto": /encrypt|cryptograph|quantum|decrypt|\bhack|hackers?\b|breach|ransomware|cyber|zero-day|vulnerab|password|malware|exploit/i,
    "#ft-news-elect": /election|electoral|\bvot(e|er|ers|ing)\b|ballot|candidate|political ad|disinformation|misinformation|propaganda|fake news|democra/i,
    "#ft-news-synth": /deepfake|deep fake|voice[- ]clon|cloned voice|synthetic|impersonat|avatar|companion|chatbot|\bAI toys?\b|children|child|teen|kids|sextortion|grooming|slop/i,
  };

  function fresh(items) {
    const now = Date.now();
    return (items || []).filter((i) => { const t = Date.parse(i.published); return t && now - t <= 7 * DAY && t - now < DAY; })
      .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  }
  function ago(iso) {
    const h = Math.max(0, (Date.now() - Date.parse(iso)) / 3600000);
    return h < 24 ? Math.max(1, Math.round(h)) + "h ago" : Math.floor(h / 24) + (Math.floor(h / 24) === 1 ? " day ago" : " days ago");
  }
  function render() {
    const all = [...fresh(NEWS.items).map((s) => ({ ...s, where: "Caribbean" })), ...fresh(NEWS.global).map((s) => ({ ...s, where: "World" }))];
    for (const [sel, rx] of Object.entries(TOPICS)) {
      const box = $(sel); if (!box) continue;
      const seen = new Set();
      const hits = all.filter((s) => rx.test(s.title) && !seen.has(s.title.toLowerCase()) && seen.add(s.title.toLowerCase()))
        .sort((a, b) => (a.where === "Caribbean" ? -1 : 0) - (b.where === "Caribbean" ? -1 : 0) || Date.parse(b.published) - Date.parse(a.published))
        .slice(0, 6);
      box.innerHTML = hits.length ? hits.map((s) => `<li class="story" style="--c:${s.where === "Caribbean" ? "#FFAE00" : "#19B4F0"}">
          <div class="tags"><span class="outlet">${s.where}</span></div>
          <h3><a href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></h3>
          <div class="src"><span>${esc(s.source)}</span><span class="age">${ago(s.published)}</span></div></li>`).join("")
        : `<li class="empty">No stories on this in the last 7 days from our trusted sources. This list updates three times a day.</li>`;
    }
  }

  const email = window.FW && FW.BRAND && FW.BRAND.contactEmail;
  if (email) $("#ft-contact").href = `mailto:${email}?subject=${encodeURIComponent("Session request: AI risks, deepfakes and child safety")}`;

  if (email && $("#rp-mail")) $("#rp-mail").href = `mailto:${email}?subject=${encodeURIComponent("Where to report: contacts for my country")}`;

  $("#ft-print").addEventListener("click", () => {
    document.body.classList.add("print-plan");
    window.print();
    setTimeout(() => document.body.classList.remove("print-plan"), 500);
  });

  render();
  if (location.protocol.startsWith("http")) {
    fetch("data/news.json?t=" + Date.now()).then((r) => r.ok ? r.json() : null).then((d) => {
      if (d && d.fetched_at && (!NEWS.fetched_at || d.fetched_at > NEWS.fetched_at)) { NEWS = d; render(); }
    }).catch(() => {});
  }
})();
