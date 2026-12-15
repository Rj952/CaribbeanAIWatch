/* Caribbean AI Watch - AI buying checklist. Answers stay in this browser only. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const KEY = "caw-checklist-v1";

  // must: a "No" here means do not sign yet. ask: the question to send the vendor.
  const AREAS = [
    { id: "need", name: "Need and purpose", items: [
      { q: "We can say in one sentence what problem this AI solves.", why: "Buying AI because it is fashionable wastes money and staff time.", ask: "Show us evidence this tool solved the same problem for a similar organisation.", must: true },
      { q: "We know whether it makes or shapes decisions about people (jobs, loans, grades, health, benefits, policing).", why: "These are high-risk uses in the EU AI Act and need extra care.", ask: "Is this tool used to make or support decisions about individuals? Which ones?", must: true },
      { q: "We have compared it with a cheaper or non-AI option.", why: "Sometimes a simple form or a trained staff member is safer and cheaper.", ask: "What does this do that a standard, non-AI system cannot?" },
    ]},
    { id: "data", name: "Data and sovereignty", items: [
      { q: "We know exactly what data goes into the system.", why: "You cannot protect what you have not listed.", ask: "List every type of data the system collects, stores or sends.", must: true },
      { q: "We know which country our data is stored and processed in.", why: "Data held abroad falls under foreign law and foreign access.", ask: "In which countries, and with which subcontractors, will our data be stored and processed?", must: true },
      { q: "The vendor will not use our data to train its models without written permission.", why: "Your records could end up shaping a product sold to others.", ask: "Confirm in the contract that our data will not train your models or anyone else's.", must: true },
      { q: "It complies with our national data protection law.", why: "Jamaica, Barbados and others now have data protection regulators.", ask: "How does your service meet our national data protection law? Will you sign a data processing agreement?", must: true },
      { q: "We can export all our data and have it deleted when we leave.", why: "Without this you are locked in for good.", ask: "In what format can we export our data, and how is deletion confirmed?" },
    ]},
    { id: "people", name: "Fairness and accuracy", items: [
      { q: "It has been tested on Caribbean people, accents, names and language (including Patois or Creole where relevant).", why: "Tools trained abroad often work worse for our voices, faces and names.", ask: "Show test results for Caribbean users, accents and names." },
      { q: "We know its error rate and what happens when it is wrong.", why: "Every AI makes mistakes; the question is who pays for them.", ask: "What is the measured error rate, and how were errors handled for other clients?", must: true },
      { q: "It has been checked for bias against groups (gender, age, disability, area, income).", why: "Unfair outcomes can breach equality and public-service duties.", ask: "Provide your most recent bias or fairness testing report." },
    ]},
    { id: "human", name: "Human control", items: [
      { q: "A trained person can review and override every important output.", why: "AI should support staff decisions, not replace accountability.", ask: "How do our staff review, correct and override the system's outputs?", must: true },
      { q: "People affected can ask questions and appeal.", why: "Citizens, students and customers deserve to know and to challenge.", ask: "How can an affected person get an explanation and a human review?" },
      { q: "Staff will be trained before it goes live.", why: "Untrained staff over-trust AI or misuse it.", ask: "What training is included, and is it available locally or online?" },
    ]},
    { id: "sec", name: "Security", items: [
      { q: "The vendor holds an independent security certification (for example ISO 27001 or SOC 2).", why: "It shows outside auditors have checked their security.", ask: "Provide current security certificates and the latest independent audit summary." },
      { q: "The vendor must tell us about any breach within an agreed time (for example 72 hours).", why: "Late notice turns a breach into a crisis.", ask: "Agree in the contract to notify us of any incident within 72 hours.", must: true },
      { q: "Access is protected with two-step login and activity logs.", why: "Stolen passwords are the most common way in.", ask: "Do you support two-step login, role-based access and audit logs for our account?" },
      { q: "The vendor has a plan for quantum-safe encryption.", why: "Long-lived records need protection from future code-breaking.", ask: "What is your timetable for moving to post-quantum encryption?" },
    ]},
    { id: "cont", name: "If the AI stops", items: [
      { q: "We can keep working if the system is down, offline or switched off.", why: "Outages, hurricanes, sanctions or a vendor closing can stop the service overnight.", ask: "What happens to our service and data if you have an outage or leave the market?", must: true },
      { q: "The contract fixes the price, or limits increases, for its full term.", why: "Once you depend on a tool, prices can rise sharply.", ask: "What price protections and notice periods apply to changes?" },
      { q: "There is local or regional support in our time zone.", why: "Help that only arrives tomorrow is no help in a crisis.", ask: "Who supports us locally, in which time zone, and with what response times?" },
    ]},
    { id: "open", name: "Openness", items: [
      { q: "We will tell the public, students or customers that AI is being used.", why: "Hidden AI erodes trust when it comes to light.", ask: "Can you supply plain-language wording to explain the tool to the people it affects?" },
      { q: "We will record this tool in a register of AI systems we use.", why: "Leaders cannot manage risks they cannot see.", ask: "Provide a one-page summary of the system, its data and its risks for our register." },
    ]},
  ];

  const ALL = AREAS.flatMap((a) => a.items.map((it, i) => ({ ...it, area: a.name, key: `${a.id}-${i}` })));
  let ans = {};
  try { ans = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { ans = {}; }

  const OPTS = [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]];
  $("#ck-areas").innerHTML = AREAS.map((a) => `
    <fieldset class="ck-area"><legend>${esc(a.name)}</legend>
      ${a.items.map((it, i) => { const k = `${a.id}-${i}`; return `
      <div class="ck-item" role="radiogroup" aria-labelledby="q-${k}">
        <div class="ck-q"><p id="q-${k}">${it.must ? '<span class="ck-must">Must-have</span> ' : ""}${esc(it.q)}</p><p class="ck-why">${esc(it.why)}</p></div>
        <div class="ck-opts">${OPTS.map(([v, l]) => `<label class="ck-opt ${v}"><input type="radio" name="${k}" value="${v}" ${ans[k] === v ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>
      </div>`; }).join("")}
    </fieldset>`).join("");

  function result() {
    const done = ALL.filter((i) => ans[i.key]).length;
    const mustNo = ALL.filter((i) => i.must && ans[i.key] === "no");
    const gaps = ALL.filter((i) => ans[i.key] === "no" || ans[i.key] === "unsure");
    const yes = ALL.filter((i) => ans[i.key] === "yes").length;
    let level, title, msg;
    if (done < ALL.length) { level = "wait"; title = `${done} of ${ALL.length} answered`; msg = "Answer every question to see your verdict. Your answers stay on this device."; }
    else if (mustNo.length) { level = "red"; title = "Do not sign yet"; msg = `${mustNo.length} must-have ${mustNo.length === 1 ? "protection is" : "protections are"} missing. Get these fixed in writing before you buy.`; }
    else if (gaps.length > 4) { level = "amber"; title = "Proceed with caution"; msg = `No must-haves failed, but ${gaps.length} questions are open. Send the vendor the questions below and get answers in the contract.`; }
    else { level = "green"; title = "Ready to negotiate"; msg = gaps.length ? `Strong position. Close the remaining ${gaps.length} open ${gaps.length === 1 ? "question" : "questions"} before signing.` : "Every check passed. Keep this record with the contract and review it each year."; }
    const box = $("#ck-result");
    box.className = "ck-result " + level;
    $("#ck-title").textContent = title;
    $("#ck-msg").textContent = msg;
    $("#ck-score").textContent = `${yes} yes · ${ALL.filter((i) => ans[i.key] === "no").length} no · ${ALL.filter((i) => ans[i.key] === "unsure").length} not sure`;
    $("#ck-bar").style.width = Math.round((done / ALL.length) * 100) + "%";
    const list = $("#ck-asks");
    list.innerHTML = gaps.length ? gaps.sort((a, b) => (b.must ? 1 : 0) - (a.must ? 1 : 0)).map((i) => `<li>${i.must ? "<b>[Must-have]</b> " : ""}${esc(i.ask)}</li>`).join("")
      : `<li class="ck-none">${done ? "No open questions yet." : "Questions for the vendor will appear here as you answer No or Not sure."}</li>`;
    $("#ck-copy").disabled = !gaps.length;
  }

  $("#ck-areas").addEventListener("change", (e) => {
    if (e.target.type !== "radio") return;
    ans[e.target.name] = e.target.value;
    try { localStorage.setItem(KEY, JSON.stringify(ans)); } catch (err) {}
    result();
  });

  $("#ck-reset").addEventListener("click", () => {
    ans = {}; try { localStorage.removeItem(KEY); } catch (err) {}
    document.querySelectorAll("#ck-areas input").forEach((i) => { i.checked = false; });
    result(); $("#ck-msg2").textContent = "Answers cleared.";
  });

  $("#ck-copy").addEventListener("click", async () => {
    const tool = $("#ck-tool").value.trim();
    const items = [...document.querySelectorAll("#ck-asks li")].map((li, n) => `${n + 1}. ${li.textContent}`).join("\n");
    const text = `Questions about ${tool || "your AI product"}\n\nBefore we proceed, please answer the following in writing:\n\n${items}\n\nThank you.`;
    try { await navigator.clipboard.writeText(text); $("#ck-msg2").textContent = "Vendor questions copied. Paste them into an email."; }
    catch (err) { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); $("#ck-msg2").textContent = "Vendor questions copied."; }
  });

  $("#ck-print").addEventListener("click", () => window.print());
  result();

  const email = window.FW && FW.BRAND && FW.BRAND.contactEmail;
  if (email) $("#ck-help").href = `mailto:${email}?subject=${encodeURIComponent("Help reviewing an AI purchase")}`;
})();
