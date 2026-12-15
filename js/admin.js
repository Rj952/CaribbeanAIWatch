/* Caribbean AI Watch — private admin view of readers and downloads.
   The data comes from the database function caw_admin_report(), which refuses
   anyone not listed in caw_admins. This page holds no secrets. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fmtDate = function (d) { return d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"; };
  var fmtTime = function (d) { return d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"; };
  var status = $("#ad-status");
  var data = null;

  function say(msg, kind) { status.textContent = msg || ""; status.className = "la-msg" + (kind ? " " + kind : ""); }
  function show(id) { ["#ad-signin", "#ad-denied", "#ad-panel"].forEach(function (s) { $(s).hidden = s !== id; }); }

  var sb = window.CAW_SB;
  if (!sb) { say("The sign-in service could not load. Please refresh the page.", "err"); return; }

  function signOut() { sb.auth.signOut().then(function () { location.reload(); }); }
  $("#ad-signout").addEventListener("click", signOut);
  $("#ad-signout2").addEventListener("click", signOut);

  function count(list, key) {
    var m = {};
    list.forEach(function (r) { var k = r[key] || "Not given"; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
  }
  function bars(el, rows) {
    if (!rows.length) { el.innerHTML = '<li class="fine">No readers yet.</li>'; return; }
    var max = rows[0][1];
    el.innerHTML = rows.map(function (r) {
      return '<li><span class="ad-k">' + esc(r[0]) + '</span><span class="ad-v">' + r[1] + '</span><span class="ad-track" aria-hidden="true"><span style="width:' + Math.max(4, Math.round(r[1] / max * 100)) + '%"></span></span></li>';
    }).join("");
  }
  function tiles(readers, downloads) {
    var month = Date.now() - 30 * 86400000;
    var t = [
      ["Readers", readers.length],
      ["Confirmed email", readers.filter(function (r) { return r.confirmed; }).length],
      ["Want updates", readers.filter(function (r) { return r.consent_updates; }).length],
      ["Downloads", downloads.length],
      ["Downloads, last 30 days", downloads.filter(function (d) { return new Date(d.created_at) >= month; }).length]
    ];
    $("#ad-tiles").innerHTML = t.map(function (x) { return '<li><b>' + x[1] + '</b><span>' + esc(x[0]) + '</span></li>'; }).join("");
  }
  function table() {
    var q = $("#ad-search").value.trim().toLowerCase();
    var list = data.readers.filter(function (r) {
      return !q || [r.full_name, r.email, r.organisation, r.country, r.sector].join(" ").toLowerCase().indexOf(q) > -1;
    });
    $("#ad-count").textContent = list.length + " of " + data.readers.length + " readers";
    $("#ad-rows").innerHTML = list.length ? list.map(function (r) {
      return "<tr><td>" + esc(r.full_name) + "</td><td>" + esc(r.email) + "</td><td>" + esc(r.organisation || "—") + "</td><td>" + esc(r.country) + "</td><td>" + esc(r.sector) +
        "</td><td>" + (r.consent_updates ? "Yes" : "No") + "</td><td>" + (r.confirmed ? "Yes" : "Not yet") + "</td><td>" + fmtDate(r.created_at) + "</td><td>" + r.downloads + "</td></tr>";
    }).join("") : '<tr><td colspan="9" class="fine">' + (data.readers.length ? "No readers match that search." : "No readers have registered yet.") + "</td></tr>";
  }
  function recent() {
    var byId = {};
    data.readers.forEach(function (r) { byId[r.id] = r; });
    var list = data.downloads.slice(0, 25);
    $("#ad-recent").innerHTML = list.length ? list.map(function (d) {
      var r = byId[d.reader_id] || {};
      return "<li><b>" + esc(r.full_name || "Deleted reader") + "</b> · " + esc(d.file_path.split("/").pop()) + ' <span class="fine">' + fmtTime(d.created_at) + "</span></li>";
    }).join("") : '<li class="fine">No downloads yet.</li>';
  }
  function render() {
    tiles(data.readers, data.downloads);
    bars($("#ad-country"), count(data.readers, "country"));
    bars($("#ad-sector"), count(data.readers, "sector"));
    table();
    recent();
    $("#ad-time").textContent = fmtTime(data.generated_at);
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formulas
    return '"' + s.replace(/"/g, '""') + '"';
  }
  $("#ad-csv").addEventListener("click", function () {
    var head = ["Name", "Email", "Organisation", "Country", "Sector", "Wants updates", "Email confirmed", "Joined", "Last sign-in", "Downloads"];
    var lines = [head.map(csvCell).join(",")].concat(data.readers.map(function (r) {
      return [r.full_name, r.email, r.organisation, r.country, r.sector, r.consent_updates ? "Yes" : "No", r.confirmed ? "Yes" : "No",
        (r.created_at || "").slice(0, 10), (r.last_sign_in || "").slice(0, 10), r.downloads].map(csvCell).join(",");
    }));
    var blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "caw-readers-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $("#ad-copy").addEventListener("click", function () {
    var msg = $("#ad-copy-msg");
    var emails = data.readers.filter(function (r) { return r.consent_updates && r.confirmed && r.email; }).map(function (r) { return r.email; });
    if (!emails.length) { msg.textContent = "No confirmed readers have asked for updates yet."; msg.className = "la-msg"; return; }
    navigator.clipboard.writeText(emails.join(", ")).then(function () {
      msg.textContent = emails.length + " email" + (emails.length > 1 ? "s" : "") + " copied. Paste them into the BCC line, never To or CC.";
      msg.className = "la-msg ok";
    }, function () { msg.textContent = "Could not copy. Use the CSV instead."; msg.className = "la-msg err"; });
  });
  $("#ad-search").addEventListener("input", function () { if (data) table(); });

  function load() {
    say("Loading…");
    return sb.rpc("caw_admin_report").then(function (res) {
      if (res.error) {
        if (/not_authorised/.test(res.error.message || "")) { say(""); show("#ad-denied"); return; }
        say("Could not load the data: " + res.error.message, "err"); return;
      }
      data = res.data;
      say("");
      show("#ad-panel");
      render();
    });
  }
  $("#ad-refresh").addEventListener("click", load);

  sb.auth.getSession().then(function (r) {
    var s = r.data && r.data.session;
    if (!s) { say(""); show("#ad-signin"); return; }
    $("#ad-who").textContent = s.user.email;
    $("#ad-who2").textContent = s.user.email;
    load();
  });
})();
