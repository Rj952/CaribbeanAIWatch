/* "Cite this page": adds ready-made APA 7, MLA 9, Chicago and BibTeX citations to the footer. */
(function () {
  "use strict";
  const foot = document.querySelector("footer.foot .wrap");
  if (!foot) return;

  const SITE = "Caribbean AI Watch";
  const BASE = "https://rj952.github.io/CaribbeanAIWatch/";
  const YEAR = 2026; // year the current content was published or last revised
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Title: the part of <title> before " — ", or the tagline on the homepage.
  const parts = document.title.split(" — ");
  const title = parts[0] === SITE ? (parts[1] || SITE) : parts[0];

  // APA 7 uses sentence case for page titles; keep acronyms and place names capitalised.
  const KEEP = /^(AI|BPO|CARICOM|Caribbean|Jamaica|Barbados|Trinidad|Tobago|Guyana|Bahamas|Watch)$/;
  const sentence = title.split(" ").map((w, i) => (i === 0 || KEEP.test(w) || /^[A-Z]{2,}$/.test(w)) ? w : w.toLowerCase()).join(" ");

  // URL: the real address when published (works with a future custom domain); the canonical one when previewing.
  const live = /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const page = (location.pathname.split("/").pop() || "index.html");
  const url = live ? location.origin + location.pathname : BASE + page;
  const shortUrl = url.replace(/^https?:\/\//, "");

  const d = new Date();
  const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MLA_M = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  const longDate = `${M[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  // Pages whose content changes constantly need a retrieval date in APA.
  const changing = /^(index\.html|research\.html|digest\.html)?$/.test(page) || page === "";

  const styles = [
    { id: "APA 7", html: `Jowallah, R. (${YEAR}). <i>${esc(sentence)}</i>. ${SITE}. ${changing ? `Retrieved ${longDate}, from ` : ""}${esc(url)}` },
    { id: "MLA 9", html: `Jowallah, Rohan. “${esc(title)}.” <i>${SITE}</i>, ${YEAR}, ${esc(shortUrl)}. Accessed ${d.getDate()} ${MLA_M[d.getMonth()]} ${d.getFullYear()}.` },
    { id: "Chicago", html: `Jowallah, Rohan. “${esc(title)}.” ${SITE}. ${YEAR}. Accessed ${longDate}. ${esc(url)}.` },
    { id: "BibTeX", html: esc(`@misc{jowallah${YEAR}${page.replace(/\.html$/, "").replace(/\W/g, "") || "index"},\n  author = {Jowallah, Rohan},\n  title = {${title}},\n  howpublished = {${SITE}},\n  year = {${YEAR}},\n  url = {${url}},\n  note = {Accessed ${d.toISOString().slice(0, 10)}}\n}`), pre: true },
  ];

  const box = document.createElement("details");
  box.className = "cite";
  box.innerHTML = `<summary>Cite this page</summary>
    <div class="cite-body">
      ${styles.map((s, i) => `<div class="cite-row">
        <p class="cite-k">${s.id}</p>
        ${s.pre ? `<pre class="cite-t" id="cite-${i}">${s.html}</pre>` : `<p class="cite-t" id="cite-${i}">${s.html}</p>`}
        <button type="button" class="cite-copy" data-i="${i}">Copy<span class="visually-hidden"> ${s.id} citation</span></button>
      </div>`).join("")}
      <p class="fine cite-note" role="status" aria-live="polite">Check the citation against your style guide; some institutions vary the format.</p>
    </div>`;
  foot.appendChild(box);

  box.addEventListener("click", async (e) => {
    const b = e.target.closest(".cite-copy"); if (!b) return;
    const el = document.getElementById("cite-" + b.dataset.i);
    const text = el.innerText.trim(), html = el.innerHTML;
    try {
      if (window.ClipboardItem && navigator.clipboard.write) {
        // Rich copy keeps the italics when pasted into Word or Google Docs.
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]);
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch (err) {
      const r = document.createRange(); r.selectNodeContents(el);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand("copy"); } catch (e2) { /* text stays selected for manual copy */ }
    }
    box.querySelector(".cite-note").textContent = `${styles[b.dataset.i].id} citation copied.`;
    b.textContent = "Copied";
    setTimeout(() => { b.innerHTML = `Copy<span class="visually-hidden"> ${styles[b.dataset.i].id} citation</span>`; }, 2000);
  });
})();
