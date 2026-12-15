/* Open Research Library: renders data/papers.json (built weekly from OpenAlex). */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PAGE = 20;
  const TYPE = { preprint: "Preprint", review: "Review", "book-chapter": "Book chapter", book: "Book", report: "Report", dissertation: "Thesis", article: "Article" };
  let data = null, topic = "all", shown = PAGE;

  const email = window.FW && FW.BRAND && FW.BRAND.contactEmail;
  if (email) $("#rs-mail").href = `mailto:${email}?subject=${encodeURIComponent("Paper for the Open Research Library")}`;

  function chips() {
    const counts = {};
    data.items.forEach((p) => p.topics.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    const list = [{ id: "all", label: "All topics", n: data.items.length }]
      .concat(data.topics.filter((t) => counts[t.id]).map((t) => ({ id: t.id, label: t.label, n: counts[t.id] })));
    $("#rs-chips").innerHTML = list.map((t) =>
      `<button type="button" class="rs-chip" data-t="${t.id}" aria-pressed="${t.id === topic}">${esc(t.label)} <span>${t.n}</span></button>`).join("");
  }

  function render() {
    const q = $("#rs-q").value.trim().toLowerCase();
    const focus = $("#rs-focus").checked;
    const sort = $("#rs-sort").value;
    let items = data.items.filter((p) =>
      (topic === "all" || p.topics.includes(topic)) && (!focus || p.focus) &&
      (!q || `${p.title} ${p.authors} ${p.source} ${p.summary}`.toLowerCase().includes(q)));
    items = items.slice().sort((a, b) =>
      sort === "cites" ? b.cites - a.cites :
      sort === "new" ? String(b.date).localeCompare(String(a.date)) :
      (b.focus - a.focus) || String(b.date).localeCompare(String(a.date)));
    $("#rs-count").textContent = items.length ? `${items.length} paper${items.length === 1 ? "" : "s"}` : "No papers match. Try another word or topic.";
    const label = Object.fromEntries(data.topics.map((t) => [t.id, t.label]));
    $("#rs-list").innerHTML = items.slice(0, shown).map((p) => `
      <li class="rs-item">
        <h3><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></h3>
        <p class="rs-meta">${esc(p.authors)}${p.authors ? " · " : ""}${esc(p.source)} · ${esc(p.year)}</p>
        ${p.summary ? `<p class="rs-sum">${esc(p.summary)}</p>` : ""}
        <p class="rs-tags">
          <span class="rs-type${p.type === "preprint" ? " pre" : ""}">${TYPE[p.type] || "Paper"}</span>
          ${p.topics.map((t) => `<span>${esc(label[t] || t)}</span>`).join("")}
          ${p.cites ? `<span class="rs-cites">Cited ${p.cites}×</span>` : ""}
          <a class="rs-read" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Read free<span class="visually-hidden">: ${esc(p.title)}</span> →</a>
        </p>
      </li>`).join("");
    $("#rs-more").hidden = items.length <= shown;
  }

  function start(d) {
    if (!d || !d.items || !d.items.length) { $("#rs-updated").textContent = "The library could not load. Please refresh."; return; }
    data = d;
    const when = new Date(d.updated.replace("Z", ":00Z"));
    $("#rs-updated").textContent = `${d.items.length} free papers · last refreshed ${isNaN(when) ? d.updated : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
    chips(); render();
  }

  $("#rs-chips").addEventListener("click", (e) => {
    const b = e.target.closest(".rs-chip"); if (!b) return;
    topic = b.dataset.t; shown = PAGE;
    document.querySelectorAll(".rs-chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
    render();
  });
  ["#rs-q", "#rs-sort", "#rs-focus"].forEach((s) => $(s).addEventListener(s === "#rs-q" ? "input" : "change", () => { shown = PAGE; render(); }));
  $("#rs-more").addEventListener("click", () => { shown += PAGE; render(); });

  start(window.PAPERS);
  if (location.protocol.startsWith("http")) {
    fetch("data/papers.json?t=" + Date.now()).then((r) => r.ok ? r.json() : null).then((d) => {
      if (d && (!data || d.updated !== data.updated)) start(d);
    }).catch(() => {});
  }
})();
