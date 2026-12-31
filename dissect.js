/* dissect.js: the staged dissection used by every lab on the Virtual Dissection Lab Bench.
   Original code by Mr C's Science. Needs lab.js (Bench), kit.js (Kit) and scenes.js (Scene).
   The lab's sceneNN.js draws the specimen. This file runs the stages, tools, questions, labels, score and review.

   Dissect.create({
     id, mount,                          element id to fill
     views: { key: {W, H, crop: [x, w], draw(f, t) -> svg string, aria} },
                                         f: flags (0 to 1 while they animate); t: Kit.truth(). Wrap each structure in <g data-p="partId">.
                                         crop: the part of the width that holds the art. Labels go in the side margins. Phones show only the crop.
     parts: { key: {name (text or t => text), at: {viewKey or stageId: [x, y, "L" or "R"] (or t => [...])}, sys, fact (text or t => text), hint, ask (optional prompt), has(t) (optional)} },
     tools: ["probe", "forceps", "scissors", "pins"],
     stages: [{ id, title, short (tab), view, intro, recap, reviewFlags: {flag: 0} (optional: how to draw the stage when all labels are shown), places: {key: {d: path, or at: [x, y, r]; hide(f)}}, extra: [parts labeled only in review],
       steps: [ {act: flag, tool, place, ask, ok, help, wrong: {placeKey or "tool:key": text}},   a cut, pin or lift; sets the flag
                {ids: [parts]},                                                             identify each one, in a personal order
                {pick: key, ask, opts, a: index or t => index, ok, no} ] }]                 one multiple-choice question
   })
   Returns {done(stageId), store, pose(...)}. Finished stages unlock measurements through done(). */
