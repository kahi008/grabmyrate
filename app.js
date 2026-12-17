/* GrabMyRate: analytics and the two-step waitlist form.
   Uses the same GA4 property and Meta pixel as the featured home's site, so people who join
   here can be shown the house ads. Signups fire their own events (GA4 "sign_up", Meta
   "CompleteRegistration"), never "Lead", so the house lead counts stay clean. */
(function () {
  "use strict";
  var GA4_ID = "G-ZVZDC6PYSN";
  var META_PIXEL_ID = "1153046920535074";
  var WEB3FORMS_KEY = "ebda5fcd-73cc-429d-9e97-d25fcb842750";
  var isTest = /[?&]formtest=1/.test(location.search);

  var afterLoad = function (fn) {
    if (document.readyState === "complete") setTimeout(fn, 0);
    else window.addEventListener("load", function () { setTimeout(fn, 0); });
  };
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID, { site: "grabmyrate", linker: { domains: ["grabmyrate.com", "myhawaiidreamhome.com"] } });
  afterLoad(function () {
    var s = document.createElement("script"); s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
    document.head.appendChild(s);
  });
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
    afterLoad(function () { t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); });
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", META_PIXEL_ID);
  window.fbq("track", "PageView");

  /* Microsoft Clarity heat maps and session replays. Same project as the featured home's
     site; every visit here is tagged site=grabmyrate so the two can be filtered apart. */
  var CLARITY_ID = "zldupywu0n";
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    afterLoad(function () {
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    });
  })(window, document, "clarity", "script", CLARITY_ID);
  window.clarity("set", "site", "grabmyrate");

  var send = function (name, params) { window.gtag("event", name, params || {}); };

  /* Which ad or site brought the visitor, so each signup says where it came from */
  var src = null;
  try { src = JSON.parse(sessionStorage.getItem("gmr_src") || "null"); } catch (e) {}
  if (!src) {
    var q = new URLSearchParams(location.search), ref = document.referrer || "";
    src = {
      ad_source: q.get("utm_source") || (q.get("gclid") ? "google ads" : q.get("fbclid") ? "facebook" : (ref && ref.indexOf(location.hostname) < 0 ? ref.replace(/^https?:\/\//, "").split("/")[0] : "direct")),
      ad_name: q.get("utm_content") || "", ad_campaign: q.get("utm_campaign") || "",
      ad_keyword: q.get("utm_term") || "", landing_page: location.pathname
    };
    try { sessionStorage.setItem("gmr_src", JSON.stringify(src)); } catch (e) {}
  }
  var source = function () {
    var out = {};
    Object.keys(src || {}).forEach(function (k) { if (src[k]) out[k] = String(src[k]).slice(0, 120); });
    return out;
  };

  /* Call and text taps */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="sms:"]');
    if (a) {
      var method = a.getAttribute("href").indexOf("sms:") === 0 ? "text" : "call";
      send("contact_tap", { method: method, location: a.getAttribute("data-cta") || "other", site: "grabmyrate" });
      window.fbq("track", "Contact", { content_name: "grabmyrate " + method });
      return;
    }
    var c = e.target.closest && e.target.closest("a[data-cta]");
    if (c) send("cta_click", { location: c.getAttribute("data-cta"), site: "grabmyrate" });
  }, true);

  var onReady = function (fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); };
  onReady(function () {
    /* Scroll depth, once each */
    var hit = {};
    window.addEventListener("scroll", function () {
      var h = document.documentElement, max = h.scrollHeight - innerHeight;
      var pct = max > 0 ? Math.round(scrollY / max * 100) : 100;
      [25, 50, 75, 100].forEach(function (m) { if (pct >= m && !hit[m]) { hit[m] = 1; send("scroll_depth", { percent: m, page: location.pathname }); } });
    }, { passive: true });

    /* Phone dock: shows once the hero form is off screen, hides near the form */
    var dock = document.querySelector(".dock"), join = document.getElementById("join"), joined = false;
    if (dock && join && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        var e = es[0], below = e.boundingClientRect.top < 0;
        var on = !joined && !e.isIntersecting && below;
        dock.classList.toggle("show", on);
        dock.setAttribute("aria-hidden", on ? "false" : "true");
        if (on) dock.removeAttribute("inert"); else dock.setAttribute("inert", "");
      }).observe(join);
    }

    /* On a computer, the text buttons call instead (sms: links do nothing on most desktops) */
    if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll('a[href^="sms:"]').forEach(function (a) {
        a.href = a.href.replace(/^sms:/, "tel:");
        var t = a.lastChild; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^Text \(/, "Call or text (");
      });
    }

    var box = document.getElementById("join");
    if (!box) return;

    /* Buttons that jump to the form put the cursor in it; "Join as an owner" also marks the person as selling */
    var role = "";
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href="#join"]');
      if (!a) return;
      var cta = a.getAttribute("data-cta");
      if (cta === "who-seller") role = "seller"; else if (cta === "who-buyer") role = "";
      var sub = box.querySelector('[data-step="1"] .sub');
      if (sub) { if (!sub.dataset.orig) sub.dataset.orig = sub.textContent; sub.textContent = role === "seller" ? "Free. Tell us your island and we'll be in touch. We never share or publish your loan details without your written OK." : sub.dataset.orig; }
      setTimeout(function () { var f = box.querySelector('[data-step="1"]:not([hidden]) input[name="name"]'); if (f) f.focus({ preventScroll: true }); }, 350);
    });
    var f1 = box.querySelector('[data-step="1"]'), f2 = box.querySelector('[data-step="2"]'), done = box.querySelector('[data-step="3"]');
    var who = {};
    var started = false;
    box.addEventListener("input", function () { if (!started) { started = true; send("form_start_typed", { form: "waitlist" }); } });

    var post = function (subject, data) {
      var payload = Object.assign({ access_key: WEB3FORMS_KEY, subject: (isTest ? "TEST " : "") + subject, from_name: "GrabMyRate waitlist", site: "grabmyrate.com" }, source(), data);
      return fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!(j && j.success)) throw new Error("fail"); return j; });
    };
    var collect = function (form) {
      var d = {};
      new FormData(form).forEach(function (v, k) { if (k === "botcheck") { d.botcheck = true; return; } v = String(v).trim(); if (v) d[k] = v; });
      return d;
    };
    var say = function (form, msg, err) { var s = form.querySelector("[data-status]"); s.className = "form-status" + (err ? " err" : ""); s.textContent = msg; };
    /* Step 2 asks owners about their loan and buyers about cash, timing and the featured home */
    var fit = function () {
      var v = (f2.querySelector('input[name="looking_to"]:checked') || {}).value || (role === "seller" ? "Selling" : "Buying");
      var sel = v.indexOf("Selling") === 0, both = v === "Both";
      f2.querySelectorAll("[data-for]").forEach(function (el) {
        var on = el.getAttribute("data-for") === "seller" ? (sel || both) : (!sel || both);
        el.hidden = !on;
        if (el.tagName === "FIELDSET") el.disabled = !on;
        el.querySelectorAll("input").forEach(function (i) { if (el.tagName !== "FIELDSET") i.disabled = !on; });
      });
    };
    f2.addEventListener("change", function (e) { if (e.target.name === "looking_to") fit(); });
    var show = function (el) { [f1, f2, done].forEach(function (x) { x.hidden = x !== el; });
      if (el !== f1 && dock) { joined = true; dock.classList.remove("show"); dock.setAttribute("aria-hidden", "true"); dock.setAttribute("inert", ""); } var h = el.querySelector("h2"); if (h) h.focus({ preventScroll: true }); if (box.getBoundingClientRect().top < 70) box.scrollIntoView({ block: "start" }); };

    f1.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect(f1);
      if (d.botcheck) return;
      var n = f1.elements.name, em = f1.elements.email, isl = f1.elements.island;
      [n, em, isl].forEach(function (x) { x.removeAttribute("aria-invalid"); });
      if (!d.name) { n.setAttribute("aria-invalid", "true"); n.focus(); return say(f1, "Add your first name.", true); }
      if (!d.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { em.setAttribute("aria-invalid", "true"); em.focus(); return say(f1, "Check the email address. It looks incomplete.", true); }
      if (!d.island) { isl.setAttribute("aria-invalid", "true"); isl.focus(); return say(f1, "Choose an island, or pick Any island.", true); }
      who = { name: d.name, email: d.email, island: d.island };
      var btn = f1.querySelector("button"); btn.disabled = true;
      say(f1, "Adding you…");
      if (role === "seller") d.looking_to = "Selling (joined as an owner)";
      post("GrabMyRate waitlist: " + d.name + " (" + d.island + (role === "seller" ? ", owner" : "") + ")", d).then(function () {
        if (!isTest) {
          send("sign_up", { method: "waitlist", island: d.island, site: "grabmyrate" });
          window.fbq("track", "CompleteRegistration", { content_name: "grabmyrate waitlist", status: d.island });
          window.clarity("event", "waitlist_signup");
        }
        if (role === "seller") { var r = f2.querySelector('input[name="looking_to"][value^="Selling"]'); if (r) r.checked = true; }
        fit();
        show(f2);
      }).catch(function () {
        btn.disabled = false;
        say(f1, "That didn't go through. Check your connection and try again, or text (808) 796-5007.", true);
      });
    });

    f2.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect(f2);
      if (d.botcheck) return;
      if (!Object.keys(d).length) { show(done); return; }
      var btn = f2.querySelector("button"); btn.disabled = true;
      say(f2, "Saving…");
      post("GrabMyRate waitlist details: " + who.name + (d.featured_home && d.featured_home.indexOf("Yes") === 0 ? " (wants Keaau home details)" : ""), Object.assign({}, who, d)).then(function () {
        if (!isTest) send("waitlist_details", { looking_to: d.looking_to || "", timeline: d.timeline || "", featured_home: d.featured_home || "", cash_for_gap: d.cash_for_gap || "", seller_loan: d.seller_loan || "", gave_phone: d.phone ? "yes" : "no" });
        show(done);
      }).catch(function () { btn.disabled = false; say(f2, "That didn't save. Try again, or text (808) 796-5007.", true); });
    });
  });
})();
