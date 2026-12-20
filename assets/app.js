(function () {
  // Mobile nav
  var t = document.querySelector(".nav-toggle"), n = document.querySelector(".nav");
  if (t && n) t.addEventListener("click", function () {
    var o = n.classList.toggle("open");
    t.setAttribute("aria-expanded", o);
  });

  var M = window.MODELS || [];
  var LABEL = { "frontier": "Frontier", "open-weight": "Open-weight", "open-source": "Open-source" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function badge(type) { return '<span class="badge ' + type + '">' + LABEL[type] + "</span>"; }

  // ── Directory ──
  var body = document.getElementById("model-rows");
  if (body) {
    var q = document.getElementById("q"), dev = document.getElementById("dev");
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
        if (!term) return true;
        return [m.name, m.developer, m.license, m.summary, (m.bestFor || []).join(" ")].join(" ").toLowerCase().indexOf(term) > -1;
      }).sort(function (a, b) {
        var x = key(a, state.sort), y = key(b, state.sort);
        return (x > y ? 1 : x < y ? -1 : 0) * state.dir;
      });
      body.innerHTML = rows.length ? rows.map(function (m) {
        return "<tr><td><a href=\"/models/" + m.slug + "/\">" + esc(m.name) + "</a></td><td>" + esc(m.developer) +
          "</td><td>" + badge(m.type) + "</td><td>" + esc(m.params) + "</td><td>" + esc(m.context) +
          "</td><td>" + esc(m.license) + "</td><td>" + esc(m.released || "—") + "</td></tr>";
      }).join("") : '<tr><td colspan="7" class="empty">No models match. Try clearing a filter.</td></tr>';
      document.getElementById("count").textContent = rows.length + " of " + M.length + " models";
      document.querySelectorAll(".seg button").forEach(function (b) { b.classList.toggle("on", b.dataset.type === state.type); });
      document.querySelectorAll("th[data-sort]").forEach(function (th) {
        th.setAttribute("aria-sort", th.dataset.sort === state.sort ? (state.dir > 0 ? "ascending" : "descending") : "none");
      });
    }
    q.addEventListener("input", render);
    dev.addEventListener("change", render);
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
    var p = new URLSearchParams(location.search), init = (p.get("m") || "claude-opus-5-5,gpt-oss-120b,olmo-2-32b").split(",");
    sels.forEach(function (s, i) {
      s.innerHTML = '<option value="">Choose a model…</option>' + M.map(function (m) {
        return '<option value="' + m.slug + '">' + esc(m.name) + " (" + esc(m.developer) + ")</option>";
      }).join("");
      s.value = init[i] || "";
      s.addEventListener("change", draw);
    });
    var ROWS = [["Type", function (m) { return badge(m.type); }], ["Developer", "developer"], ["Released", "released"],
      ["Parameters", "params"], ["Architecture", "architecture"], ["Context window", "context"], ["Max output", "maxOutput"],
      ["Inputs / outputs", function (m) { return esc((m.modalities || []).join(", ")); }], ["Licence", "license"],
      ["API price", "pricing"], ["Run it yourself?", function (m) { return esc(m.runLocal || (m.type === "frontier" ? "No: API / app only" : "")); }],
      ["Open artifacts", function (m) { return esc((m.openArtifacts || (m.type === "open-weight" ? ["Weights only"] : ["None"])).join(", ")); }],
      ["Best for", function (m) { return esc((m.bestFor || []).join(", ")); }]];
    function draw() {
      var picked = sels.map(function (s) { return M.find(function (m) { return m.slug === s.value; }); }).filter(Boolean);
      var u = new URL(location); u.searchParams.set("m", picked.map(function (m) { return m.slug; }).join(",")); history.replaceState(null, "", u);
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
    draw();
  }
})();

// ── For-sale popup + contact forms ──
(function () {
  var dlg = document.getElementById("offer-dialog");
  function openOffer() {
    if (!dlg) return;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    var f = dlg.querySelector("input[name=email]"); if (f) f.focus();
  }
  function closeOffer() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); } }
  document.querySelectorAll("[data-open-offer]").forEach(function (b) { b.addEventListener("click", openOffer); });
  document.querySelectorAll("[data-close-offer]").forEach(function (b) { b.addEventListener("click", closeOffer); });
  if (dlg) dlg.addEventListener("click", function (e) { if (e.target === dlg) closeOffer(); }); // click on backdrop
  if (location.hash === "#offer") openOffer();

  var KEY = document.body.getAttribute("data-forms-key") || "";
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
      if (!KEY) { say("The form isn't connected yet. Please try again later.", "err"); return; }

      var payload = {
        access_key: KEY,
        botcheck: false,
        email: data.email,
        from_name: "Vibe Thinking website",
        replyto: data.email,
        page: location.href
      };
      if (kind === "offer") {
        payload.subject = "[vibethinking.me] Purchase offer: $" + data.quote.replace(/^\$/, "");
        payload.name = data.name || "(not given)";
        payload.offer_usd = data.quote;
        payload.message = data.message || "(no comment)";
      } else {
        payload.subject = "[Vibe Thinking support] " + data.subject;
        payload.message = data.message;
      }

      btn.disabled = true; say("Sending…");
      fetch("https://api.web3forms.com/submit", {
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
