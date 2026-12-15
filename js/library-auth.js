/* Caribbean AI Watch — reader accounts for gated publications (Supabase Auth).
   Public key only: the publishable key is safe in the browser; access is enforced
   by row-level security and a private storage bucket. */
(function () {
  "use strict";
  var SB_URL = "https://yjtahynkggizwtuuuvuw.supabase.co";
  var SB_KEY = "sb_publishable_6bciSgUeyiSManbbgs5_jA_3K1kT5Q8";
  var BUCKET = "caw-publications";
  var APP = "caribbeanaiwatch";

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function base() {
    var p = location.pathname.replace(/[^/]*$/, "");
    return location.origin + p;
  }
  function say(el, msg, kind) {
    if (!el) return;
    el.textContent = msg || "";
    el.className = "la-msg" + (kind ? " " + kind : "");
  }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || "Please wait…"; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }
  function friendly(err) {
    var m = (err && (err.message || err.error_description)) || String(err || "");
    if (/invalid login/i.test(m)) return "That email and password do not match an account. Check them, or reset your password.";
    if (/email not confirmed/i.test(m)) return "Please confirm your email first. Check your inbox (and spam folder) for the link we sent.";
    if (/already registered|already exists/i.test(m)) return "This email already has an account, perhaps from one of our partner learning services. Use the Sign in tab with that password (or reset it), and we will ask you for a few details the first time.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts just now. Please wait a few minutes and try again.";
    if (/password/i.test(m) && /(6|8|characters|short|weak)/i.test(m)) return "Please choose a stronger password of at least 8 characters.";
    if (/fetch|network/i.test(m)) return "We could not reach the sign-in service. Check your connection and try again.";
    return m || "Something went wrong. Please try again.";
  }

  if (!window.supabase || !window.supabase.createClient) {
    $$(".la-needs-js").forEach(function (el) { el.hidden = false; el.textContent = "The sign-in service could not load. Please refresh the page, or try another browser."; });
    return;
  }
  var sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" }
  });
  window.CAW_SB = sb;

  /* ---------- shared: reader profile ---------- */
  // Accounts are shared with partner apps, so a signed-in person may have no Caribbean AI Watch profile yet.
  async function hasProfile(user) {
    try {
      var r = await sb.from("caw_readers").select("full_name").eq("id", user.id).maybeSingle();
      if (r.error) return { ok: true, name: "" }; // do not lock people out on a lookup error
      return { ok: !!r.data, name: (r.data && r.data.full_name) || "" };
    } catch (e) { return { ok: true, name: "" }; }
  }
  function nextPage() {
    var next = new URLSearchParams(location.search).get("next");
    return next && /^[a-z0-9-]+\.html$/i.test(next) ? next : "";
  }

  /* ---------- shared: header account link ---------- */
  function paintNav(session) {
    $$("[data-la-nav]").forEach(function (a) {
      a.textContent = session ? "My account" : "Sign in";
    });
  }

  /* ---------- account.html ---------- */
  function initAccount() {
    var root = $("#la-account");
    if (!root) return;
    var tabs = $$("[role=tab]", root), panels = $$("[role=tabpanel]", root);
    function show(id) {
      tabs.forEach(function (t) {
        var on = t.getAttribute("aria-controls") === id;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) { p.hidden = p.id !== id; });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(t.getAttribute("aria-controls")); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); n.focus(); n.click(); }
      });
    });
    $$("[data-la-show]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); show(b.getAttribute("data-la-show")); var f = $("#" + b.getAttribute("data-la-show") + " input"); if (f) f.focus(); });
    });

    var signedIn = $("#la-signed-in"), forms = $("#la-forms"), profile = $("#la-profile");
    // the profile form reuses the register form's country and sector lists
    [["#rg-country", "#pf-country"], ["#rg-sector", "#pf-sector"]].forEach(function (p) {
      var from = $(p[0]), to = $(p[1]);
      if (from && to) to.innerHTML = from.innerHTML;
    });
    async function paint() {
      var s = (await sb.auth.getSession()).data.session;
      paintNav(s);
      if (s) {
        forms.hidden = true;
        var who = s.user.email, pf = await hasProfile(s.user);
        if (!pf.ok) {
          signedIn.hidden = true; profile.hidden = false;
          $("#la-pf-who").textContent = who;
          var nm = $("#pf-name");
          if (!nm.value && s.user.user_metadata && s.user.user_metadata.full_name) nm.value = String(s.user.user_metadata.full_name).slice(0, 120);
          return;
        }
        profile.hidden = true; signedIn.hidden = false;
        $("#la-who").textContent = pf.name ? pf.name + " (" + who + ")" : who;
      } else {
        forms.hidden = false; signedIn.hidden = true; profile.hidden = true;
      }
    }

    // Register
    $("#la-reg-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = e.target, msg = $("#la-reg-msg"), btn = $("button[type=submit]", f);
      var pw = f.password.value, pw2 = f.password2.value;
      if (pw.length < 8) return say(msg, "Please choose a password of at least 8 characters.", "err");
      if (pw !== pw2) return say(msg, "The two passwords do not match.", "err");
      if (!f.terms.checked) return say(msg, "Please agree to the privacy notice to create an account.", "err");
      busy(btn, true, "Creating account…"); say(msg, "");
      try {
        var res = await sb.auth.signUp({
          email: f.email.value.trim(), password: pw,
          options: {
            emailRedirectTo: base() + "publications.html",
            data: {
              app: APP, full_name: f.full_name.value.trim(), organisation: f.organisation.value.trim(),
              country: f.country.value, sector: f.sector.value,
              consent_terms: true, consent_updates: !!f.updates.checked
            }
          }
        });
        if (res.error) throw res.error;
        // Supabase returns a user with no identities when the email is already registered
        if (res.data.user && res.data.user.identities && res.data.user.identities.length === 0) {
          throw new Error("already registered");
        }
        f.reset();
        if (res.data.session) { say(msg, "Account created. You are signed in.", "ok"); paint(); }
        else say(msg, "Almost done. We have emailed a confirmation link to you. Open it to finish registering, then you can download publications. Check your spam folder if it does not arrive within a few minutes.", "ok");
      } catch (err) { say(msg, friendly(err), "err"); }
      busy(btn, false);
    });

    // Sign in
    $("#la-in-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = e.target, msg = $("#la-in-msg"), btn = $("button[type=submit]", f);
      busy(btn, true, "Signing in…"); say(msg, "");
      try {
        var res = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
        if (res.error) throw res.error;
        f.reset();
        var next = nextPage();
        if (next && (await hasProfile(res.data.user)).ok) { location.href = next; return; }
        say(msg, "", ""); paint();
      } catch (err) { say(msg, friendly(err), "err"); }
      busy(btn, false);
    });

    // Forgot password
    $("#la-reset-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = e.target, msg = $("#la-reset-msg"), btn = $("button[type=submit]", f);
      busy(btn, true, "Sending…"); say(msg, "");
      try {
        var res = await sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: base() + "account.html" });
        if (res.error) throw res.error;
        say(msg, "If that email has an account, a reset link is on its way. Check your inbox and spam folder.", "ok");
      } catch (err) { say(msg, friendly(err), "err"); }
      busy(btn, false);
    });

    // New password after reset link
    $("#la-newpw-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = e.target, msg = $("#la-newpw-msg"), btn = $("button[type=submit]", f);
      if (f.password.value.length < 8) return say(msg, "Please choose a password of at least 8 characters.", "err");
      busy(btn, true, "Saving…");
      try {
        var res = await sb.auth.updateUser({ password: f.password.value });
        if (res.error) throw res.error;
        say(msg, "Password updated. You are signed in.", "ok");
        setTimeout(function () { $("#la-newpw").hidden = true; paint(); }, 1200);
      } catch (err) { say(msg, friendly(err), "err"); }
      busy(btn, false);
    });

    $("#la-signout").addEventListener("click", async function () {
      await sb.auth.signOut(); paint();
    });
    $("#la-pf-signout").addEventListener("click", async function () {
      await sb.auth.signOut(); paint();
    });

    // Finish profile (the account already existed in a partner app)
    $("#la-pf-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = e.target, msg = $("#la-pf-msg"), btn = $("button[type=submit]", f);
      var name = f.full_name.value.trim();
      if (!name) return say(msg, "Please enter your name.", "err");
      if (!f.country.value || !f.sector.value) return say(msg, "Please choose your country and sector.", "err");
      if (!f.terms.checked) return say(msg, "Please agree to the privacy notice to continue.", "err");
      busy(btn, true, "Saving…"); say(msg, "");
      try {
        var s = (await sb.auth.getSession()).data.session;
        if (!s) throw new Error("Your sign-in has expired. Please sign in again.");
        var res = await sb.from("caw_readers").insert({
          id: s.user.id, full_name: name, organisation: f.organisation.value.trim() || null,
          country: f.country.value, sector: f.sector.value,
          consent_terms: true, consent_updates: !!f.updates.checked
        });
        if (res.error && !/duplicate|23505/i.test(res.error.message + " " + res.error.code)) throw res.error;
        busy(btn, false);
        var next = nextPage();
        if (next) { location.href = next; return; }
        say(msg, "", ""); paint();
        return;
      } catch (err) { say(msg, friendly(err), "err"); }
      busy(btn, false);
    });

    sb.auth.onAuthStateChange(function (event) {
      if (event === "PASSWORD_RECOVERY") {
        forms.hidden = true; signedIn.hidden = true; $("#la-newpw").hidden = false;
        $("#la-newpw input").focus();
        return;
      }
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") paint();
    });
    if (location.hash === "#register") show("la-p-reg");
    paint();
  }

  /* ---------- publications.html ---------- */
  function initPublications() {
    var items = $$("[data-pub]");
    if (!items.length) return;
    async function paint() {
      var s = (await sb.auth.getSession()).data.session;
      paintNav(s);
      var ready = !!s && (await hasProfile(s.user)).ok;
      $$(".la-gate-out").forEach(function (el) { el.hidden = !!s; });
      $$(".la-gate-in").forEach(function (el) { el.hidden = !ready; });
      $$(".la-gate-profile").forEach(function (el) { el.hidden = !s || ready; });
      var st = $("#la-status");
      if (st) st.textContent = !s ? "Free registration is needed to download PDFs."
        : ready ? "Signed in as " + s.user.email + "." : "Signed in as " + s.user.email + ". Please finish your free profile to download.";
    }
    items.forEach(function (card) {
      var btn = $(".la-dl", card), msg = $(".la-msg", card);
      if (!btn) return;
      btn.addEventListener("click", async function () {
        var path = card.getAttribute("data-pub");
        busy(btn, true, "Preparing download…"); say(msg, "");
        try {
          var res = await sb.storage.from(BUCKET).createSignedUrl(path, 120, { download: path.split("/").pop() });
          if (res.error) throw res.error;
          sb.from("caw_downloads").insert({ file_path: path }).then(function () {}, function () {});
          location.href = res.data.signedUrl;
          say(msg, "Your download has started.", "ok");
        } catch (err) {
          var m = friendly(err);
          if (/not found|object/i.test(m)) m = "This file is being updated. Please try again later.";
          say(msg, m, "err");
        }
        busy(btn, false);
      });
    });
    sb.auth.onAuthStateChange(function () { paint(); });
    paint();
  }

  function init() {
    initAccount();
    initPublications();
    if (!$("#la-account") && !$$("[data-pub]").length) {
      sb.auth.getSession().then(function (r) { paintNav(r.data.session); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
