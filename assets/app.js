(function () {
  // Mobile nav
  var t = document.querySelector(".nav-toggle"), n = document.querySelector(".nav");
  if (t && n) t.addEventListener("click", function () {
    var o = n.classList.toggle("open");
    t.setAttribute("aria-expanded", o);
    t.querySelector(".ico").textContent = o ? "✕" : "☰";
    t.querySelector(".lbl").textContent = o ? "Close" : "Menu";
  });

  var M = window.MODELS || [];
  var LABEL = { "frontier": "Frontier", "proprietary": "Proprietary", "open-weight": "Open-weight", "open-source": "Open-source" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function badge(type) { return '<span class="badge ' + type + '" data-term="' + type + '" tabindex="0">' + LABEL[type] + "</span>"; }
  function company(m) { return '<a href="/companies/' + m.company + '/">' + esc(m.developer) + "</a>"; }

  // ── Directory ──
  var body = document.getElementById("model-rows");
  if (body) {
    var q = document.getElementById("q"), dev = document.getElementById("dev"), kind = document.getElementById("kind");
    var state = { type: "all", sort: "released", dir: -1 };
    var params = new URLSearchParams(location.search);
    if (params.get("type")) state.type = params.get("type");

    Array.from(new Set(M.map(function (m) { return m.developer; }))).sort().forEach(function (d) {
      var o = document.createElement("option"); o.value = d; o.textContent = d; dev.appendChild(o);
    });

    function ctxNum(s) {
      var m = /([\d.]+)\s*([KM])/.exec(s || ""); if (!m) return 0;
      return parseFloat(m[1]) * (m[2] === "M" ? 1e6 : 1e3);
    }
    function key(m, k) {
      if (k === "context") return ctxNum(m.context);
      if (k === "released") return m.released || "9999";
      return (m[k] || "").toLowerCase();
    }
    function render() {
      var term = q.value.trim().toLowerCase();
      var rows = M.filter(function (m) {
        if (state.type !== "all" && m.type !== state.type) return false;
        if (dev.value && m.developer !== dev.value) return false;
        if (kind && kind.value && m.kind !== kind.value) return false;
        if (!term) return true;
        return [m.name, m.developer, m.country, m.license, m.summary, (m.bestFor || []).join(" ")].join(" ").toLowerCase().indexOf(term) > -1;
      }).sort(function (a, b) {
        var x = key(a, state.sort), y = key(b, state.sort);
        return (x > y ? 1 : x < y ? -1 : 0) * state.dir;
      });
      body.innerHTML = rows.length ? rows.map(function (m) {
        return "<tr><td><a href=\"/models/" + m.slug + "/\">" + esc(m.name) + "</a></td><td>" + company(m) +
          "</td><td>" + esc(m.country) + "</td><td>" + badge(m.type) + "</td><td>" + esc(m.params) + "</td><td>" + esc(m.context) +
          "</td><td>" + esc(m.license) + "</td><td>" + esc(m.released || "—") + "</td></tr>";
      }).join("") : '<tr><td colspan="8" class="empty">No models match. Try clearing a filter.</td></tr>';
      document.getElementById("count").textContent = rows.length + " of " + M.length + " models";
      document.querySelectorAll(".seg button").forEach(function (b) { b.classList.toggle("on", b.dataset.type === state.type); });
      document.querySelectorAll("th[data-sort]").forEach(function (th) {
        th.setAttribute("aria-sort", th.dataset.sort === state.sort ? (state.dir > 0 ? "ascending" : "descending") : "none");
      });
    }
    q.addEventListener("input", render);
    dev.addEventListener("change", render);
    if (kind) kind.addEventListener("change", render);
    document.querySelectorAll(".seg button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.type = b.dataset.type;
        var u = new URL(location); if (state.type === "all") u.searchParams.delete("type"); else u.searchParams.set("type", state.type);
        history.replaceState(null, "", u); render();
      });
    });
    document.querySelectorAll("th[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        if (state.sort === th.dataset.sort) state.dir *= -1; else { state.sort = th.dataset.sort; state.dir = th.dataset.sort === "released" || th.dataset.sort === "context" ? -1 : 1; }
        render();
      });
    });
    render();
  }

  // ── Compare ──
  var cmp = document.getElementById("compare-out");
  if (cmp) {
    var sels = Array.from(document.querySelectorAll(".compare-pickers select"));
    var p = new URLSearchParams(location.search), init = (p.get("m") || "gemini,gpt-oss,olmo").split(",").map(function (x) { return ({ "gpt-6": "gpt", "gemini-4": "gemini", "grok-4": "grok", "amazon-nova-pro": "amazon-nova", "mistral-medium-3": "mistral-medium", "llama-4": "llama", "deepseek-r1": "deepseek", "deepseek-v3": "deepseek", "qwen3-235b-a22b": "qwen", "kimi-k2": "kimi", "glm-4-5": "glm", "gemma-3-27b": "gemma", "mistral-small-3-1": "mistral-small", "phi-4": "phi", "olmo-2-32b": "olmo", "smollm3-3b": "smollm", "pythia-12b": "pythia" })[x] || x; });
    sels.forEach(function (s, i) {
      s.innerHTML = '<option value="">Choose a model…</option>' + M.map(function (m) {
        return '<option value="' + m.slug + '">' + esc(m.name) + " (" + esc(m.developer) + ")</option>";
      }).join("");
      s.value = init[i] || "";
      s.addEventListener("change", draw);
    });
    var ROWS = [["Type", function (m) { return badge(m.type); }], ["Company", function (m) { return company(m); }], ["Country", "country"],
      ["Website", function (m) { return '<a href="' + esc(m.companyUrl) + '" target="_blank" rel="noopener">Official site ↗</a>'; }], ["Released", "released"],
      ["Parameters", "params"], ["Architecture", "architecture"], ["Context window", "context"], ["Max output", "maxOutput"],
      ["Inputs / outputs", function (m) { return esc((m.modalities || []).join(", ")); }], ["Licence", "license"],
      ["API price", "pricing"], ["Run it yourself?", function (m) { return esc(m.runLocal || (m.type === "frontier" || m.type === "proprietary" ? "No: API / app only" : "")); }],
      ["Open artifacts", function (m) { return esc((m.openArtifacts || (m.type === "open-weight" ? ["Weights only"] : ["None"])).join(", ")); }],
      ["Best for", function (m) { return esc((m.bestFor || []).join(", ")); }]];
    function draw() {
      var picked = sels.map(function (s) { return M.find(function (m) { return m.slug === s.value; }); }).filter(Boolean);
      if (draw.ready || p.get("m")) { var u = new URL(location); u.searchParams.set("m", picked.map(function (m) { return m.slug; }).join(",")); history.replaceState(null, "", u); }
      if (!picked.length) { cmp.innerHTML = '<p class="empty">Pick at least one model above.</p>'; return; }
      cmp.innerHTML = '<div class="table-wrap"><table class="compare-table"><thead><tr><th></th>' +
        picked.map(function (m) { return '<th><a href="/models/' + m.slug + '/">' + esc(m.name) + "</a></th>"; }).join("") +
        "</tr></thead><tbody>" + ROWS.map(function (r) {
          return "<tr><td>" + r[0] + "</td>" + picked.map(function (m) {
            var v = typeof r[1] === "function" ? r[1](m) : esc(m[r[1]]);
            return "<td>" + (v || '<span class="muted">n/a</span>') + "</td>";
          }).join("") + "</tr>";
        }).join("") + "</tbody></table></div>";
    }
    draw(); draw.ready = true;
  }
})();