const Dissect = (() => {
  const S = Scene, { el, n } = S, K = Kit, esc = K.esc, all = [];
  const val = (x, t) => (typeof x === "function" ? x(t) : x);
  const TOOL = {
    probe: { label: "Probe", icon: '<path d="M4 28 L22 10" stroke="#5e676b" stroke-width="5" stroke-linecap="round"/><path d="M22 10 L29 3" stroke="#9aa5a9" stroke-width="2.4" stroke-linecap="round"/>' },
    forceps: { label: "Forceps", icon: '<path d="M5 27 Q12 13 28 4 M5 27 Q19 21 28 5" fill="none" stroke="#7b868a" stroke-width="2.8" stroke-linecap="round"/>' },
    scissors: { label: "Scissors", icon: '<path d="M10 21 L27 4 M20 23 L9 4" stroke="#7b868a" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="25" r="4.4" fill="none" stroke="#b45309" stroke-width="2.6"/><circle cx="22" cy="27" r="4" fill="none" stroke="#b45309" stroke-width="2.6"/>' },
    pins: { label: "Pins", icon: '<path d="M9 12 L9 29 M22 10 L22 27" stroke="#7b868a" stroke-width="2"/><circle cx="9" cy="8" r="5" fill="#be123c"/><circle cx="22" cy="6" r="5" fill="#1d4ed8"/>' }
  };

  function create(cfg) {
    const m = K.$(cfg.mount), key = "dx_" + cfg.id, T = () => K.truth(), toolset = cfg.tools || ["probe", "forceps", "scissors", "pins"];
    const fresh = () => ({ stage: 0, at: 0, tries: 0, tool: "probe", flags: {}, plans: {}, after: {}, log: [], card: null, msg: null });
    let s = Object.assign(fresh(), Bench.store.get(key, {})), look = null, labels = false, zoom = false, raf = 0, posed = false;
    const save = () => { if (!posed) Bench.store.set(key, s); };
    const part = (id) => cfg.parts[id], pname = (id) => val(part(id).name, T()), has = (id) => !part(id).has || part(id).has(T());
    const finished = () => s.stage >= cfg.stages.length;
    const done = (id) => K.teacher || cfg.stages.findIndex((q) => q.id === id) < s.stage;

    // A personal plan for the stage: the order of the structures and how each one is asked. Fixed by the student's name.
    function plan(st) {
      if (s.plans[st.id]) return s.plans[st.id];
      const r = K.rng("plan:" + st.id), out = [];
      st.steps.forEach((q, i) => { if (q.ids) Core.shuffle(r, q.ids.filter(has)).forEach((p, j) => out.push({ k: "id", p, mode: j % 2 ? "name" : "find", o: Core.shuffle(r, others(st, q.ids, p)).slice(0, 3), r: Math.floor(r() * 4) })); else out.push({ k: q.act ? "act" : "pick", i }); });
      s.plans[st.id] = out; save(); return out;
    }
    const others = (st, ids, p) => { const a = ids.filter((x) => x !== p && has(x)); if (a.length >= 3) return a; return a.concat(Object.keys(cfg.parts).filter((x) => x !== p && !a.includes(x) && has(x) && part(x).at[st.view])).slice(0, 6); };
    function current() { if (finished()) return null; const st = cfg.stages[s.stage], pl = plan(st); while (s.at < pl.length && pl[s.at].k === "id" && !has(pl[s.at].p)) s.at++; const q = pl[s.at]; return q ? Object.assign({ st, step: q.i != null ? st.steps[q.i] : null }, q) : { st, k: "end" }; }
    const pos = (id, st) => val(part(id).at[st.id] || part(id).at[st.view], T());   // a stage may give its own anchor, and an anchor may depend on the specimen
    const known = (id) => s.log.some((l) => l.k === "id" && l.ref === id);

    /* ---------- drawing ---------- */
    function labelLayer(v, st, ids, narrow) {
      const items = ids.filter((id) => part(id) && has(id) && pos(id, st)).map((id) => { const a = pos(id, st); return { id, x: a[0], y: a[1], side: a[2] || (a[0] < v.crop[0] + v.crop[1] / 2 ? "L" : "R"), name: pname(id) }; });
      if (narrow) return { svg: items.map((q, i) => el("circle", { cx: q.x, cy: q.y, r: 13, fill: "#fff", stroke: "#1d2a2e", "stroke-width": 1.6, "pointer-events": "none" }) + S.text(q.x, q.y + 5.5, i + 1, { "font-size": 16, "font-weight": 700, fill: "#1d2a2e", "pointer-events": "none" })).join(""), list: items };
      let out = ""; ["L", "R"].forEach((sd) => {
        const a = items.filter((q) => q.side === sd).sort((p, q) => p.y - q.y); if (!a.length) return;
        a.forEach((q) => { const w = q.name.split(" "); q.lines = [q.name]; if (q.name.length > 17 && w.length > 1) { let best = 1, d = 99; for (let i = 1; i < w.length; i++) { const e = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (e < d) { d = e; best = i; } } q.lines = [w.slice(0, best).join(" "), w.slice(best).join(" ")]; } q.h = q.lines.length > 1 ? 37 : 25; });
        let y = 14; a.forEach((q) => { q.ly = Math.max(y + q.h / 2, q.y); y = q.ly + q.h / 2; }); let lim = v.H - 8; for (let i = a.length - 1; i >= 0; i--) { a[i].ly = Math.min(a[i].ly, lim - a[i].h / 2); lim = a[i].ly - a[i].h / 2; }
        const ex = sd === "L" ? v.crop[0] - 4 : v.crop[0] + v.crop[1] + 4, tx = sd === "L" ? ex - 6 : ex + 6;
        a.forEach((q) => { const d = `M${ex},${n(q.ly)} L${n(q.x)},${n(q.y)}`; out += el("path", { d, stroke: "#fff", "stroke-width": 3.6, opacity: 0.75, fill: "none" }) + el("path", { d, stroke: "#1d2a2e", "stroke-width": 1.3, fill: "none" }) + el("circle", { cx: q.x, cy: q.y, r: 3.4, fill: "#1d2a2e", stroke: "#fff", "stroke-width": 1.2 }); q.lines.forEach((t, i) => (out += S.text(tx, q.ly + 4.5 + (i - (q.lines.length - 1) / 2) * 15, t, { "text-anchor": sd === "L" ? "end" : "start", "font-size": 14, "font-weight": 700, fill: "#1d2a2e" }))); });
      }); return { svg: el("g", { "pointer-events": "none" }, out), list: [] };
    }
    const flagPin = (x, y) => el("g", { "pointer-events": "none" }, el("circle", { cx: x, cy: y, r: 15, fill: "none", stroke: "#fff", "stroke-width": 5, opacity: 0.8 }) + el("circle", { cx: x, cy: y, r: 15, fill: "none", stroke: "#1d4ed8", "stroke-width": 2.6, class: "dx-pulse" }) + el("line", { x1: x, y1: y, x2: x + 17, y2: y - 32, stroke: "#1d2a2e", "stroke-width": 2 }) + el("path", { d: `M${x + 17},${y - 32} l26,3 l-19,14 Z`, fill: "#1d4ed8", stroke: "#fff", "stroke-width": 1 }) + el("circle", { cx: x, cy: y, r: 2.6, fill: "#1d2a2e" }));
    function picture(viewStage, flags, q) {
      if (labels && viewStage.reviewFlags) flags = Object.assign({}, flags, viewStage.reviewFlags);
      const covered = (id) => { const i = viewStage.steps.findIndex((x) => x.ids && x.ids.includes(id)); return viewStage.steps.some((x, j) => j > i && x.act && flags[x.act] > 0); };   // a later cut may take the structure away
      const vk = viewStage.view, v = cfg.views[vk], box = m.querySelector(".dx-art"), narrow = box.clientWidth > 0 && box.clientWidth < 560;
      let inner = v.draw(flags, T());
      if (q && q.k === "act") for (const [id, p] of Object.entries(viewStage.places || {})) { if (p.hide && p.hide(flags)) continue;
        inner += el("g", { "data-place": id, class: "dx-place" }, p.d ? el("path", { d: p.d, fill: "none", stroke: "#000", "stroke-opacity": 0.001, "stroke-width": 26, "stroke-linecap": "round" }) + el("path", { d: p.d, fill: "none", stroke: "#fff", "stroke-width": 5, opacity: 0.85, "stroke-linecap": "round" }) + el("path", { d: p.d, fill: "none", stroke: "#1d4ed8", "stroke-width": 2.6, "stroke-dasharray": "9 6", "stroke-linecap": "round" }) :
          el("circle", { cx: p.at[0], cy: p.at[1], r: p.at[2] || 18, fill: "#fff", "fill-opacity": 0.25, stroke: "#fff", "stroke-width": 5 }) + el("circle", { cx: p.at[0], cy: p.at[1], r: p.at[2] || 18, fill: "none", stroke: "#1d4ed8", "stroke-width": 2.6, "stroke-dasharray": "7 5" })); }
      const seen = labels ? Object.keys(cfg.parts).filter((id) => viewStage.steps.some((x) => x.ids && x.ids.includes(id)) || (viewStage.extra || []).includes(id)) : look != null ? [] : s.log.filter((l) => l.k === "id").map((l) => l.ref).filter((id) => viewStage.steps.some((x) => x.ids && x.ids.includes(id)) && !covered(id));
      const L = labelLayer(v, viewStage, [...new Set(seen)], narrow); inner += L.svg;
      if (q && q.k === "id" && !s.card && (q.mode === "name" || s.tries >= 2)) { const a = pos(q.p, viewStage); inner += flagPin(a[0], a[1]); }
      const X = narrow ? v.crop[0] : 0, W = narrow ? v.crop[1] : v.W;
      box.innerHTML = `<div class="dx-zoom${zoom ? " on" : ""}"><svg viewBox="${X} 0 ${W} ${v.H}" width="100%" role="img" aria-label="${esc(v.aria || "Drawing of the specimen")}" style="display:block;border-radius:10px"><rect x="${X}" width="${W}" height="${v.H}" fill="#eef1ef"/>${inner}</svg></div>` + (L.list.length ? `<ol class="dx-key">${L.list.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ol>` : "");
      // keyboard access to the places or structures that can be clicked now
      if (q && !s.card && (q.k === "act" || (q.k === "id" && q.mode === "find"))) { const got = new Set(); box.querySelectorAll(q.k === "act" ? "[data-place]" : "[data-p]").forEach((e) => { const id = e.dataset.place || e.dataset.p; if (got.has(id)) return; got.add(id); e.setAttribute("tabindex", "0"); e.setAttribute("role", "button"); e.setAttribute("aria-label", (q.k === "act" ? "Place " : "Structure ") + got.size); }); }
    }
    function animate(flag, then) {
      const st = cfg.stages[s.stage]; if (S.reduced() || posed) { s.flags[flag] = 1; return then(); }
      const t0 = performance.now(), run = (now) => { const k = Math.min(1, Math.max(0, now - t0) / 900); picture(st, Object.assign({}, s.flags, { [flag]: S.ease(k) }), null); if (k < 1) raf = requestAnimationFrame(run); else { raf = 0; s.flags[flag] = 1; then(); } }; raf = requestAnimationFrame(run);
    }

    /* ---------- answers ---------- */
    const say = (kind, html) => { s.msg = { kind, html }; };
    function record(k, ref, mode) { s.log.push({ s: cfg.stages[s.stage].id, k, ref, mode: mode || "", tries: s.tries + 1 }); s.tries = 0; }
    function next() { s.card = null; s.msg = null; s.at++; const st = cfg.stages[s.stage]; if (s.at >= plan(st).length) { s.after[st.id] = Object.assign({}, s.flags); } save(); render(); }
    function right(q, html) { s.card = html; s.msg = null; save(); render(); const b = m.querySelector(".dx-next"); if (b) b.focus({ preventScroll: true }); }
    function clickPlace(id) {
      const q = current(); if (raf || !q || q.k !== "act" || s.card || !K.needName()) return; const a = q.step;
      if (id === a.place && s.tool === a.tool) { record("act", a.act); s.msg = null; animate(a.act, () => right(q, `<b>Good work.</b> ${a.ok}`)); return; }
      s.tries++; const w = a.wrong || {}, why = id !== a.place ? w[id] : w["tool:" + s.tool];
      say("bad", (id !== a.place ? why || "That is not the place for this step. Read the step again." : why || `Right place, but the ${TOOL[s.tool].label.toLowerCase()} cannot do this job. Choose another tool.`) + (s.tries >= 3 ? ` <b>Help:</b> ${a.help}` : "")); save(); render();
    }
    function clickPart(id) {
      const q = current(); if (raf || !q || q.k !== "id" || q.mode !== "find" || s.card || !K.needName()) return;
      if (id === q.p) return gotPart(q);
      if (!part(id) || !has(id)) { say("info", "That is not one of the structures for this stage. It does not count as a try."); return render(); }
      s.tries++; say("bad", (known(id) ? `That is the ${esc(pname(id).toLowerCase())}.` : "That is a different structure.") + ` <b>Hint:</b> ${val(part(q.p).hint, T())}` + (s.tries >= 2 ? " The flag now marks the right one. Click it." : "")); save(); render();
    }
    function gotPart(q) { const p = part(q.p), first = s.tries === 0; record("id", q.p, q.mode); right(q, `<b>${first ? "Correct on the first try" : "Correct"}: ${esc(pname(q.p))}.</b> <span class="pill">${val(p.sys, T())}</span><br>${val(p.fact, T())}`); }
    function choose(i) {
      const q = current(); if (raf || !q || s.card || !K.needName()) return;
      if (q.k === "id") { const o = options(q); if (o[i] === q.p) return gotPart(q); s.tries++; say("bad", `That is not the ${esc(pname(o[i]).toLowerCase())}. <b>Hint:</b> ${val(part(q.p).hint, T())}`); }
      else { const a = q.step; if (i === val(a.a, T())) { record("pick", a.pick); return right(q, `<b>Correct.</b> ${val(a.ok, T())}`); } s.tries++; say("bad", val(a.no, T())); }
      save(); render();
    }
    const options = (q) => { const o = q.o.slice(); o.splice(q.r % (o.length + 1), 0, q.p); return o; };

    /* ---------- the page ---------- */
    const count = (id, kinds) => { const a = s.log.filter((l) => (!id || l.s === id) && kinds.includes(l.k)); return { n: a.length, first: a.filter((l) => l.tries === 1).length }; };
    function summary() { const i = count(null, ["id"]), c = count(null, ["act", "pick"]); return `Structures right on the first try: ${i.first} of ${i.n}. Steps and questions right on the first try: ${c.first} of ${c.n}. Stages finished: ${Math.min(s.stage + (atEnd() ? 1 : 0), cfg.stages.length)} of ${cfg.stages.length}.`; }
    const atEnd = () => { const q = current(); return !!q && q.k === "end"; };
    function recordTable() {
      const rows = cfg.stages.map((st) => { const i = count(st.id, ["id"]), c = count(st.id, ["act", "pick"]); if (!i.n && !c.n) return ""; const miss = s.log.filter((l) => l.s === st.id && l.k === "id" && l.tries > 1).map((l) => pname(l.ref)); return `<tr><td class="l">${esc(st.title)}</td><td>${i.first} of ${i.n}</td><td>${c.n ? c.first + " of " + c.n : "none"}</td><td class="l">${miss.length ? esc(miss.join(", ")) : "none"}</td></tr>`; }).join("");
      return rows ? `<div class="scroll"><table><thead><tr><th>Stage</th><th>Structures, first try</th><th>Steps, first try</th><th>Structures to review</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="note">Your record fills in as you work.</p>';
    }
    m.innerHTML = `<div class="dx"><div class="dx-tabs noprint" role="group" aria-label="Stages"></div><div class="dx-body"><div class="dx-art"></div><div class="dx-side"><div class="dx-ask"></div><div class="dx-msg" role="status" aria-live="polite"></div></div></div><div class="row noprint"><button type="button" class="alt dx-zoomb"></button><button type="button" class="alt dx-lab" hidden></button><button type="button" class="alt dx-reset">Start the dissection over</button></div><h3>Dissection record</h3><div class="dx-rec"></div><label for="${key}_log">First-try score (fills in by itself and goes to your teacher)</label><input type="text" id="${key}_log" data-key="dx_log" readonly></div>`;
    function render() {
      const q = current(), end = q && q.k === "end", review = look != null, st = review ? cfg.stages[look] : finished() ? cfg.stages[cfg.stages.length - 1] : cfg.stages[s.stage];
      const complete = (i) => i < s.stage || (i === s.stage && end);
      m.querySelector(".dx-tabs").innerHTML = cfg.stages.map((x, i) => { const open = K.teacher || i <= s.stage, on = review ? i === look : i === Math.min(s.stage, cfg.stages.length - 1); return `<button type="button" class="${on ? "on" : ""}" data-st="${i}"${open ? "" : " disabled"}${on ? ' aria-current="step"' : ""}>${complete(i) ? "✓ " : ""}${i + 1}. ${esc(x.short || x.title)}</button>`; }).join("");
      m.querySelectorAll("[data-st]").forEach((b) => (b.onclick = () => { const i = +b.dataset.st; look = i === s.stage && !finished() ? null : i; labels = false; render(); }));
      const canLabel = K.teacher || (review ? complete(look) : finished() || end), lb = m.querySelector(".dx-lab"); if (!canLabel) labels = false; lb.hidden = !canLabel; lb.textContent = labels ? "Hide labels" : "Review: show all labels"; lb.onclick = () => { labels = !labels; render(); };
      const zb = m.querySelector(".dx-zoomb"); zb.textContent = zoom ? "Zoom out" : "Zoom in"; zb.onclick = () => { zoom = !zoom; render(); };
      const ask = m.querySelector(".dx-ask"), msg = m.querySelector(".dx-msg"); let h = `<h3>${esc(st.title)}</h3>`;
      if (review || finished()) { h += `<p>${st.recap || "This stage is complete."}</p><p class="note">${canLabel ? "Use the review button to show or hide every label." : ""}</p>${finished() && !review ? "<p><b>The dissection is complete.</b> Go on to the measuring stations.</p>" : !finished() ? '<div class="row"><button type="button" class="dx-back">Go back to where I was</button></div>' : ""}`; }
      else {
        const pl = plan(st); h += s.at === 0 && !s.card ? `<p>${st.intro}</p>` : ""; h += end ? "" : `<p class="note">Step ${s.at + 1} of ${pl.length} in this stage</p>`;
        if (end) h += `<p><b>Stage complete.</b> ${st.recap || ""}</p><p class="note">Study the labels before you go on. You can come back to this stage at any time.</p><div class="row"><button type="button" class="dx-go">${s.stage + 1 < cfg.stages.length ? "Go to stage " + (s.stage + 2) : "Finish the dissection"}</button></div>`;
        else if (q.k === "act") h += `<p class="dx-q">${q.step.ask}</p>` + (s.card ? "" : `<p class="note">Pick a tool, then click a marked place on the specimen.</p><div class="dx-tools" role="group" aria-label="Tools">${toolset.map((k) => `<button type="button" data-tool="${k}" class="${s.tool === k ? "on" : ""}" aria-pressed="${s.tool === k}"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">${TOOL[k].icon}</svg>${TOOL[k].label}</button>`).join("")}</div>`);
        else if (q.k === "id" && q.mode === "find") h += `<p class="dx-q">${val(part(q.p).ask, T()) || "Click the <b>" + esc(pname(q.p).toLowerCase()) + "</b>."}</p>`;
        else { const o = q.k === "id" ? options(q).map((x) => esc(pname(x))) : q.step.opts; h += `<p class="dx-q">${q.k === "id" ? "Name the structure marked by the blue flag." : q.step.ask}</p>` + (s.card ? "" : `<div class="dx-opts">${o.map((x, i) => `<button type="button" class="alt" data-o="${i}">${x}</button>`).join("")}</div>`); }
      }
      ask.innerHTML = h;
      msg.innerHTML = review || !(s.card || s.msg) ? "" : s.card ? `<div class="callout good">${s.card}<div class="row noprint"><button type="button" class="dx-next">Next</button></div></div>` : `<div class="callout ${s.msg.kind}">${s.msg.html}</div>`;
      ask.querySelectorAll("[data-tool]").forEach((b) => (b.onclick = () => { s.tool = b.dataset.tool; s.msg = null; save(); render(); })); ask.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => choose(+b.dataset.o)));
      const bn = msg.querySelector(".dx-next"); if (bn) bn.onclick = next; const bb = ask.querySelector(".dx-back"); if (bb) bb.onclick = () => { look = null; labels = false; render(); };
      const bg = ask.querySelector(".dx-go"); if (bg) bg.onclick = () => { s.stage++; s.at = 0; s.tries = 0; s.msg = null; s.card = null; labels = false; save(); render(); K.changed(); };
      const allOn = K.teacher ? Object.fromEntries(cfg.stages.slice(0, cfg.stages.indexOf(st) + 1).flatMap((x) => x.steps.filter((y) => y.act).map((y) => [y.act, 1]))) : null;
      picture(st, review || finished() ? (s.after[st.id] || allOn || s.flags) : s.flags, review || finished() ? null : q);
      m.querySelector(".dx-rec").innerHTML = recordTable(); const li = K.$(key + "_log"); li.value = s.log.length ? summary() : ""; if (!posed && s.log.length) Bench.store.set("ans:dx_log", li.value);
    }
    m.querySelector(".dx-art").addEventListener("click", (e) => { const a = e.target.closest("[data-place]"), b = e.target.closest("[data-p]"), q = look == null ? current() : null; if (!q) return; if (q.k === "act") { if (a) clickPlace(a.dataset.place); } else if (b) clickPart(b.dataset.p); });
    m.querySelector(".dx-art").addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const a = e.target.closest("[data-place],[data-p]"); if (!a) return; e.preventDefault(); if (a.dataset.place) clickPlace(a.dataset.place); else clickPart(a.dataset.p); });
    m.querySelector(".dx-reset").onclick = () => { if (confirm("Start the dissection over? This clears your identification record. Your measurements stay.")) { s = fresh(); look = null; labels = false; save(); Bench.store.set("ans:dx_log", ""); render(); K.changed(); } };
    let nm = K.name; K.$("studentId").addEventListener("input", () => { if (K.name === nm) return; nm = K.name; if (!s.log.length) s = fresh(); render(); });   // the name sets the specimen and the order of the questions
    let w0 = 0; if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { const w = m.querySelector(".dx-art").clientWidth, a = w < 560; if (w0 && a !== (w0 < 560) && !raf) render(); w0 = w; }).observe(m.querySelector(".dx-art"));
    K.addSet({ title: "Dissection record", header: () => ["Stage", "Type", "Structure or step", "Asked as", "Tries"], rows: () => s.log.map((l) => [l.s, { id: "structure", act: "step", pick: "question" }[l.k], l.k === "id" ? pname(l.ref) : l.ref, { find: "click it", name: "name it" }[l.mode] || "", l.tries]) });
    render();
    const api = { done, summary, pos, get state() { return s; }, current, options, cfg, render,
      // For covers and previews only: show a stage with no labels, no record and nothing saved. step: how many steps are already done
      pose(stageId, step) { posed = true; look = null; labels = false; const i = cfg.stages.findIndex((q) => q.id === stageId), f = {}; cfg.stages.slice(0, i).forEach((x) => x.steps.forEach((y) => { if (y.act) f[y.act] = 1; })); s = Object.assign(fresh(), { stage: i, flags: f }); const pl = plan(cfg.stages[i]); s.at = step === "ids" ? pl.findIndex((x) => x.k === "id" && x.mode === "find") : step || 0; pl.slice(0, s.at).forEach((x) => { if (x.k === "act") s.flags[cfg.stages[i].steps[x.i].act] = 1; }); render(); },
      // For tests and previews: play every remaining step correctly. wrongFirst: make a mistake first on most steps
      async play(z, o) { o = o || {}; let guard = 0; while (!finished() && guard++ < 900) { if (raf) { await z(30); continue; } const q = current(); if (o.until && q.st.id === o.until) return; if (q.k === "end") { if (o.onStage) await o.onStage(q.st.id); m.querySelector(".dx-go").click(); continue; } if (s.card) { m.querySelector(".dx-next").click(); continue; }
        const slip = o.wrongFirst && guard % 3 === 0 && s.tries === 0, click = (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })), art = m.querySelector(".dx-art");
        if (q.k === "act") { if (slip) { m.querySelector('[data-tool="probe"]').click(); } else m.querySelector(`[data-tool="${q.step.tool}"]`).click(); click(art.querySelector(`[data-place="${q.step.place}"]`)); }
        else if (q.k === "id" && q.mode === "find") { const wrong = slip && [...art.querySelectorAll("[data-p]")].find((e) => e.dataset.p !== q.p); click(wrong || art.querySelector(`[data-p="${q.p}"]`)); }
        else { const a = q.k === "id" ? options(q).indexOf(q.p) : val(q.step.a, T()); m.querySelectorAll("[data-o]")[slip ? (a + 1) % 4 % m.querySelectorAll("[data-o]").length : a].click(); }
        await z(o.wait || 0); } } };
    all.push(api); return api;
  }
  return { create, all };
})();
