/* Shared helpers for the Virtual Dissection Lab Bench. No external dependencies. */
const Bench = (() => {
  const LAB = document.body.dataset.lab || "home";
  const k = (s) => `dxbench:${LAB}:${s}`;
  const store = {
    get(s, d) { try { const v = localStorage.getItem(k(s)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(s, v) { try { localStorage.setItem(k(s), JSON.stringify(v)); } catch (e) {} }
  };

  // Seeded RNG: each student ID produces its own consistent "classroom" data set.
  function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function student() {
    const el = document.getElementById("studentId");
    if (!el) return { name: "", rng: mulberry32(1), seed: 1 };
    el.value = store.get("student", "");
    el.addEventListener("input", () => store.set("student", el.value));
    return {
      get name() { return el.value.trim(); },
      // trial-specific RNG so repeated runs differ but stay reproducible per student
      rngFor(tag) { return mulberry32(hash((el.value.trim() || "anon") + "|" + LAB + "|" + tag)); }
    };
  }

  // Auto-saved text answers
  function answers() {
    document.querySelectorAll("textarea[data-key],input[data-key]").forEach((el) => {
      el.value = store.get("ans:" + el.dataset.key, "");
      el.addEventListener("input", () => store.set("ans:" + el.dataset.key, el.value));
    });
  }

  // Data table with delete buttons. cols: [{key,label,fmt}]
  function dataTable(mount, cols, onChange) {
    let rows = store.get("rows", []);
    function render() {
      mount.innerHTML = "<table><thead><tr>" + cols.map((c) => `<th>${c.label}</th>`).join("") + "<th class='noprint'></th></tr></thead><tbody>" +
        (rows.length ? rows.map((r, i) => "<tr>" + cols.map((c) => `<td>${c.fmt ? c.fmt(r[c.key]) : r[c.key]}</td>`).join("") + `<td class='noprint'><button class='alt' data-del='${i}' aria-label='Delete row ${i + 1}'>✕</button></td></tr>`).join("") :
          `<tr><td class='l' colspan='${cols.length + 1}'>No data yet. Run a trial.</td></tr>`) + "</tbody></table>";
      mount.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { rows.splice(+b.dataset.del, 1); save(); });
      onChange && onChange(rows);
    }
    function save() { store.set("rows", rows); render(); }
    render();
    return { add(r) { rows.push(r); save(); }, clear() { rows = []; save(); }, get rows() { return rows; } };
  }

  // Simple scatter/line chart on canvas. series:[{pts:[[x,y]],color,line,label}]
  function chart(cv, series, o) {
    o = o || {};
    const W = 720, H = 400, m = { l: 62, r: 20, t: 28, b: 52 };
    cv.width = W * 2; cv.height = H * 2;
    const g = cv.getContext("2d"); g.scale(2, 2);
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue("--ink").trim() || "#222", line = cs.getPropertyValue("--line").trim() || "#ccc";
    g.clearRect(0, 0, W, H); g.font = "13px system-ui,Arial"; g.fillStyle = ink;
    const all = series.flatMap((s) => s.pts);
    if (!all.length) { g.fillText("Your graph will appear here.", W / 2 - 80, H / 2); return; }
    let x0 = o.xmin ?? Math.min(...all.map((p) => p[0])), x1 = o.xmax ?? Math.max(...all.map((p) => p[0]));
    let y0 = o.ymin ?? Math.min(0, ...all.map((p) => p[1] - (p[2] || 0))), y1 = o.ymax ?? Math.max(...all.map((p) => p[1] + (p[2] || 0)));
    if (x0 === x1) { x0 -= 1; x1 += 1; } if (y0 === y1) { y0 -= 1; y1 += 1; }
    const pad = (y1 - y0) * 0.06; if (o.ymax == null) y1 += pad; if (o.ymin == null && y0 < 0) y0 -= pad;
    const X = (v) => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = (v) => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    function ticks(a, b, n) { const raw = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, s = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; const t = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) t.push(+v.toFixed(10)); return t; }
    g.strokeStyle = line; g.lineWidth = 1;
    ticks(x0, x1, 7).forEach((v) => { g.beginPath(); g.moveTo(X(v), m.t); g.lineTo(X(v), H - m.b); g.stroke(); g.textAlign = "center"; g.fillText(String(v), X(v), H - m.b + 16); });
    ticks(y0, y1, 6).forEach((v) => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(W - m.r, Y(v)); g.stroke(); g.textAlign = "right"; g.fillText(String(v), m.l - 6, Y(v) + 4); });
    g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, H - m.b); g.lineTo(W - m.r, H - m.b); g.stroke();
    if (y0 < 0 && y1 > 0) { g.beginPath(); g.moveTo(m.l, Y(0)); g.lineTo(W - m.r, Y(0)); g.stroke(); }
    g.textAlign = "center"; g.fillText(o.xlabel || "", (m.l + W - m.r) / 2, H - 10);
    g.save(); g.translate(16, (m.t + H - m.b) / 2); g.rotate(-Math.PI / 2); g.fillText(o.ylabel || "", 0, 0); g.restore();
    if (o.title) { g.font = "bold 14px system-ui,Arial"; g.fillText(o.title, W / 2, 16); g.font = "13px system-ui,Arial"; }
    let lx = m.l + 10, ly = m.t + 14;
    series.forEach((s, si) => {
      const c = s.color || ["#0f766e", "#b45309", "#7c3aed", "#be123c"][si % 4];
      const pts = s.pts.slice().sort((a, b) => a[0] - b[0]);
      if (s.line) { g.strokeStyle = c; g.lineWidth = s.dash ? 1.5 : 2.5; g.setLineDash(s.dash ? [6, 4] : []); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); g.setLineDash([]); }
      if (s.err !== false) { g.strokeStyle = c; g.lineWidth = 1.5; pts.forEach((p) => { if (!(p[2] > 0)) return; const a = Y(p[1] - p[2]), b = Y(p[1] + p[2]), x = X(p[0]); g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.moveTo(x - 5, a); g.lineTo(x + 5, a); g.moveTo(x - 5, b); g.lineTo(x + 5, b); g.stroke(); }); }
      if (!s.noDots) { g.fillStyle = c; pts.forEach((p) => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 4, 0, 7); g.fill(); }); }
      if (s.label) { g.fillStyle = c; g.textAlign = "left"; const t = "● " + s.label, w = g.measureText(t).width + 16; if (lx + w > W - m.r) { lx = m.l + 10; ly += 16; } g.fillText(t, lx, ly); lx += w; }
    });
  }

  function regress(pts) {
    const n = pts.length; if (n < 2) return null;
    const sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
    const sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), syy = pts.reduce((a, p) => a + p[1] * p[1], 0);
    const d = n * sxx - sx * sx; if (!d) return null;
    const m = (n * sxy - sx * sy) / d, b = (sy - m * sx) / n;
    const r = (n * sxy - sx * sy) / Math.sqrt(d * (n * syy - sy * sy) || 1);
    return { m, b, r2: r * r };
  }

  // Export a printable report with the student's answers and data
  function exportReport(title, tableMountId) {
    const name = (document.getElementById("studentId") || {}).value || "";
    const qs = [...document.querySelectorAll("[data-key]")].map((el) => {
      const lab = el.closest(".panel")?.querySelector("h3,label")?.innerText || el.dataset.key;
      return `<h3>${lab}</h3><p>${(el.value || "<i>(blank)</i>").replace(/\n/g, "<br>")}</p>`;
    }).join("");
    const tbl = document.getElementById(tableMountId)?.innerHTML || "";
    const cv = document.querySelector("canvas");
    const img = cv ? `<img src="${cv.toDataURL()}" style="max-width:100%">` : "";
    const html = `<!doctype html><meta charset=utf-8><title>${title}</title><style>body{font:15px Arial;max-width:800px;margin:20px auto}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}button{display:none}</style><h1>${title}</h1><p><b>Name:</b> ${name}</p><h2>Data</h2>${tbl}<h2>Graph</h2>${img}<h2>Analysis</h2>${qs}`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = (name || "student").replace(/\W+/g, "_") + "_" + LAB + ".html"; a.click();
  }

  /* ---------- Statistics ---------- */
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
  const sem = (a) => a.length < 2 ? 0 : sd(a) / Math.sqrt(a.length);
  function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d; for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  function igammaP(a, x) { if (x <= 0) return 0; if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 300; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-12) break; } return sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); } let b = x + 1 - a, c = 1e30, d = 1 / b, h = d; for (let i = 1; i < 300; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-12) break; } return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; }
  const tP = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);                 // two-tailed p for t
  const chiP = (x2, df) => 1 - igammaP(df / 2, x2 / 2);                          // upper-tail p for chi-square
  function tCrit(df, conf) { conf = conf || 0.95; let lo = 0, hi = 50; for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (tP(mid, df) > 1 - conf) lo = mid; else hi = mid; } return (lo + hi) / 2; }
  function welch(a, b) { const n1 = a.length, n2 = b.length; if (n1 < 2 || n2 < 2) return null; const v1 = sd(a) ** 2 / n1, v2 = sd(b) ** 2 / n2, se = Math.sqrt(v1 + v2); if (!se) return null; const t = (mean(a) - mean(b)) / se, df = (v1 + v2) ** 2 / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1)); return { t, df, p: tP(t, df) }; }
  function chiSq(obs, exp) { const x2 = obs.reduce((s, o, i) => s + (o - exp[i]) ** 2 / exp[i], 0); return x2; }
  function ci95(a) { return a.length < 2 ? 0 : tCrit(a.length - 1) * sem(a); }
  function summary(a) { return { n: a.length, mean: mean(a), sd: sd(a), sem: sem(a), ci: ci95(a) }; }
  function fmtP(p) { return p < 0.001 ? "p < 0.001" : "p = " + p.toFixed(3); }
  const stats = { mean, sd, sem, tP, chiP, tCrit, welch, chiSq, ci95, summary, fmtP };

  /* ---------- Pre-lab quiz: questions [{q, opts:[..], a:index, why}] ---------- */
  function quiz(mount, qs, gateIds) {
    const key = "quiz"; let state = store.get(key, {});
    function render() {
      mount.innerHTML = qs.map((q, i) => `<fieldset class="panel" style="margin:10px 0"><legend><b>${i + 1}.</b> ${q.q}</legend>` +
        q.opts.map((o, j) => `<label style="font-weight:400;margin:4px 0"><input type="radio" name="qz${i}" value="${j}" ${state[i] === j ? "checked" : ""}> ${o}</label>`).join("") +
        (state["c" + i] ? `<div class="callout" style="border-color:${state[i] === q.a ? "var(--good)" : "var(--bad)"}"><b>${state[i] === q.a ? "Correct." : "Not quite."}</b> ${q.why}</div>` : "") + `</fieldset>`).join("") +
        `<div class="row"><button id="qzCheck">Check answers</button><span class="stat" id="qzScore"></span></div>`;
      mount.querySelectorAll("input[type=radio]").forEach((r) => r.onchange = () => { state[+r.name.slice(2)] = +r.value; store.set(key, state); });
      mount.querySelector("#qzCheck").onclick = () => { qs.forEach((_, i) => { if (state[i] !== undefined) state["c" + i] = 1; }); store.set(key, state); render(); };
      const done = qs.filter((q, i) => state["c" + i] && state[i] === q.a).length;
      const checked = Object.keys(state).some((k2) => k2[0] === "c");
      mount.querySelector("#qzScore").textContent = checked ? `${done} / ${qs.length} correct` : "";
      if (checked) store.set("quizScore", { correct: done, total: qs.length });
    }
    render();
  }

  /* ---------- Misc ---------- */
  function csv(name, header, rows) {
    const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const text = [header.map(esc).join(",")].concat(rows.map((r) => r.map(esc).join(","))).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; a.click();
  }
  // Move work between computers: export/import every saved key for this lab as JSON
  function progress(exportBtn, importInput) {
    const pre = "dxbench:" + LAB + ":";
    exportBtn.onclick = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key.startsWith(pre)) o[key] = localStorage.getItem(key); } const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: "application/json" })); a.download = LAB + "_progress.json"; a.click(); };
    importInput.onchange = () => { const f = importInput.files[0]; if (!f) return; f.text().then((t) => { try { const o = JSON.parse(t); Object.keys(o).forEach((key) => key.startsWith(pre) && localStorage.setItem(key, o[key])); location.reload(); } catch (e) { alert("That file could not be read."); } }); };
  }
  /* ---------- Access: teacher codes, encrypted answer keys, class links ----------
     The built site ships access.js (window.DXBENCH_ACCESS). Without it (the dev folder) nothing is locked.
     - Each lab has a random content key (CK). Answer-key blocks are AES-GCM encrypted with it at build time.
     - Each teacher code (one per lab, plus a bundle code) wraps the CKs it unlocks (PBKDF2 -> AES-GCM).
     - A class link carries a per-lab student token derived from the CK. The page stores only a hash of it,
       so students can open labs with the link but cannot recover a code or decrypt the keys. */
  const ACCESS = (typeof window !== "undefined" && window.DXBENCH_ACCESS) || null;
  const LABNUM = ((typeof location !== "undefined" && String(location.pathname || "").match(/lab(\d\d)\.html$/)) || [])[1] || ((String(LAB || "").match(/^lab(\d\d)$/) || [])[1]) || null;
  const te = typeof TextEncoder !== "undefined" ? new TextEncoder() : null, td = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
  const lsGet = (k2) => { try { return localStorage.getItem(k2); } catch (e) { return null; } };
  const lsSet = (k2, v) => { try { localStorage.setItem(k2, v); } catch (e) {} };
  const b64e = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const b64uE = (str) => b64e(te.encode(str)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const b64uD = (s) => td.decode(b64d(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)));
  const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  async function sha256hex(data) { const h = await crypto.subtle.digest("SHA-256", typeof data === "string" ? te.encode(data) : data); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
  async function tokenFor(ck) { const tag = te.encode("student-token"), buf = new Uint8Array(ck.length + tag.length); buf.set(ck); buf.set(tag, ck.length); return (await sha256hex(buf)).slice(0, 24); }
  // Returns { "04": ckBytes, ... } for every lab the code unlocks (empty if the code is wrong)
  async function tryCode(code) {
    const out = {}; if (!ACCESS) return out;
    const base = await crypto.subtle.importKey("raw", te.encode(normCode(code)), "PBKDF2", false, ["deriveKey"]);
    for (const c of ACCESS.codes) {
      const kek = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64d(c.salt), iterations: c.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      let hit = false;
      for (const [nn, w] of Object.entries(c.w)) {
        try { out[nn] = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(w.iv) }, kek, b64d(w.ct))); hit = true; } catch (e) { if (!hit) break; }
      }
      if (hit) break;
    }
    return out;
  }
  function saveKeys(map) { Object.entries(map).forEach(([nn, ck]) => lsSet("dxbench:ck:" + nn, b64e(ck))); }
  function savedKey(nn) { const v = lsGet("dxbench:ck:" + nn); return v ? b64d(v) : null; }
  async function keyIsValid(nn, ck) { return !!(ACCESS && ACCESS.labs[nn] && ck && (await sha256hex(await tokenFor(ck))) === ACCESS.labs[nn].tokenHash); }
  // Class link: #c=<base64url JSON {v, n: class name, u: Apps Script URL, k: {NN: token}}>
  function readClass() {
    const m = typeof location !== "undefined" && location.hash.match(/[#&]c=([A-Za-z0-9_-]+)/);
    if (m) { try { const j = JSON.parse(b64uD(m[1])); if (j && j.k) lsSet("dxbench:class", JSON.stringify(j)); } catch (e) {} }
    try { return JSON.parse(lsGet("dxbench:class") || "null"); } catch (e) { return null; }
  }
  async function classOpens(nn, cls) { return !!(ACCESS && cls && cls.k && cls.k[nn] && ACCESS.labs[nn] && (await sha256hex(cls.k[nn])) === ACCESS.labs[nn].tokenHash); }
  async function makeClassLink(base, name, url, ckMap) {
    const k = {}; for (const [nn, ck] of Object.entries(ckMap)) k[nn] = await tokenFor(ck);
    return base + "#c=" + b64uE(JSON.stringify({ v: 1, n: name, u: url || "", k }));
  }

  let teacherOn = false;
  function teacherMode() {
    const want = typeof location !== "undefined" && new URLSearchParams(location.search).has("teacher");
    teacherOn = ACCESS ? (want && !!LABNUM && !!lsGet("dxbench:ck:" + LABNUM)) : want;
    document.querySelectorAll("[data-teacher]").forEach((e) => e.hidden = !teacherOn);
    return teacherOn;
  }
  // Decrypt answer-key blocks. Elements the page script already filled (by id) are kept, so live values survive.
  async function revealTeacher(ck) {
    const key = await crypto.subtle.importKey("raw", ck, "AES-GCM", false, ["decrypt"]);
    for (const el of document.querySelectorAll("[data-teacher][data-enc]")) {
      try {
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(el.dataset.iv) }, key, b64d(el.dataset.enc));
        const tpl = document.createElement("template"); tpl.innerHTML = td.decode(pt);
        tpl.content.querySelectorAll("[id]").forEach((n) => {
          const live = document.getElementById(n.id);
          if (live && el.contains(live)) { [...n.attributes].forEach((a) => { if (a.name !== "hidden") live.setAttribute(a.name, a.value); }); live.hidden = n.hidden; n.replaceWith(live); }
        });
        el.replaceChildren(tpl.content); el.removeAttribute("data-enc");
        el.querySelectorAll("[data-teacher]").forEach((n) => n.hidden = false);
      } catch (e) { el.insertAdjacentHTML("afterbegin", "<p class='note'>This answer key could not be unlocked on this device. Re-enter your teacher code on the Teacher page.</p>"); }
    }
  }
  function gate(msg, showForm) {
    let g = document.getElementById("apbGate");
    if (!g) { g = document.createElement("div"); g.id = "apbGate"; g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); document.body.appendChild(g); }
    g.innerHTML = `<div class="apb-card"><h2>Virtual Dissection Lab Bench</h2><p>${msg}</p>` + (showForm ?
      `<p class="note">Students: open the class link your teacher gave you. It unlocks the labs on this device.</p>
       <details><summary>I'm the teacher</summary><label for="apbCode">Teacher code (from your TPT download)</label><input type="text" id="apbCode" autocomplete="off" spellcheck="false"><div class="row"><button id="apbGo">Unlock</button><span class="stat" id="apbMsg"></span></div><p class="note">Or set up your class on the <a href="teacher.html">Teacher page</a>.</p></details>` : "") + `</div>`;
    const go = g.querySelector("#apbGo");
    if (go) go.onclick = async () => {
      const m = g.querySelector("#apbMsg"); m.textContent = "Checking…";
      const got = await tryCode(g.querySelector("#apbCode").value);
      if (got[LABNUM]) { saveKeys(got); m.textContent = "Unlocked."; location.reload(); } else m.textContent = Object.keys(got).length ? "That code is for a different lab." : "That code was not recognized.";
    };
  }
  async function initAccess() {
    if (!ACCESS || !LABNUM) return;
    let ok = false;
    try {
      const ck = savedKey(LABNUM);
      if (ck && await keyIsValid(LABNUM, ck)) { ok = true; if (teacherOn) { await revealTeacher(ck); sectionNav(); } }
      else if (ck) localStorage.removeItem("dxbench:ck:" + LABNUM);
      if (!ok) ok = await classOpens(LABNUM, readClass());
    } catch (e) { ok = false; }
    if (ok) { document.documentElement.classList.remove("apb-locked"); const g = document.getElementById("apbGate"); if (g) g.remove(); }
    else gate("This lab is locked on this device.", true);
  }
  if (ACCESS && LABNUM && typeof document !== "undefined") { document.documentElement.classList.add("apb-locked"); }

  /* ---------- Submit to the teacher's Google Sheet ---------- */
  const escH = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function labelFor(el) {
    if (el.labels && el.labels[0]) return el.labels[0].innerText.trim().slice(0, 300);
    const p = el.closest(".panel,fieldset"); const h = p && p.querySelector("h3,legend,label");
    return h ? h.innerText.trim().slice(0, 300) : el.dataset.key;
  }
  function collectAnswers() {
    return [...document.querySelectorAll("textarea[data-key],input[data-key],select[data-key]")].map((el) => ({
      key: el.dataset.key, label: labelFor(el), value: el.type === "checkbox" ? (el.checked ? "yes" : "no") : el.value }));
  }
  function shrinkCanvas(c) {
    const w = Math.min(900, c.width), h = Math.round(c.height * w / c.width), o = document.createElement("canvas"); o.width = w; o.height = h;
    const g = o.getContext("2d"); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#fff"; g.fillRect(0, 0, w, h); g.drawImage(c, 0, 0, w, h);
    return o.toDataURL("image/jpeg", 0.82);
  }
  // A self-contained snapshot of the student's page: answers, tables and graphs. Answer keys are never included.
  function snapshotReport(meta) {
    const live = document.querySelector("main"); if (!live) return "";
    const main = live.cloneNode(true);
    const sC = [...live.querySelectorAll("canvas")], dC = [...main.querySelectorAll("canvas")];
    sC.forEach((c, i) => { const d = dC[i]; if (!d) return; if (!c.width || !c.height || c.offsetParent === null) { d.remove(); return; } const img = document.createElement("img"); img.src = shrinkCanvas(c); img.alt = c.getAttribute("aria-label") || "graph"; d.replaceWith(img); });
    const sF = [...live.querySelectorAll("input,textarea,select")], dF = [...main.querySelectorAll("input,textarea,select")];
    sF.forEach((s, i) => { const d = dF[i]; if (!d) return;
      if (s.tagName === "TEXTAREA") { const div = document.createElement("div"); div.className = "ans"; div.textContent = s.value || "(blank)"; d.replaceWith(div); }
      else if (s.tagName === "SELECT") { const b = document.createElement("b"); b.textContent = s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ""; d.replaceWith(b); }
      else if (s.type === "checkbox" || s.type === "radio") { if (s.checked) d.setAttribute("checked", ""); else d.removeAttribute("checked"); d.setAttribute("disabled", ""); }
      else if (s.type === "file" || s.type === "range") d.replaceWith(document.createTextNode(s.type === "range" ? s.value : ""));
      else { const b = document.createElement("b"); b.textContent = s.value; d.replaceWith(b); } });
    main.querySelectorAll("[data-teacher],script,button,.noprint,#apbSubmit,details:not([open])").forEach((n) => n.remove());
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escH(meta.title)} - ${escH(meta.student)}</title><style>body{font:15px/1.5 Arial,sans-serif;max-width:900px;margin:20px auto;padding:0 14px;color:#111}table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #999;padding:3px 7px;text-align:right}th{background:#eef5f4}.ans{border-left:4px solid #0f766e;background:#f4faf9;padding:8px 10px;white-space:pre-wrap;margin:6px 0}img{max-width:100%}.panel{border:1px solid #ddd;border-radius:8px;padding:8px 12px;margin:10px 0}h2{border-bottom:2px solid #0f766e;padding-bottom:3px}.hdr{background:#0f766e;color:#fff;padding:10px 14px;border-radius:8px}</style></head><body>
<div class="hdr"><b>${escH(meta.title)}</b><br>Student: ${escH(meta.student)} · Class: ${escH(meta.cls)} · Submitted ${escH(new Date().toLocaleString())}${meta.quiz ? ` · Pre-lab quiz ${meta.quiz.correct}/${meta.quiz.total}` : ""}</div>${main.innerHTML}</body></html>`;
  }
  function jsonp(url, ms) {
    return new Promise((res) => {
      const cb = "apbcb" + Math.random().toString(36).slice(2); const s = document.createElement("script"); let done = false;
      const fin = (v) => { if (done) return; done = true; try { delete window[cb]; } catch (e) {} s.remove(); res(v); };
      window[cb] = (d) => fin(d); s.onerror = () => fin(null); setTimeout(() => fin(null), ms || 12000);
      s.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb; document.head.appendChild(s);
    });
  }
  async function submitToSheet(cls, statusEl) {
    const name = ((document.getElementById("studentId") || {}).value || "").trim();
    if (!name) { statusEl.textContent = "Type your name in the box at the top of the lab first."; return false; }
    if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^/?#]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(cls.u || ""))) { statusEl.textContent = "This class link has an invalid hand-in address. Ask your teacher for a new link, and download your report for now."; return false; }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const meta = { title: document.title.split("|")[0].trim(), student: name, cls: cls.n || "", quiz: store.get("quizScore", null) };
    const payload = { v: 1, id, lab: LABNUM, title: meta.title, cls: meta.cls, student: name, quiz: meta.quiz, answers: collectAnswers(), report: snapshotReport(meta) };
    statusEl.textContent = "Sending…";
    try { await fetch(cls.u, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }); }
    catch (e) { statusEl.textContent = "Could not reach the sheet. Check your internet connection and try again."; return false; }
    for (let i = 0; i < 5; i++) {
      const r = await jsonp(cls.u + "?action=check&id=" + encodeURIComponent(id), 10000);
      if (r && r.ok) { statusEl.textContent = "Received by your teacher ✓ (" + new Date().toLocaleTimeString() + ")"; store.set("lastSubmit", Date.now()); return true; }
      await new Promise((z) => setTimeout(z, 2000));
    }
    statusEl.textContent = "Sent, but the sheet did not confirm. Try once more, and download your report as a backup.";
    return false;
  }
  function addSubmitPanel() {
    if (!LABNUM || document.getElementById("apbSubmit")) return;
    const hand = [...document.querySelectorAll("h2")].find((h) => /hand in/i.test(h.textContent)); if (!hand) return;
    const cls = readClass(), box = document.createElement("div"); box.className = "panel noprint"; box.id = "apbSubmit";
    if (!cls || !cls.u) box.innerHTML = "<h3>Submit to your teacher</h3><p class='note'>Your class link does not include an online hand-in. Download your report below and turn it in the way your teacher asks.</p>";
    else {
      const last = store.get("lastSubmit", null);
      box.innerHTML = `<h3>Submit to your teacher</h3><p class="note">Class: <b>${escH(cls.n || "")}</b>. You can submit more than once; your teacher sees every version.${last ? " Last submitted " + escH(new Date(last).toLocaleString()) + "." : ""}</p><div class="row"><button id="apbSend" type="button">Submit my lab</button><span class="stat" id="apbStatus" role="status"></span></div>`;
      box.querySelector("#apbSend").onclick = async (ev) => { ev.target.disabled = true; await submitToSheet(cls, box.querySelector("#apbStatus")); ev.target.disabled = false; };
    }
    hand.insertAdjacentElement("afterend", box);
  }
  /* ---------- Sticky section navigation (built from the numbered h2 headings) ---------- */
  function sectionNav() {
    const main = document.querySelector("main"); if (!main) return; const old = document.getElementById("apbNav"); if (old) { old.remove(); if (sectionNav.off) sectionNav.off(); }
    const SHORT = [[/learning objectives/i, "Objectives"], [/pre-?lab/i, "Pre-lab"], [/background/i, "Background"], [/part a/i, "Part A"], [/part b/i, "Part B"], [/error/i, "Errors"], [/data analysis|^analysis/i, "Analysis"], [/conclusion/i, "Conclusion"], [/extended response/i, "Responses"], [/hand in/i, "Hand in"], [/teacher/i, "Teacher"]];
    const hs = [...main.querySelectorAll(":scope > h2")].filter((h) => /teacher section/i.test(h.textContent) ? teacherOn : /^\s*\d+\s*·/.test(h.textContent));
    if (hs.length < 3) return;
    const items = hs.map((h, i) => {
      const raw = h.textContent.replace(/^\s*\d+\s*·\s*/, "").trim(), hit = SHORT.find(([re]) => re.test(raw));
      if (!h.id) h.id = "sec-" + (i + 1);
      return { h, label: hit ? hit[1] : raw.split(/[:(]/)[0].trim() };
    });
    const bar = document.createElement("nav"); bar.id = "apbNav"; bar.className = "noprint"; bar.setAttribute("aria-label", "Lab sections");
    bar.innerHTML = '<div class="wrap"><ol>' + items.map((it, i) => `<li><a href="#${it.h.id}" data-i="${i}"><span class="num">${i + 1}</span>${escH(it.label)}</a></li>`).join("") + "</ol></div>";
    const top = document.querySelector("header.top"); (top || document.body.firstChild).insertAdjacentElement(top ? "afterend" : "beforebegin", bar);
    const links = [...bar.querySelectorAll("a")];
    links.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); const h = items[+a.dataset.i].h; window.scrollTo({ top: h.getBoundingClientRect().top + scrollY - bar.offsetHeight - 10, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); history.replaceState(null, "", "#" + h.id); setOn(+a.dataset.i); lock = Date.now() + 1200; }));
    let cur = -1, lock = 0;
    function update() {
      if (Date.now() < lock) return;
      const y = bar.offsetHeight + 40; let k = 0;
      items.forEach((it, i) => { if (it.h.getBoundingClientRect().top - y <= 0) k = i; });
      setOn(k);
    }
    function setOn(k) {
      if (k === cur) return; cur = k;
      links.forEach((a, i) => { a.classList.toggle("on", i === k); if (i === k) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      const a = links[k], ol = bar.querySelector("ol"); if (a && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2, behavior: "auto" });
    }
    const onEnd = () => { lock = 0; update(); }, onRes = () => { cur = -1; update(); };
    addEventListener("scroll", update, { passive: true }); addEventListener("scrollend", onEnd); addEventListener("resize", onRes); update();
    sectionNav.off = () => { removeEventListener("scroll", update); removeEventListener("scrollend", onEnd); removeEventListener("resize", onRes); };
  }
  if (typeof document !== "undefined" && typeof window !== "undefined" && window.addEventListener) {
    const boot = () => { if (LABNUM) { addSubmitPanel(); sectionNav(); initAccess(); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else setTimeout(boot, 0);
  }
  const access = { ACCESS, readClass, classOpens, tryCode, saveKeys, savedKey, keyIsValid, makeClassLink, normCode, jsonp, escH };

  return { store, student, answers, dataTable, chart, regress, gauss, mulberry32, hash, exportReport, snapshotReport, stats, quiz, csv, progress, teacherMode, access };
})();