// ── For-sale popup + contact forms ──
(function () {
  var dlg = document.getElementById("offer-dialog");
  function openOffer() {
    if (!dlg) return;
    // Anonymous interest counter: an empty request, nothing about the visitor is sent or stored.
    // The count shows in Cloudflare's analytics as requests to /api/interest.
    try { if (navigator.sendBeacon) navigator.sendBeacon("/api/interest"); } catch (e) {}
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    var f = dlg.querySelector("input[name=email]"); if (f) f.focus();
  }
  function closeOffer() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); } }
  document.querySelectorAll("[data-open-offer]").forEach(function (b) { b.addEventListener("click", openOffer); });
  document.querySelectorAll("[data-close-offer]").forEach(function (b) { b.addEventListener("click", closeOffer); });
  if (dlg) dlg.addEventListener("click", function (e) { if (e.target === dlg) closeOffer(); }); // click on backdrop
  if (location.hash === "#offer") openOffer();

  // Forms go to our Cloudflare Worker (worker/), which emails the owner.
  // On preview copies (pages.dev, localhost) post to the live endpoint.
  var ENDPOINT = /(^|\.)vibethinking\.me$/.test(location.hostname) ? "/api/contact" : "https://vibethinking.me/api/contact";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  document.querySelectorAll(".vt-form").forEach(function (form) {
    var status = form.querySelector(".form-status"), btn = form.querySelector("button[type=submit]");
    function say(msg, cls) { status.textContent = msg; status.className = "form-status " + (cls || ""); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var kind = form.getAttribute("data-kind"), data = {}, bad = null;
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === "submit") return;
        if (el.type === "checkbox") { data[el.name] = el.checked; return; }
        var v = el.value.trim(); data[el.name] = v;
        var invalid = (el.required && !v) || (el.name === "email" && v && !EMAIL_RE.test(v));
        el.setAttribute("aria-invalid", invalid ? "true" : "false");
        if (invalid && !bad) bad = el;
      });
      if (bad) { say(bad.name === "email" ? "Please enter a valid email address." : "Please fill in the required fields.", "err"); bad.focus(); return; }
      if (data.botcheck) return; // honeypot: silently drop bots
      var payload = {
        kind: kind,
        botcheck: false,
        email: data.email,
        name: data.name || "",
        quote: data.quote || "",
        subject: data.subject || "",
        message: data.message || "",
        page: location.href
      };

      btn.disabled = true; say("Sending…");
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.success, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.j.message || "Send failed");
          form.reset();
          say(kind === "offer" ? "Thanks! Your offer has been sent. We'll reply by email." : "Thanks! Your message has been sent. We'll reply by email.", "ok");
        })
        .catch(function () { say("Sorry, that didn't send. Please try again in a minute.", "err"); })
        .then(function () { btn.disabled = false; });
    });
  });
})();

