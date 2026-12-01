/*! changes-view v1.1.0 | word-level draft diff widget for Claude inline visuals */
(function (global) {
  "use strict";

  var VERSION = "1.1.0";
  var LABELS = { ai: "AI tell", style: "style rule", grammar: "grammar", other: "other", kept: "kept" };
  var TYPES = { s: 1, d: 1, i: 1, k: 1, n: 1, br: 1, split: 1 };

  var CSS = [
    ".cv-wrap{position:relative}",
    ".cv-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}",
    ".cv-bar{display:flex;gap:8px;margin-bottom:10px}",
    ".cv-b{font:inherit;font-size:14px;cursor:pointer;padding:6px 14px;border-radius:var(--radius,8px);border:0.5px solid var(--border-strong,#c8c8c8);background:transparent;color:var(--text-primary,#222)}",
    ".cv-b[aria-pressed=\"true\"]{background:var(--bg-accent,#E6F1FB);color:var(--text-accent,#185FA5);border-color:var(--border-accent,#85B7EB)}",
    ".cv-out{font-family:var(--font-mono,ui-monospace,Menlo,Consolas,monospace);font-size:14px;line-height:2;white-space:pre-wrap;background:var(--surface-1,#fafafa);border:0.5px solid var(--border,#e2e2e2);border-radius:12px;padding:14px 18px;color:var(--text-primary,#222)}",
    ".cv-d{background:var(--bg-danger,#FCEBEB);color:var(--text-danger,#A32D2D);text-decoration:line-through;padding:1px 4px;border-radius:4px;margin-right:2px}",
    ".cv-i{background:var(--bg-success,#EAF3DE);color:var(--text-success,#3B6D11);padding:1px 4px;border-radius:4px}",
    ".cv-k{border-bottom:1.5px dotted var(--text-muted,#888)}",
    ".cv-split{display:flex;align-items:center;gap:8px;margin:6px 0;font-family:var(--font-sans,system-ui,sans-serif);font-size:11px;line-height:1.4;white-space:normal;color:var(--text-muted,#888)}",
    ".cv-split::before,.cv-split::after{content:\"\";flex:1;border-top:0.5px dashed var(--border-strong,#c8c8c8)}",
    ".cv-n{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;box-sizing:border-box;border-radius:50%;font-family:var(--font-sans,system-ui,sans-serif);font-size:11px;font-weight:500;line-height:1;vertical-align:2px;margin-left:3px}",
    ".cv-n.cv-live{cursor:help}",
    ".cc-ai{background:var(--bg-pro,#EEEDFE);color:var(--text-pro,#534AB7)}",
    ".cc-style{background:var(--bg-accent,#E6F1FB);color:var(--text-accent,#185FA5)}",
    ".cc-grammar{background:var(--bg-warning,#FAEEDA);color:var(--text-warning,#854F0B)}",
    ".cc-other{border:1px solid var(--border-stronger,#999);color:var(--text-secondary,#555)}",
    ".cc-kept{background:var(--bg-neutral,#F1EFE8);color:var(--text-secondary,#555)}",
    ".cv-key{margin-top:10px}",
    ".cv-r{display:flex;gap:10px;align-items:center;padding:5px 0;border-top:0.5px solid var(--border,#e2e2e2);font-size:13px;color:var(--text-primary,#222)}",
    ".cv-r .cv-n{margin:0;flex:none}",
    ".cv-p{font-size:11px;padding:1px 8px;border-radius:4px;white-space:nowrap}",
    ".cv-r .cv-p{margin-left:auto}",
    ".cv-tip{position:absolute;z-index:5;width:240px;background:var(--surface-2,#fff);border:0.5px solid var(--border-stronger,#999);border-radius:8px;padding:8px 10px;font-size:13px;line-height:1.5;color:var(--text-primary,#222);display:none;pointer-events:none}",
    ".cv-tip .cv-p{display:inline-block;margin-bottom:4px}",
    ".cv-warn{margin-top:8px;font-size:12px;color:var(--text-danger,#A32D2D)}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById("cv-style")) return;
    var s = document.createElement("style");
    s.id = "cv-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function validate(S, K) {
    var problems = [];
    var keyIds = {};
    var used = {};
    if (!Array.isArray(S) || !Array.isArray(K)) return ["S and K must be arrays"];
    K.forEach(function (k, idx) {
      if (!Array.isArray(k) || k.length < 3) { problems.push("Key row " + (idx + 1) + " is malformed"); return; }
      keyIds[String(k[0])] = true;
      if (!LABELS[k[2]]) problems.push("Key row " + k[0] + " has an unknown category: " + k[2]);
    });
    S.forEach(function (seg, idx) {
      if (!Array.isArray(seg) || !TYPES[seg[0]]) { problems.push("Segment " + (idx + 1) + " has an unknown type"); return; }
      if (seg[0] === "n") {
        used[String(seg[1])] = true;
        if (!keyIds[String(seg[1])]) problems.push("Badge " + seg[1] + " has no key row");
      }
    });
    Object.keys(keyIds).forEach(function (id) {
      if (!used[id]) problems.push("Key row " + id + " has no badge in the text");
    });
    return problems;
  }

  function render(target, data) {
    var root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) throw new Error("changes-view: target not found");
    data = data || {};
    var S = data.S || [];
    var K = data.K || [];
    injectCss();

    var cat = {};
    var desc = {};
    K.forEach(function (k) { cat[String(k[0])] = k[2]; desc[String(k[0])] = k[1]; });
    var problems = validate(S, K);

    root.textContent = "";
    var wrap = el("div", "cv-wrap");
    wrap.appendChild(el("h2", "cv-sr", data.title || "Polished version of my draft, with toggles to show the changes or the original"));

    var bar = el("div", "cv-bar");
    var views = [["pol", "Polished"], ["diff", "Changes"], ["orig", "Original"]];
    var buttons = views.map(function (v) {
      var b = el("button", "cv-b", v[1]);
      b.type = "button";
      b.setAttribute("data-v", v[0]);
      b.setAttribute("aria-pressed", "false");
      bar.appendChild(b);
      return b;
    });

    var out = el("div", "cv-out");
    var key = el("div", "cv-key");
    var tip = el("div", "cv-tip");
    tip.setAttribute("role", "tooltip");
    var warn = el("div", "cv-warn");
    if (problems.length) warn.textContent = "Changes view data issue: " + problems.join("; ");

    wrap.appendChild(bar);
    wrap.appendChild(out);
    wrap.appendChild(key);
    wrap.appendChild(warn);
    wrap.appendChild(tip);
    root.appendChild(wrap);

    function hideTip() { tip.style.display = "none"; tip.removeAttribute("data-n"); }

    function showTip(badgeEl, id) {
      var c = cat[id] || "other";
      tip.textContent = "";
      tip.appendChild(el("span", "cv-p cc-" + c, LABELS[c]));
      tip.appendChild(el("div", null, desc[id] || ""));
      tip.style.display = "block";
      tip.setAttribute("data-n", id);
      var w = wrap.getBoundingClientRect();
      var r = badgeEl.getBoundingClientRect();
      var x = r.left - w.left + r.width / 2 - tip.offsetWidth / 2;
      x = Math.max(0, Math.min(x, w.width - tip.offsetWidth));
      tip.style.left = x + "px";
      tip.style.top = (r.bottom - w.top + 6) + "px";
    }

    function badge(id, live) {
      id = String(id);
      var c = cat[id] || "other";
      var b = el("span", "cv-n cc-" + c, id);
      if (!live) return b;
      b.className += " cv-live";
      b.tabIndex = 0;
      b.setAttribute("aria-label", LABELS[c] + ": " + (desc[id] || ""));
      b.addEventListener("mouseenter", function () { showTip(b, id); });
      b.addEventListener("mouseleave", hideTip);
      b.addEventListener("focus", function () { showTip(b, id); });
      b.addEventListener("blur", hideTip);
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (tip.style.display === "block" && tip.getAttribute("data-n") === id) hideTip();
        else showTip(b, id);
      });
      return b;
    }

    K.forEach(function (k) {
      var c = LABELS[k[2]] ? k[2] : "other";
      var row = el("div", "cv-r");
      row.appendChild(badge(k[0], false));
      row.appendChild(el("span", null, k[1]));
      row.appendChild(el("span", "cv-p cc-" + c, LABELS[c]));
      key.appendChild(row);
    });

    function show(view) {
      hideTip();
      out.textContent = "";
      S.forEach(function (seg) {
        var t = seg[0], x = seg[1];
        if (t === "br") out.appendChild(document.createTextNode("\n"));
        else if (t === "split") {
          var sp = el("div", "cv-split", "message split");
          sp.setAttribute("role", "separator");
          out.appendChild(sp);
        }
        else if (t === "s") out.appendChild(document.createTextNode(x));
        else if (t === "k") out.appendChild(view === "diff" ? el("span", "cv-k", x) : document.createTextNode(x));
        else if (t === "n") { if (view === "diff") out.appendChild(badge(x, true)); }
        else if (t === "d") {
          if (view === "orig") out.appendChild(document.createTextNode(x));
          else if (view === "diff") out.appendChild(el("span", "cv-d", x));
        } else if (t === "i") {
          if (view === "pol") out.appendChild(document.createTextNode(x));
          else if (view === "diff") out.appendChild(el("span", "cv-i", x));
        }
      });
      var isDiff = view === "diff";
      key.style.display = isDiff && K.length ? "block" : "none";
      warn.style.display = isDiff && problems.length ? "block" : "none";
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === view)); });
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () { show(b.getAttribute("data-v")); });
    });
    document.addEventListener("click", hideTip);

    show(data.view || "pol");
    return { show: show, problems: problems };
  }

  global.CV = { version: VERSION, render: render };
})(window);
