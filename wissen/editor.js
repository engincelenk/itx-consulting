// Bearbeiten im Browser: Markdown-Editor mit Vorschau, Speichern als Commit über die GitHub-API.
(function () {
  var W = window.WIKI, API = "https://api.github.com/repos/" + W.repo + "/contents/";
  var LS_TOKEN = "wissen.token", LS_DRAFT = "wissen.draft.";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var msgEl = document.body.appendChild(Object.assign(document.createElement("div"), { id: "msg" }));
  function toast(t, ms) { msgEl.textContent = t; msgEl.style.display = "block"; clearTimeout(toast.t); if (ms !== 0) toast.t = setTimeout(function () { msgEl.style.display = "none"; }, ms || 5000); }
  function render(md) {
    md = md.replace(/\]\((?:\.\.\/)?([\w/-]+?)\.md\)/g, function (m, t) {
      var k = t.replace(/\//g, "-").replace(/-index$/, "");
      var a = W.ids.filter(function (i) { return i === k || i.slice(-k.length - 1) === "-" + k || k.slice(-i.length) === i; })[0];
      return a ? "](#" + a + ")" : m;
    });
    return marked.parse(md);
  }
  function token() {
    var t = localStorage.getItem(LS_TOKEN);
    if (!t) {
      t = prompt("GitHub-Token (fine-grained, nur Repo " + W.repo + ", Berechtigung Contents: Read and write).\\nWird nur in diesem Browser gespeichert:");
      if (t) localStorage.setItem(LS_TOKEN, t.trim());
    }
    return t && t.trim();
  }
  function b64(s) { var b = new TextEncoder().encode(s), r = ""; b.forEach(function (c) { r += String.fromCharCode(c); }); return btoa(r); }
  function unb64(s) { var r = atob(s.replace(/\s/g, "")), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return new TextDecoder().decode(a); }
  function gh(path, opt) {
    var t = token(); if (!t) return Promise.reject(new Error("Kein Token"));
    opt = opt || {}; opt.headers = { Authorization: "Bearer " + t, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
    return fetch(API + path, opt).then(function (r) {
      if (r.status === 401 || r.status === 403 || r.status === 404) { if (r.status !== 404 || opt.method === "PUT") localStorage.removeItem(LS_TOKEN); }
      return r.json().then(function (j) { if (!r.ok) throw new Error(r.status + " " + (j.message || "")); return j; });
    });
  }
  function save(id, md) {
    var path = W.sources[id].path;
    return gh(path + "?ref=" + W.branch).then(function (cur) {
      if (unb64(cur.content) !== W.sources[id].md && localStorage.getItem(LS_DRAFT + id + ".base") !== cur.sha && unb64(cur.content) !== md) {
        if (!confirm("Die Datei wurde zwischenzeitlich geändert (z. B. von einem neuen Build oder anderem Gerät). Trotzdem überschreiben?")) throw new Error("Abgebrochen");
      }
      return gh(path, { method: "PUT", body: JSON.stringify({ message: "Wissen: " + path.split("/").pop() + " bearbeitet", content: b64(md), sha: cur.sha, branch: W.branch }) });
    }).then(function () { W.sources[id].md = md; localStorage.removeItem(LS_DRAFT + id); });
  }
  function wrap(ta, a, b) {
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    ta.value = v.slice(0, s) + a + (v.slice(s, e) || "Text") + b + v.slice(e); ta.focus(); ta.dispatchEvent(new Event("input"));
  }
  function line(ta, p) {
    var s = ta.selectionStart, v = ta.value, i = v.lastIndexOf("\n", s - 1) + 1;
    ta.value = v.slice(0, i) + p + v.slice(i); ta.focus(); ta.dispatchEvent(new Event("input"));
  }
  function edit(sec) {
    var id = sec.id, src = W.sources[id], view = $(".view", sec);
    if ($(".ed", sec)) return;
    var draft = localStorage.getItem(LS_DRAFT + id);
    var box = document.createElement("div");
    box.innerHTML = '<div class="bar"></div><div class="ed"><textarea spellcheck="false"></textarea><div class="prev"></div></div><div class="bar act"></div>';
    var ta = $("textarea", box), prev = $(".prev", box);
    ta.value = draft != null ? draft : src.md;
    var tools = [["B", function () { wrap(ta, "**", "**"); }], ["I", function () { wrap(ta, "*", "*"); }], ["H2", function () { line(ta, "## "); }], ["Liste", function () { line(ta, "- "); }],
      ["Link", function () { var u = prompt("URL:"); if (u) wrap(ta, "[", "](" + u + ")"); }], ["Code", function () { wrap(ta, "`", "`"); }]];
    function btn(parent, label, fn, cls) { var b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.onclick = fn; $(parent, box).appendChild(b); return b; }
    tools.forEach(function (t) { btn(".bar", t[0], t[1]); });
    function upd() { prev.innerHTML = render(ta.value); localStorage.setItem(LS_DRAFT + id, ta.value); }
    ta.addEventListener("input", upd); upd();
    ta.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); doSave(); } });
    function close() { box.remove(); view.style.display = ""; eb.style.display = ""; }
    function doSave() {
      var sb = $(".pri", box); sb.disabled = true; toast("Speichere …", 0);
      save(id, ta.value).then(function () {
        view.innerHTML = render(ta.value); close();
        toast("Gespeichert. Online in ca. 2 Minuten (Deploy läuft).", 8000);
      }).catch(function (e) { sb.disabled = false; toast("Fehler: " + e.message + (/401|403/.test(e.message) ? " (Token prüfen, wird neu abgefragt)" : ""), 9000); });
    }
    btn(".act", "Speichern (Strg+S)", doSave, "pri");
    btn(".act", "Verwerfen", function () { if (ta.value === src.md || confirm("Änderungen verwerfen?")) { localStorage.removeItem(LS_DRAFT + id); close(); } });
    view.style.display = "none"; eb.style.display = "none"; sec.appendChild(box); ta.focus();
  }
  var eb;
  document.querySelectorAll("section[data-edit='1']").forEach(function (sec) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = "Bearbeiten"; b.style.float = "right";
    b.onclick = function () { eb = b; edit(sec); };
    sec.insertBefore(b, sec.firstChild);
  });
  // Schnell-Eingang: Link oder Notiz an eingang.md anhängen
  var ein = document.getElementById("eingang");
  if (ein) {
    var q = document.createElement("div"); q.className = "bar";
    q.innerHTML = '<input id="qa" placeholder="Link oder Notiz, Enter zum Ablegen" style="flex:1;min-width:14rem;font:inherit;padding:.3rem .5rem;border:1px solid var(--bd);border-radius:6px;background:var(--cd);color:var(--fg)">';
    ein.appendChild(q);
    $("#qa").addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || !this.value.trim()) return;
      var inp = this, t = inp.value.trim(), md = W.sources.eingang.md.replace(/\n- \(leer\)\s*$/, "\n").replace(/\s*$/, "\n") + "- " + t + "\n";
      inp.disabled = true; toast("Speichere …", 0);
      save("eingang", md).then(function () { $(".view", ein).innerHTML = render(md); inp.value = ""; inp.disabled = false; toast("Im Eingang abgelegt. Online in ca. 2 Minuten."); })
        .catch(function (er) { inp.disabled = false; toast("Fehler: " + er.message, 9000); });
    });
  }
  var out = document.createElement("a"); out.href = "#"; out.textContent = "GitHub-Token entfernen"; out.style.cssText = "margin-top:1rem;font-size:.85em;color:var(--mut)";
  out.onclick = function (e) { e.preventDefault(); localStorage.removeItem(LS_TOKEN); toast("Token entfernt."); };
  $("nav").appendChild(out);
})();