// ── Glossary pop-ups ──
// Terms are <a class="term" data-term="id"> links (and badges with data-term).
// Desktop: hover or keyboard focus shows the definition; clicking a link
// opens the glossary. Touch: first tap shows the definition, the pop-up's
// "Read more" link goes to the glossary.
(function () {
  var T = window.TERMS || {};
  if (!Object.keys(T).length) return;
  var tip = document.createElement("div");
  tip.className = "term-tip"; tip.setAttribute("role", "tooltip"); tip.id = "term-tip"; tip.hidden = true;
  document.body.appendChild(tip);
  var current = null, hideTimer = null;
  var touch = window.matchMedia("(hover: none)").matches;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function show(el) {
    var id = el.getAttribute("data-term"), d = T[id];
    if (!d) return;
    clearTimeout(hideTimer);
    current = el;
    tip.innerHTML = "<b>" + esc(d.t) + "</b><p>" + esc(d.d) + '</p><a href="/guides/glossary/#' + id + '">Read more in the glossary →</a>';
    tip.hidden = false;
    el.setAttribute("aria-describedby", "term-tip");
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8 && r.top - h - 8 > 8) top = r.top - h - 8; // flip above if no room below
    tip.style.left = left + window.scrollX + "px";
    tip.style.top = top + window.scrollY + "px";
  }
  function hide() {
    if (current) current.removeAttribute("aria-describedby");
    tip.hidden = true; current = null;
  }
  function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 150); }

  document.addEventListener("mouseover", function (e) {
    if (touch) return;
    var el = e.target.closest && e.target.closest("[data-term]");
    if (el) show(el); else if (current && !tip.contains(e.target)) hideSoon();
  });
  tip.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
  tip.addEventListener("mouseleave", hideSoon);
  document.addEventListener("focusin", function (e) {
    var el = e.target.closest && e.target.closest("[data-term]");
    if (el) show(el); else if (!tip.contains(e.target)) hide();
  });
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-term]");
    if (el && (touch || el.tagName !== "A")) {
      // Touch, or a badge: toggle the pop-up instead of following any link
      // (badges sit inside model cards that are themselves links).
      e.preventDefault(); e.stopPropagation();
      if (current === el) hide(); else show(el);
      return;
    }
    if (!tip.contains(e.target)) hide();
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  window.addEventListener("resize", hide);
})();

