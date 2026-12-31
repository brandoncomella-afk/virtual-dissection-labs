/* kit.js: page components shared by every dissection lab page (stations, data grids, checkpoints, design bench, analyzer).
   Original code by Mr C's Science. Needs lab.js (Bench) and core.js (Core) loaded first.
   A lab page calls Kit.start({...}) first, then Kit.station / Kit.checkpoint / Kit.design / Kit.analyzer. */
const Kit = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fx = (x, d) => (typeof x === "number" && Number.isFinite(x) ? x.toFixed(d).replace("-", "−") : "n/a");
  const sig = (x, n) => (Number.isFinite(x) ? String(Number(Number(x).toPrecision(n || 3))).replace("-", "−") : "n/a");
  const st = Bench.stats, ERR = { ci: "95% CI", sem: "SEM", sd: "SD" };
  const PAL = ["#0f766e", "#b45309", "#7c3aed", "#be123c", "#1d4ed8", "#4d7c0f", "#475569"];
  let S = null, TEACHER = false, truthFn = null, sets = [], analyzers = [], onAll = [], checks = [];

  /* ---------- start-up ---------- */
  function start(o) {
    S = Bench.student(); Bench.answers(); TEACHER = Bench.teacherMode();
    Bench.progress($("saveProg"), $("loadProg")); truthFn = o.truth || (() => ({}));
    if (o.quiz) Bench.quiz($("quiz"), o.quiz);
    if (o.rubric && $("rubricMount")) rubric($("rubricMount"), o.rubric, "rub");
    const tOut = $("truthOut"), showTruth = () => { if (TEACHER && tOut && o.truthText) tOut.innerHTML = o.truthText(truth()); };
    showTruth(); $("studentId").addEventListener("input", showTruth);
    $("dlReport").onclick = () => { if (needName()) { const meta = { title: document.title.split("|")[0].trim(), student: S.name, cls: (Bench.access.readClass() || {}).n || "", quiz: Bench.store.get("quizScore", null) }; save(fileBase() + ".html", Bench.snapshotReport(meta), "text/html"); } };
    $("dlCsv").onclick = () => { const rows = []; sets.forEach((s) => { rows.push(["# " + s.title], s.header()); s.rows().forEach((r) => rows.push(r)); rows.push([]); }); Bench.csv(fileBase() + ".csv", ["Virtual Dissection Lab Bench: " + document.title.split("|")[0].trim(), "Student: " + S.name], rows); };
  }
  const truth = () => truthFn(S.rngFor);
  const rng = (tag) => S.rngFor(tag);
  const fileBase = () => (S.name || "student").replace(/\W+/g, "_") + "_" + document.body.dataset.lab;
  function save(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
  // A name is needed before data are collected, because it seeds the personal data set.
  function needName() { if (S.name) return true; const el = $("studentId"); el.focus(); el.scrollIntoView({ block: "center" }); let m = $("needName"); if (!m) { m = document.createElement("p"); m.id = "needName"; m.setAttribute("role", "alert"); m.style.fontWeight = "700"; el.insertAdjacentElement("afterend", m); el.addEventListener("input", () => { m.textContent = ""; }); } m.textContent = "Type your name first. It seeds your personal data set."; return false; }
  const changed = () => { onAll.forEach((f) => f()); analyzers.forEach((a) => a.refresh()); };

  /* ---------- small pieces ---------- */
  function rowStore(key) { const o = { rows: Bench.store.get(key, []), save() { Bench.store.set(key, o.rows); }, add(r) { o.rows.push(r); o.save(); }, clear() { o.rows.length = 0; o.save(); }, used: () => o.rows.filter((r) => r.inc !== false), unjustified: () => o.rows.filter((r) => r.inc === false && !(r.why || "").trim()).length }; return o; }
  function nextRun(tag) { const n = Bench.store.get("n_" + tag, 0) + 1; Bench.store.set("n_" + tag, n); return n; }
  function remember(el, key, def, cb) {
    const v = Bench.store.get("ui:" + key, def), box = el.type === "checkbox";
    if (box) el.checked = !!v; else if (el.tagName === "SELECT") { if ([...el.options].some((o) => o.value === String(v))) el.value = v; } else el.value = v;
    const f = () => { Bench.store.set("ui:" + key, box ? el.checked : el.value); cb && cb(); };
    el.addEventListener("change", f); if (!box && el.tagName !== "SELECT") el.addEventListener("input", f);
  }
  function confirmClear(btn, what, fn) { btn.onclick = () => { if (confirm("Delete " + what + "? This cannot be undone.")) fn(); }; }
  function checklist(mount, items) { const N = { ok: "OK", warn: "Check", bad: "Problem", info: "Note" }; mount.innerHTML = '<ul class="chk">' + items.map((i) => `<li class="${i.level}"><span class="tag">${N[i.level]}</span> ${esc(i.text)}</li>`).join("") + "</ul>"; }
  function rubric(mount, items, key) {
    const state = Bench.store.get(key, {});
    mount.innerHTML = '<fieldset class="panel rubric"><legend><b>Self-score checklist</b></legend>' + items.map((t, i) => `<label><input type="checkbox" data-r="${i}"${state[i] ? " checked" : ""}> ${t}</label>`).join("") + '<p class="stat"></p></fieldset>';
    const upd = () => { mount.querySelector(".stat").textContent = Object.values(state).filter(Boolean).length + " of " + items.length + " criteria met"; };
    mount.querySelectorAll("[data-r]").forEach((b) => (b.onchange = () => { state[b.dataset.r] = b.checked; Bench.store.set(key, state); upd(); })); upd();
  }

  /* ---------- checkpoints: the student calculates first, then the page fills in the column ----------
     cfg: {id, mount, title, html(ctx), ctx() -> object or null, need: text, fields:[{id,label,unit,value(ctx)}], tol, worked(ctx)}
     Passing once (or two honest tries) unlocks; Kit.unlocked(id) tells grids and the analyzer. */
  const unlocked = (id) => !id || TEACHER || !!Bench.store.get("ckp:" + id, false);
  function checkpoint(cfg) {
    checks.push(cfg); const m = $(cfg.mount), tol = cfg.tol || 0.03; let tries = Bench.store.get("ckt:" + cfg.id, 0);
    function render() {
      const c = cfg.ctx(), done = Bench.store.get("ckp:" + cfg.id, false);
      m.innerHTML = `<div class="panel ckpt"><h3>${cfg.title}</h3>` + (!c ? `<p class="note">${cfg.need || "Collect a row of data first."}</p></div>` :
        `<div>${cfg.html(c)}</div><div class="grid2">${cfg.fields.map((f) => `<div><label for="ck_${cfg.id}_${f.id}">${f.label}${f.unit ? " (" + f.unit + ")" : ""}</label><input type="text" inputmode="decimal" autocomplete="off" id="ck_${cfg.id}_${f.id}"></div>`).join("")}</div><div class="row"><button type="button" class="ckgo">Check my calculation</button></div><div class="callout ckout" role="status"${done ? "" : " hidden"}>${done ? "<b>Checkpoint complete.</b> You can practice with other rows at any time." : ""}</div></div>`);
      if (!c) return;
      cfg.fields.forEach((f) => remember($(`ck_${cfg.id}_${f.id}`), `ck_${cfg.id}_${f.id}`, ""));
      m.querySelector(".ckgo").onclick = () => {
        const c2 = cfg.ctx(), out = m.querySelector(".ckout"); out.hidden = false; if (!c2) return render();
        const res = cfg.fields.map((f) => { const v = parseFloat($(`ck_${cfg.id}_${f.id}`).value.replace(/−/g, "-").replace(/,/g, "")), e = f.value(c2); return { f, v, e, ok: Number.isFinite(v) && Math.abs(v - e) <= Math.max(Math.abs(e) * tol, f.abs || 0) + 1e-9 }; });
        if (res.some((r) => !Number.isFinite(r.v))) { out.style.borderColor = "var(--bad)"; out.textContent = "Type a number in every box."; return; }
        const ok = res.every((r) => r.ok); if (!ok) { tries++; Bench.store.set("ckt:" + cfg.id, tries); }
        out.style.borderColor = ok ? "var(--good)" : "var(--bad)";
        if (ok || tries >= 2) Bench.store.set("ckp:" + cfg.id, true);
        out.innerHTML = ok ? "<b>Correct.</b> " + (cfg.after || "The page now fills in this calculation for every row.") :
          "<b>Not yet.</b> Check: " + res.filter((r) => !r.ok).map((r) => r.f.label).join(", ") + ". " + (tries >= 2 ? "Here is the worked solution. Study it, then try another row.<br>" + cfg.worked(c2) : "Check your units, and check which numbers you used. After one more try the page will show a worked solution.");
        changed(); if (cfg.onDone) cfg.onDone();
      };
    }
    render(); let key = JSON.stringify(cfg.ctx()); onAll.push(() => { const k2 = JSON.stringify(cfg.ctx()); if (k2 !== key) { key = k2; render(); } });
    return { render };
  }

  /* ---------- data grid: one row per trial, with a Use? box and a reason ----------
     cols: [{h: header, f(row) -> html, csv(row) optional, lock: checkpoint id optional}] */
  function grid(mount, store, cols, title) {
    const val = (c, r, i) => (unlocked(c.lock) ? c.f(r, i) : "<span title='Finish the calculation checkpoint'>?</span>");
    function render() {
      const rows = store.rows, box = mount.querySelector(".scroll"), left = box ? box.scrollLeft : 0;
      mount.innerHTML = '<div class="scroll"><table><thead><tr><th>#</th><th>Use?</th>' + cols.map((c) => `<th>${c.h}</th>`).join("") + "<th>If not used, why?</th>" + (TEACHER ? "<th>Hidden: mishap</th>" : "") + '<th class="noprint"></th></tr></thead><tbody>' +
        (rows.length ? rows.map((r, i) => { const inc = r.inc !== false; return `<tr class="${inc ? "" : "exrow"}"><td>${i + 1}</td><td><input type="checkbox" data-inc="${i}"${inc ? " checked" : ""} aria-label="Use row ${i + 1} in the analysis"></td>` + cols.map((c) => `<td>${val(c, r, i)}</td>`).join("") + `<td class="l"><input type="text" data-why="${i}" value="${esc(r.why || "")}" placeholder="${inc ? "(only if not used)" : "required: say why"}" aria-label="Reason for not using row ${i + 1}"></td>` + (TEACHER ? `<td>${esc(r.hidden || "none")}</td>` : "") + `<td class="noprint"><button type="button" class="alt" data-del="${i}" aria-label="Delete row ${i + 1}">✕</button></td></tr>`; }).join("") : `<tr><td class="l" colspan="${cols.length + 4 + (TEACHER ? 1 : 0)}">No data yet.</td></tr>`) + "</tbody></table></div>";
      if (left) mount.querySelector(".scroll").scrollLeft = left; // keep the place in a wide table
      mount.querySelectorAll("[data-inc]").forEach((b) => (b.onchange = () => { store.rows[+b.dataset.inc].inc = b.checked; store.save(); render(); changed(); }));
      mount.querySelectorAll("[data-why]").forEach((b) => (b.onchange = () => { store.rows[+b.dataset.why].why = b.value; store.save(); changed(); }));
      mount.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => { if (confirm("Delete row " + (+b.dataset.del + 1) + "?")) { store.rows.splice(+b.dataset.del, 1); store.save(); render(); changed(); } }));
    }
    render(); onAll.push(() => { if (!mount.contains(document.activeElement)) render(); });
    const strip = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
    sets.push({ title, header: () => ["#"].concat(cols.map((c) => strip(c.h)), ["Used", "Reason if not used"]), rows: () => store.rows.map((r, i) => [i + 1].concat(cols.map((c) => strip(String(val(c, r, i)))), [r.inc === false ? "no" : "yes", r.why || ""])) });
    return { render };
  }

  /* ---------- a data-collection station ----------
     cfg: {id, title, controls:[{id,label,type:"select"|"range"|"number"|"check",opts:[[value,label]],min,max,step,def,unit}], button, batch: n (button that runs n replicates),
           run(v, {rng, truth, n, rows}) -> row object (put a mishap name in row.hidden), cols, scene(mountEl, row, {still}, rows), onRow}
     HTML needed: <div id="st_ID"></div>. The station draws its controls, scene box and grid there. */
  function station(cfg) {
    const m = $("st_" + cfg.id), store = rowStore("rows_" + cfg.id), cid = (c) => `c_${cfg.id}_${c.id}`;
    const ctl = (c) => c.type === "check" ? `<label style="font-weight:400"><input type="checkbox" id="${cid(c)}"> ${c.label}</label>` :
      `<label for="${cid(c)}">${c.label}${c.type === "range" ? `: <span class="stat" id="${cid(c)}_o"></span>` : ""}</label>` + (c.type === "select" ? `<select id="${cid(c)}">${c.opts.map((o) => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select>` : `<input type="${c.type}" id="${cid(c)}" min="${c.min}" max="${c.max}" step="${c.step || "any"}">`);
    m.innerHTML = `<div class="station"><div class="ctls">${cfg.controls.map((c) => `<div>${ctl(c)}</div>`).join("")}</div><div class="row noprint"><button type="button" class="go">${cfg.button}</button>${cfg.batch ? `<button type="button" class="alt go3">${cfg.batchLabel || "Run " + cfg.batch + " replicates"}</button>` : ""}<button type="button" class="alt clr">Clear this table</button><span class="stat msg" role="status"></span></div><div class="vis" aria-live="off"></div><div class="gridm"></div></div>`;
    const vis = m.querySelector(".vis"), msg = m.querySelector(".msg");
    cfg.controls.forEach((c) => { const el = $(cid(c)), o = $(cid(c) + "_o"), sh = () => { if (o) o.textContent = el.value + (c.unit ? " " + c.unit : ""); if (cfg.onControls) cfg.onControls(values()); }; remember(el, cid(c), c.def !== undefined ? c.def : c.type === "select" ? c.opts[0][0] : c.type === "check" ? false : c.min, sh); sh(); });
    function values() { const v = {}; cfg.controls.forEach((c) => { const el = $(cid(c)); v[c.id] = c.type === "check" ? el.checked : c.type === "select" ? (el.value !== "" && !Number.isNaN(Number(el.value)) ? Number(el.value) : el.value) : Number(el.value); }); return v; }
    const G = grid(m.querySelector(".gridm"), store, cfg.cols, cfg.title);
    const blank = () => { vis.innerHTML = `<p class="note">${cfg.empty || "The run appears here."}</p>`; };
    const show = (row, still) => { if (cfg.scene) cfg.scene(vis, row, { still }, store.rows); };
    function go(k) {
      if (!needName()) return; const v = values(), bad = cfg.controls.find((c) => (c.type === "number" || c.type === "range") && !(v[c.id] >= c.min && v[c.id] <= c.max));
      if (bad) { msg.textContent = bad.label + " must be " + bad.min + " to " + bad.max + "."; return; }
      const why = cfg.valid && cfg.valid(v, store.rows); if (why) { msg.textContent = why; return; }
      if (store.rows.length + k > (cfg.maxRows || 80)) { msg.textContent = "This table is full. Delete rows you do not need."; return; }
      let row; for (let i = 0; i < k; i++) { const n = nextRun(cfg.id); row = cfg.run(v, { rng: rng(cfg.id + ":" + n), truth: truth(), n, rows: store.rows }); store.add(Object.assign({ inc: true, why: "" }, row)); }
      msg.textContent = k > 1 ? k + " rows added." : ""; G.render(); show(store.rows[store.rows.length - 1], false); changed();
    }
    m.querySelector(".go").onclick = () => go(1); if (cfg.batch) m.querySelector(".go3").onclick = () => go(cfg.batch);
    confirmClear(m.querySelector(".clr"), "every row in this table", () => { store.clear(); G.render(); blank(); changed(); });
    if (store.rows.length) show(store.rows[store.rows.length - 1], true); else if (cfg.idle) cfg.idle(vis); else blank();
    return { store, values, vis, render: G.render };
  }

  /* ---------- student-designed investigation ----------
     cfg: {factors (see Core.buildLevels; add def: text, hint), controls:[{id,label,apply(v)->v}], noControl, extra(d,b), max, run(v,{rng,truth,rep}) -> row, cols, scene}
     HTML needed: <div id="designMount"></div> and a question box with id b_q. */
  function design(cfg) {
    const m = $("designMount"), store = rowStore("rows_B"), fid = (f) => "d_" + f.id;
    m.innerHTML = `<div class="panel"><h3>Set up your investigation</h3><p class="note">Give one value to hold a factor constant. Give a comma list (for example <b>10, 20, 30</b>) to the one factor you want to change.</p><div class="grid2">` +
      cfg.factors.map((f) => `<div><label for="${fid(f)}">${f.label}${f.type === "num" ? ` (${f.min} to ${f.max}${f.unit ? " " + f.unit : ""})` : ""}</label>${f.type === "num" ? `<input type="text" id="${fid(f)}" autocomplete="off">` : `<div class="opts" role="group" aria-label="${esc(f.label)}">${Object.entries(f.opts).map(([k, l]) => `<label><input type="checkbox" data-f="${f.id}" value="${esc(k)}"> ${esc(l)}</label>`).join("")}</div>`}${f.hint ? `<p class="note">${f.hint}</p>` : ""}</div>`).join("") +
      `<div><label for="d_reps">Replicates per condition</label><input type="number" id="d_reps" min="1" max="10"></div></div>` + (cfg.controls || []).map((c) => `<label style="font-weight:400"><input type="checkbox" id="d_c_${c.id}"> Add a control: ${c.label}</label>`).join("") +
      `</div><div class="panel"><h3>Design checklist</h3><div class="ck" aria-live="polite"></div><div class="row noprint"><button type="button" id="bRun">Run my investigation</button><button type="button" class="alt" id="bClear">Clear Part B data</button><span class="stat msg" role="status"></span></div></div><div class="vis"></div><div class="gridm"></div>`;
    const ck = m.querySelector(".ck"), vis = m.querySelector(".vis"), msg = m.querySelector(".msg");
    cfg.factors.forEach((f) => { if (f.type === "num") remember($(fid(f)), fid(f), f.def, upd); else { const sv = Bench.store.get("ui:" + fid(f), [].concat(f.def)); m.querySelectorAll(`[data-f="${f.id}"]`).forEach((b) => { b.checked = sv.includes(b.value); b.addEventListener("change", () => { Bench.store.set("ui:" + fid(f), [...m.querySelectorAll(`[data-f="${f.id}"]:checked`)].map((x) => x.value)); upd(); }); }); } });
    remember($("d_reps"), "d_reps", 3, upd); (cfg.controls || []).forEach((c) => remember($("d_c_" + c.id), "d_c_" + c.id, false, upd)); $("b_q").addEventListener("input", upd);
    function read() {
      const bad = [], d = { q: $("b_q").value, vals: {}, reps: Math.max(0, Math.floor(+$("d_reps").value || 0)), controls: {} };
      cfg.factors.forEach((f) => { if (f.type === "num") { const p = Core.parseNums($(fid(f)).value); if (p.bad.length) bad.push(f.label + " (“" + p.bad.join(" ") + "”)"); d.vals[f.id] = p.vals; } else d.vals[f.id] = [...m.querySelectorAll(`[data-f="${f.id}"]:checked`)].map((x) => x.value); });
      (cfg.controls || []).forEach((c) => (d.controls[c.id] = $("d_c_" + c.id).checked)); return { d, bad };
    }
    function check() { const { d, bad } = read(), c = Core.checkDesign(cfg, d); bad.forEach((b) => c.items.unshift({ level: "bad", text: "Could not read a value in " + b })); c.ok = c.ok && !bad.length; return { d, c }; }
    function upd() { const { c } = check(); checklist(ck, c.items); $("bRun").disabled = !c.ok; }
    const G = grid(m.querySelector(".gridm"), store, [{ h: "Condition", f: (r) => esc(r.group) }].concat(cfg.cols), "Part B: my investigation");
    const show = (row, still) => { if (cfg.scene) cfg.scene(vis, row, { still }, store.rows); };
    $("bRun").onclick = () => {
      if (!needName()) return; const { d, c } = check(); if (!c.ok) return; const run = nextRun("B"), f = c.b.varying.length === 1 ? c.b.varying[0] : null; let row;
      const conds = c.b.levels.map((l) => Object.assign({ kind: "level" }, l)).concat(c.ctl.map((k) => ({ kind: "control", label: "Control: " + k.label, x: null, v: k.apply(Object.assign({}, c.b.levels[0].v)) })));
      store.clear(); Bench.store.set("b_iv", { label: f ? f.label : "Condition", unit: f ? f.unit || "" : "", num: !!f && f.type === "num" });
      conds.forEach((q, i) => { for (let k = 0; k < d.reps; k++) { row = cfg.run(q.v, { rng: rng(`B:${run}:${i}:${k}`), truth: truth(), rep: k }); store.rows.push(Object.assign({ inc: true, why: "", group: q.label, x: q.x, kind: q.kind }, row)); } });
      store.save(); G.render(); show(store.rows[(c.b.L - 1) * d.reps], false); msg.textContent = store.rows.length + " runs done. A new run replaces these data."; changed();
    };
    confirmClear($("bClear"), "all Part B data", () => { store.clear(); G.render(); vis.innerHTML = ""; changed(); });
    upd(); if (store.rows.length) show(store.rows[0], true);
    return { store, iv: () => Bench.store.get("b_iv", { label: "Condition", unit: "", num: false }) };
  }
  // Analyzer data set made from Part B rows. value(row) -> number or null
  function designSet(D, o) {
    return { id: o.id || "B", label: o.label, lock: o.lock, build: () => { const iv = D.iv(), gs = groupBy(D.store.used(), (r) => r.group, o.value, (r) => r.x), num = iv.num && gs.filter((g) => g.x != null).length >= 2; return { groups: gs, numeric: num, lineOff: true, xlabel: iv.label + (iv.unit ? " (" + iv.unit + ")" : ""), ylabel: o.ylabel, title: o.title || "Part B: my investigation", dp: o.dp, unit: o.unit, unjustified: D.store.unjustified(), extra: o.extra, note: num && gs.some((g) => g.x == null) ? "Control groups are in the table and the t-test but not on the number-line graph." : "" }; } };
  }
  function groupBy(rows, key, value, x) { const m = new Map(); rows.forEach((r) => { const k = key(r), v = value(r); if (v == null || !Number.isFinite(v)) return; if (!m.has(k)) m.set(k, { label: String(k), x: x ? x(r) : null, vals: [] }); m.get(k).vals.push(v); }); const a = [...m.values()]; return x && a.every((g) => typeof g.x === "number") ? a.sort((p, q) => p.x - q.x) : a; }

  /* ---------- charts ---------- */
  function ticks(a, b, n) { const raw = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, s = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p, t = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) t.push(+v.toFixed(10)); return t; }
  function barChart(cv, groups, o) {
    const W = 720, H = 400, m = { l: 66, r: 20, t: 30, b: 74 }; cv.width = W * 2; cv.height = H * 2; const g = cv.getContext("2d"); g.scale(2, 2);
    const cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue("--ink").trim() || "#222", line = cs.getPropertyValue("--line").trim() || "#ccc";
    g.font = "13px system-ui,Arial"; g.fillStyle = ink; const ok = groups.filter((q) => q.vals.length); g.textAlign = "center";
    if (!ok.length) { g.fillText("Your graph will appear here.", W / 2, H / 2); return; }
    const err = o.err || "ci", sm = ok.map((q) => Core.summarize(q.vals, st)), eb = sm.map((s) => Core.errBar(s, err) || 0);
    let lo = Math.min(0, ...ok.flatMap((q, i) => q.vals.concat(sm[i].mean - eb[i]))), hi = Math.max(0, ...ok.flatMap((q, i) => q.vals.concat(sm[i].mean + eb[i]))); if (hi === lo) hi = lo + 1; const pad = (hi - lo) * 0.06; if (hi > 0) hi += pad; if (lo < 0) lo -= pad;
    const Y = (v) => H - m.b - (v - lo) / (hi - lo) * (H - m.t - m.b), slot = (W - m.l - m.r) / ok.length;
    g.strokeStyle = line; g.lineWidth = 1; ticks(lo, hi, 6).forEach((v) => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(W - m.r, Y(v)); g.stroke(); g.textAlign = "right"; g.fillText(String(v), m.l - 6, Y(v) + 4); });
    g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, H - m.b); g.moveTo(m.l, Y(0)); g.lineTo(W - m.r, Y(0)); g.stroke();
    ok.forEach((q, i) => { const cx = m.l + slot * (i + 0.5), bw = Math.min(70, slot * 0.55), c = PAL[i % PAL.length], mu = sm[i].mean, e = eb[i];
      g.fillStyle = c + "99"; g.strokeStyle = c; g.lineWidth = 2; g.fillRect(cx - bw / 2, Math.min(Y(0), Y(mu)), bw, Math.abs(Y(mu) - Y(0))); g.strokeRect(cx - bw / 2, Math.min(Y(0), Y(mu)), bw, Math.abs(Y(mu) - Y(0)));
      if (e > 0) { g.strokeStyle = ink; g.beginPath(); g.moveTo(cx, Y(mu - e)); g.lineTo(cx, Y(mu + e)); g.moveTo(cx - 6, Y(mu - e)); g.lineTo(cx + 6, Y(mu - e)); g.moveTo(cx - 6, Y(mu + e)); g.lineTo(cx + 6, Y(mu + e)); g.stroke(); }
      g.fillStyle = ink; q.vals.forEach((v, j) => { g.beginPath(); g.arc(cx + ((j % 5) - 2) * 6, Y(v), 3, 0, 7); g.fill(); });
      g.textAlign = "center"; g.font = "12px system-ui,Arial"; const wmax = slot - 6, lines = []; let cur = ""; q.label.split(" ").forEach((w) => { const t = (cur + " " + w).trim(); if (cur && g.measureText(t).width > wmax) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); lines.slice(0, 3).forEach((ln, k) => g.fillText(ln, cx, H - m.b + 16 + k * 14, wmax)); });
    g.font = "13px system-ui,Arial"; g.fillStyle = ink; g.textAlign = "center"; g.save(); g.translate(16, (m.t + H - m.b) / 2); g.rotate(-Math.PI / 2); g.fillText(o.ylabel || "", 0, 0); g.restore();
    g.font = "bold 14px system-ui,Arial"; g.fillText(o.title || "", W / 2, 16); g.font = "12px system-ui,Arial"; g.fillText("Bars: mean. Whiskers: " + ERR[err] + ". Dots: individual measurements.", W / 2, H - 6);
  }

  /* ---------- analyzer: summary table, graph with error bars, regression, Welch t-test ----------
     cfg: {datasets:[{id,label,lock,build() -> {groups:[{label,x,vals}], numeric, xlabel, ylabel, title, dp, unit, note, unjustified, join, fit:false, extra(fit)}}]}
     HTML needed: <div id="analyzer"></div> */
  function analyzer(cfg) {
    const m = $("analyzer");
    m.innerHTML = '<div class="grid2"><div><label for="anDs">Data set to analyze</label><select id="anDs"></select></div><div><label for="anErr">Error bars show</label><select id="anErr"><option value="ci">95% confidence interval</option><option value="sem">Standard error of the mean (SEM)</option><option value="sd">Standard deviation (SD)</option></select></div></div><div class="note" id="anNote"></div><div id="anTable"></div><canvas id="anCv" role="img" aria-label="Graph of the selected data set, with error bars"></canvas><div id="anFit"></div><div class="panel" id="anTest"></div>';
    cfg.datasets.forEach((d) => $("anDs").add(new Option(d.label, d.id))); remember($("anDs"), "anDs", cfg.datasets[0].id, refresh); remember($("anErr"), "anErr", "ci", refresh);
    function refresh() {
      const ds = cfg.datasets.find((d) => d.id === $("anDs").value) || cfg.datasets[0], locked = !unlocked(ds.lock), D = locked ? { groups: [], note: "Finish the calculation checkpoint for this data set first. Then the table and graph will fill in." } : ds.build(), err = $("anErr").value, dp = D.dp == null ? 2 : D.dp, gs = D.groups.filter((q) => q.vals.length);
      $("anNote").innerHTML = (D.note || "") + (D.unjustified ? `<div class="callout"><b>${D.unjustified} excluded row(s) have no written reason.</b> A scientist must justify every exclusion.</div>` : "");
      $("anTable").innerHTML = '<div class="scroll"><table><thead><tr><th>Condition</th><th>n</th><th>Individual values' + (D.unit ? " (" + esc(D.unit) + ")" : "") + "</th><th>Mean</th><th>SD</th><th>SEM</th><th>95% CI half-width</th></tr></thead><tbody>" + (gs.map((q) => { const s = Core.summarize(q.vals, st); return `<tr><td class="l">${esc(q.label)}</td><td>${s.n}</td><td class="l">${q.vals.map((v) => fx(v, dp)).join(", ")}</td><td>${fx(s.mean, dp)}</td><td>${s.n > 1 ? fx(s.sd, dp) : "n/a"}</td><td>${s.n > 1 ? fx(s.sem, dp) : "n/a"}</td><td>${Number.isFinite(s.ci) ? "±" + fx(s.ci, dp) : "n/a"}</td></tr>`; }).join("") || '<tr><td class="l" colspan="7">No data yet.</td></tr>') + "</tbody></table></div>";
      $("anFit").innerHTML = ""; const num = gs.filter((q) => typeof q.x === "number");
      if (D.numeric && num.length >= 2) {
        const draw = () => {
          const lo = D.fit === false ? -Infinity : parseFloat($("fitMin").value), hi = D.fit === false ? Infinity : parseFloat($("fitMax").value), pts = []; num.forEach((q) => { if (q.x >= lo - 1e-9 && q.x <= hi + 1e-9) q.vals.forEach((v) => pts.push([q.x, v])); });
          const fit = D.fit !== false && pts.length >= 3 && new Set(pts.map((p) => p[0])).size >= 2 ? Core.linfit(pts, st) : null, series = [{ pts: num.map((q) => { const s = Core.summarize(q.vals, st); return [q.x, s.mean, Core.errBar(s, err) || 0]; }), color: PAL[0], line: D.join, label: "Mean ± " + ERR[err] }];
          const showLine = $("fitLine") && $("fitLine").value === "line";
          if (fit && showLine) { const xs = pts.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs); series.push({ pts: [[a, fit.m * a + fit.b], [b, fit.m * b + fit.b]], line: true, noDots: true, dash: true, color: "#be123c", err: false, label: "Best-fit line" }); }
          Bench.chart($("anCv"), series, { xlabel: D.xlabel, ylabel: D.ylabel, title: D.title });
          if ($("fitOut")) $("fitOut").innerHTML = !showLine ? "No line drawn. Describe the shape you see: straight, curved, a hump, or leveling off." : fit ? `y = ${sig(fit.m)}x ${fit.b < 0 ? "− " : "+ "}${sig(Math.abs(fit.b))}<br>R² = ${fit.r2.toFixed(3)}, n = ${fit.n} points${fit.sm ? `<br>slope = ${sig(fit.m)} ± ${sig(fit.slopeCI)} (95% CI), ${st.fmtP(fit.pSlope)}` : ""}` : "Need at least three points at two or more x values.";
          if ($("anExtra")) $("anExtra").innerHTML = D.extra ? D.extra(fit, gs) : "";
        };
        if (D.fit !== false) {
          const xs = num.map((q) => q.x), a = Math.min(...xs), b = Math.max(...xs);
          $("anFit").innerHTML = '<div class="panel"><h3>Linear regression</h3><p class="note">The line is fitted to every measurement, not just the means. If your graph curves or levels off, choose no line, or narrow the range to the straight part.</p><label for="fitLine">Trend line</label><select id="fitLine"><option value="none">No line</option><option value="line">Straight best-fit line</option></select><div class="grid2"><div><label for="fitMin">Fit from x =</label><input type="number" step="any" id="fitMin"></div><div><label for="fitMax">to x =</label><input type="number" step="any" id="fitMax"></div></div><div id="fitOut" class="stat"></div><div id="anExtra"></div></div>';
          $("fitMin").value = a; $("fitMax").value = b; $("fitLine").value = Bench.store.get("fl_" + ds.id, D.lineOff ? "none" : "line"); $("fitLine").onchange = () => { Bench.store.set("fl_" + ds.id, $("fitLine").value); draw(); }; ["fitMin", "fitMax"].forEach((id) => ($(id).oninput = draw));
        } else $("anFit").innerHTML = '<div id="anExtra"></div>';
        draw();
      } else { barChart($("anCv"), gs, { err, ylabel: D.ylabel, title: D.title }); $("anFit").innerHTML = '<div id="anExtra"></div>'; if (D.extra) $("anExtra").innerHTML = D.extra(null, gs); }
      $("anTest").hidden = D.test === false || locked; if (D.test === false || locked) return;
      $("anTest").innerHTML = '<h3>Are two conditions really different?</h3><p class="note">Welch two-sample t-test. Null hypothesis: the two group means are equal. This is how scientists decide whether a difference is more than luck.</p><div class="grid2"><div><label for="anA">Group A</label><select id="anA"></select></div><div><label for="anB">Group B</label><select id="anB"></select></div></div><div id="anTout" class="stat"></div>';
      gs.forEach((q, i) => { $("anA").add(new Option(q.label, i)); $("anB").add(new Option(q.label, i)); }); $("anB").value = Math.max(0, gs.length - 1);
      const test = () => { const a = gs[+$("anA").value], b = gs[+$("anB").value]; if (!a || !b || a === b) { $("anTout").textContent = "Pick two different conditions."; return; } const w = st.welch(a.vals, b.vals), x = Core.summarize(a.vals, st), y = Core.summarize(b.vals, st); $("anTout").innerHTML = !w ? "Each group needs at least two measurements and some spread." : `A: ${fx(x.mean, dp)} ± ${fx(x.sd, dp)} (n = ${x.n})<br>B: ${fx(y.mean, dp)} ± ${fx(y.sd, dp)} (n = ${y.n})<br>difference (A − B) = ${fx(x.mean - y.mean, dp)}<br>t = ${fx(w.t, 2)}, df = ${w.df.toFixed(1)}, ${st.fmtP(w.p)}<br><span class="note">If p is below 0.05, a difference this large would be unusual if the two conditions were really the same.</span>`; };
      $("anA").onchange = $("anB").onchange = test; test();
    }
    refresh(); const api = { refresh }; analyzers.push(api); return api;
  }

  return { $, esc, fx, sig, PAL, start, truth, rng, needName, changed, onChange: (f) => onAll.push(f), rowStore, nextRun, remember, confirmClear, checklist, checkpoint, unlocked, grid, station, design, designSet, groupBy, barChart, analyzer, addSet: (s) => sets.push(s), checks, get teacher() { return TEACHER; }, get name() { return S ? S.name : ""; } };
})();