// ── Share row, cite box, support pre-fill ──
(function () {
  function copy(text, btn) {
    var done = function () { var o = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = o; }, 1600); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { prompt("Copy this:", text); });
    else prompt("Copy this:", text);
  }
  // Pages whose address changes (compare) share the live address.
  function refresh() {
    document.querySelectorAll("[data-share]").forEach(function (row) {
      var url = row.getAttribute("data-url") || location.href.split("#")[0], text = row.getAttribute("data-text") || document.title;
      var u = encodeURIComponent(url), t = encodeURIComponent(text);
      var h = {
        linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + u,
        x: "https://x.com/intent/post?url=" + u + "&text=" + t,
        whatsapp: "https://wa.me/?text=" + t + "%20" + u,
        reddit: "https://www.reddit.com/submit?url=" + u + "&title=" + t
      };
      row.querySelectorAll("[data-net]").forEach(function (a) { a.href = h[a.getAttribute("data-net")]; });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-copy-link],[data-copy-cite]");
    if (!b) return;
    if (b.hasAttribute("data-copy-link")) copy(b.getAttribute("data-url") || location.href.split("#")[0], b);
    else copy(b.closest(".cite").querySelector(".cite-text").textContent, b);
  });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-net]")) refresh(); }, true);
  refresh();

  // /support/?subject=... pre-fills the support form (from "Suggest an edit").
  var subj = new URLSearchParams(location.search).get("subject");
  var field = document.querySelector('form [name="subject"]');
  if (subj && field && !field.value) { field.value = subj.slice(0, 150); var msg = document.querySelector('form [name="message"]'); if (msg) msg.placeholder = "What should we change? A link to the source helps."; }
})();

// ── Site search ──
// Instant matches come from data in the page (free, works offline).
// "Ask" sends the question to /api/search (Cloudflare AI Search) for a short
// plain-English answer with sources. Nothing about the visitor is stored.
(function () {
  var form = document.getElementById("search-form");
  if (!form || !window.SEARCH_DATA) return;
  var input = document.getElementById("q"), out = document.getElementById("instant"), ai = document.getElementById("ai-answer");
  var D = window.SEARCH_DATA, ALL = D.models.concat(D.pages);
  var STOP = /^(the|a|an|of|for|to|in|on|and|or|is|are|what|which|who|how|me|my|i|can|best|model|models|ai|vs|with|from)$/;
  var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function words(q) { return q.toLowerCase().replace(/[^a-z0-9.\- ]/g, " ").split(/\s+/).filter(function (w) { return w.length > 1 && !STOP.test(w); }); }
  function score(it, ws) {
    var t = it.t.toLowerCase(), x = (it.x + " " + it.k + " " + it.s).toLowerCase(), n = 0;
    ws.forEach(function (w) { if (t.indexOf(w) === 0) n += 6; else if (t.indexOf(w) > -1) n += 4; else if (x.indexOf(w) > -1) n += 1; });
    return n;
  }
  function instant(q) {
    var ws = words(q);
    if (!ws.length) { out.innerHTML = ""; return; }
    var hits = ALL.map(function (it) { return [score(it, ws), it]; }).filter(function (p) { return p[0] > 0; })
      .sort(function (a, b) { return b[0] - a[0]; }).slice(0, 12);
    out.innerHTML = hits.length
      ? '<h2 class="search-h">Matches</h2><div class="search-results">' + hits.map(function (p) { var it = p[1];
          return '<a class="search-hit" href="' + it.u + '"><span class="search-kind">' + e(it.k) + "</span><b>" + e(it.t) + "</b>" + (it.s ? '<span class="muted">' + e(it.s) + "</span>" : "") + "</a>"; }).join("") + "</div>"
      : '<p class="muted">No direct matches. Press <b>Ask</b> for an answer.</p>';
  }
  function ask(q) {
    ai.hidden = false;
    ai.innerHTML = '<p class="ai-q">You asked: <b>' + e(q) + '</b></p><p class="muted">Thinking…</p>';
    var hs = document.querySelector(".head-search input"); if (hs) hs.value = q;
    fetch("/api/search?q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.answer) throw 0;
      // Link each model family the answer names (first mention) to its page,
      // e.g. "SmolLM3" or "GPT-6 Luna" → that family's page.
      var html = e(d.answer), linked = [];
      D.models.slice().sort(function (a, b) { return b.t.length - a.t.length; }).forEach(function (m) {
        var re = new RegExp("(^|[^\\w>/-])(" + m.t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:[\\w.-]*\\w)?)(?![^<]*</a>)", "i");
        if (re.test(html)) { html = html.replace(re, function (_, pre, name) { return pre + '<a href="' + m.u + '">' + name + "</a>"; }); linked.push(m); }
      });
      linked.sort(function (a, b) { return html.indexOf('href="' + a.u + '"') - html.indexOf('href="' + b.u + '"'); });
      // Read-more buttons: the models named, then the pages the answer drew on.
      var seen = {}, more = [];
      linked.forEach(function (m) { if (!seen[m.u]) { seen[m.u] = 1; more.push([m.u, m.t]); } });
      (d.sources || []).forEach(function (s) {
        var p = s.url.replace(/^https?:\/\/(www\.)?vibethinking\.me/, "") || "/";
        var it = ALL.filter(function (x) { return x.u === p; })[0];
        if (!seen[p] && more.length < 6) { seen[p] = 1; more.push([p, it ? it.t : (p === "/" ? "Home" : p)]); }
      });
      ai.innerHTML = '<div class="ai-label">Answer</div><p class="ai-q">You asked: <b>' + e(q) + '</b></p><p>' + html.replace(/\n+/g, "</p><p>") + "</p>" +
        (more.length ? '<div class="ai-more"><span>Read more:</span>' + more.map(function (x) { return '<a href="' + e(x[0]) + '">' + e(x[1]) + " →</a>"; }).join("") + "</div>" : "") +
        '<p class="ai-foot">Powered by Cloudflare AI Search. AI answers can be wrong: check the linked pages.</p>';
    }).catch(function () {
      ai.innerHTML = '<p class="ai-q">You asked: <b>' + e(q) + '</b></p><p class="muted">The AI answer isn\'t available right now. The matches below come straight from the site.</p>';
    });
  }
  var t;
  input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { instant(input.value); }, 120); });
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = input.value.trim();
    if (q.length < 2) return;
    history.replaceState(null, "", "/search/?q=" + encodeURIComponent(q));
    instant(q); ask(q);
  });
  // Questions are capped at 100 characters (the boxes' maxlength; the search code caps at 120).
  // A use case typed on the Choose a model page arrives as ?uc= and is asked as a recommendation.
  var sp = new URLSearchParams(location.search), uc = (sp.get("uc") || "").trim().slice(0, 100);
  var q0 = uc ? "Best AI model for: " + uc : (sp.get("q") || "").slice(0, 120);
  if (uc) history.replaceState(null, "", "/search/?q=" + encodeURIComponent(q0));
  if (q0) { input.value = q0; instant(q0); ask(q0); } else input.focus();
})();

// ── Choose a model: use-case chips show one use case at a time ──
(function () {
  var chips = document.querySelectorAll("[data-uc]");
  if (!chips.length) return;
  document.documentElement.classList.add("js-uc");
  function pick(slug, scroll) {
    var found = false;
    document.querySelectorAll("[data-uc-panel]").forEach(function (p) { var on = p.getAttribute("data-uc-panel") === slug; p.classList.toggle("on", on); if (on) found = true; });
    if (!found) return false;
    chips.forEach(function (c) { var on = c.getAttribute("data-uc") === slug; c.setAttribute("aria-selected", on ? "true" : "false"); if (on && c.parentNode.scrollWidth > c.parentNode.clientWidth) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.offsetLeft - 16; });
    if (scroll) document.getElementById("decide").scrollIntoView({ block: "start" });
    return true;
  }
  chips.forEach(function (c) { c.addEventListener("click", function (e) { e.preventDefault(); var s = c.getAttribute("data-uc"); pick(s); history.replaceState(null, "", location.pathname + location.search + "#" + s); }); });
  var h = location.hash.slice(1);
  if (!(h && pick(h, true))) pick(chips[0].getAttribute("data-uc"));
  window.addEventListener("hashchange", function () { pick(location.hash.slice(1), true); });
})();
