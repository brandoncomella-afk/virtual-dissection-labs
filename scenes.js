/* scenes.js: shared drawing kit for Virtual Dissection Lab Bench bench scenes and concept figures.
   Original artwork and code by Mr C's Science. Pure SVG, no dependencies.
   Scenes paint their own backdrop (wall + benchtop) so they look the same in light and dark mode,
   and in the exported report. Every animation respects prefers-reduced-motion. */
const Scene = (() => {
  let uid = 0;
  const id = (p) => (p || "s") + (++uid).toString(36);
  const n = (v) => (Math.round(v * 10) / 10);
  const attrs = (o) => Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "&quot;")}"`).join("");
  const el = (tag, o, inner) => inner === undefined ? `<${tag}${attrs(o)}/>` : `<${tag}${attrs(o)}>${inner}</${tag}>`;
  const g = (o, inner) => el("g", o, inner);
  const text = (x, y, s, o) => el("text", Object.assign({ x: n(x), y: n(y), "font-family": "Source Sans 3,Arial,sans-serif", "font-size": 12, fill: "#e8efee", "text-anchor": "middle" }, o), String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])));
  const mono = (x, y, s, o) => text(x, y, s, Object.assign({ "font-family": "JetBrains Mono,ui-monospace,monospace", "font-weight": 600 }, o));
  const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  // deterministic jitter so redraws do not flicker
  const jit = (i, k) => { const s = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return s - Math.floor(s); };
  function mix(c1, c2, t) {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return "#" + a.map((v, i) => Math.round(lerp(v, b[i], clamp(t, 0, 1))).toString(16).padStart(2, "0")).join("");
  }

  /* ---------- shared defs: call once per svg with a prefix ---------- */
  function defs(P) {
    return el("defs", {}, [
      `<linearGradient id="${P}glass" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".18" stop-color="#ffffff" stop-opacity=".12"/><stop offset=".8" stop-color="#ffffff" stop-opacity=".06"/><stop offset="1" stop-color="#ffffff" stop-opacity=".35"/></linearGradient>`,
      `<linearGradient id="${P}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e5da"/><stop offset="1" stop-color="#d6d0c1"/></linearGradient>`,
      `<linearGradient id="${P}bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4446"/><stop offset=".12" stop-color="#2a3234"/><stop offset="1" stop-color="#1f2527"/></linearGradient>`,
      `<linearGradient id="${P}metal" x1="0" x2="1"><stop offset="0" stop-color="#6b7478"/><stop offset=".45" stop-color="#c9d0d3"/><stop offset="1" stop-color="#5e676b"/></linearGradient>`,
      `<radialGradient id="${P}glow"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe9a3" stop-opacity=".35"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient>`,
      `<linearGradient id="${P}beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>`,
      `<filter id="${P}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>`,
      `<filter id="${P}shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".35"/></filter>`,
      `<pattern id="${P}tile" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="none" stroke="#cbc4b2" stroke-width=".8"/></pattern>`
    ].join(""));
  }

  /* ---------- backdrop: tiled wall and dark benchtop ---------- */
  function backdrop(P, W, H, benchY) {
    return el("rect", { width: W, height: benchY, fill: `url(#${P}wall)` }) + el("rect", { width: W, height: benchY, fill: `url(#${P}tile)`, opacity: 0.7 }) +
      el("rect", { y: benchY, width: W, height: H - benchY, fill: `url(#${P}bench)` }) + el("rect", { y: benchY, width: W, height: 2, fill: "#5b676a" });
  }

  /* ---------- glassware ---------- */
  // Tapered clear cup. level 0..1 of liquid. Returns {svg, inner:{x0,x1,top,bottom}} so callers can place things inside.
  function cup(P, x, y, w, h, o) {
    o = o || {};
    const taper = o.taper == null ? 0.12 : o.taper, lv = o.level == null ? 0.72 : o.level, liq = o.liquid || "#bfe3f2";
    const xl = x + w * taper / 2, xr = x + w - w * taper / 2;
    const at = (yy) => { const t = (yy - y) / h; return [lerp(x, xl, t), lerp(x + w, xr, t)]; };
    const top = y + h * (1 - lv), [l1, r1] = at(top);
    const body = `M${n(x)},${n(y)} L${n(xl)},${n(y + h)} Q${n(x + w / 2)},${n(y + h + 4)} ${n(xr)},${n(y + h)} L${n(x + w)},${n(y)}`;
    let s = el("ellipse", { cx: n(x + w / 2), cy: n(y + h + 3), rx: n(w * 0.48), ry: 4, fill: "#000", opacity: 0.28 });
    s += el("path", { d: `M${n(l1)},${n(top)} L${n(xl)},${n(y + h)} Q${n(x + w / 2)},${n(y + h + 4)} ${n(xr)},${n(y + h)} L${n(r1)},${n(top)} Z`, fill: liq, opacity: o.liqOpacity || 0.75 });
    s += el("ellipse", { cx: n((l1 + r1) / 2), cy: n(top), rx: n((r1 - l1) / 2), ry: 2.6, fill: mix(liq.length === 7 ? liq : "#bfe3f2", "#ffffff", 0.45), opacity: 0.9 });
    return { svg: s, over: el("path", { d: body, fill: `url(#${P}glass)`, stroke: "#eef6f8", "stroke-width": 1.6, "stroke-opacity": 0.85 }) + el("ellipse", { cx: n(x + w / 2), cy: n(y), rx: n(w / 2), ry: 3.5, fill: "none", stroke: "#eef6f8", "stroke-width": 1.4, opacity: 0.8 }) + el("path", { d: `M${n(x + w * 0.16)},${n(y + 8)} L${n(xl + w * 0.1)},${n(y + h - 8)}`, stroke: "#fff", "stroke-width": 2.2, opacity: 0.45, "stroke-linecap": "round" }), top, at, xl, xr, bottom: y + h };
  }
  // Straight test tube, round bottom. level 0..1
  function tube(P, x, y, w, h, o) {
    o = o || {}; const lv = o.level == null ? 0.6 : o.level, liq = o.liquid || "#bfe3f2", r = w / 2, top = y + (h - r) * (1 - lv);
    const shape = `M${n(x)},${n(y)} L${n(x)},${n(y + h - r)} A${n(r)},${n(r)} 0 0 0 ${n(x + w)},${n(y + h - r)} L${n(x + w)},${n(y)}`;
    return el("path", { d: `M${n(x)},${n(top)} L${n(x)},${n(y + h - r)} A${n(r)},${n(r)} 0 0 0 ${n(x + w)},${n(y + h - r)} L${n(x + w)},${n(top)} Z`, fill: liq, opacity: o.liqOpacity || 0.8 }) +
      (o.inner || "") +
      el("path", { d: shape, fill: `url(#${P}glass)`, stroke: "#eef6f8", "stroke-width": 1.4, "stroke-opacity": 0.9 }) + el("ellipse", { cx: n(x + r), cy: n(y), rx: n(r + 1.5), ry: 2.2, fill: "none", stroke: "#eef6f8", "stroke-width": 1.3 }) +
      el("path", { d: `M${n(x + w * 0.25)},${n(y + 6)} L${n(x + w * 0.25)},${n(y + h - r - 4)}`, stroke: "#fff", "stroke-width": 1.6, opacity: 0.5, "stroke-linecap": "round" });
  }
  // Rack holding tubes; returns svg for the front rail (draw after tubes)
  function rack(x, y, w, h) { return el("rect", { x, y, width: w, height: h, rx: 3, fill: "#c84b31", opacity: 0.95 }) + el("rect", { x, y, width: w, height: 3, fill: "#e57a5e" }); }
  // Petri plate seen from slightly above: agar disc with rim. fill = agar color
  function plate(P, cx, cy, r, o) {
    o = o || {};
    return el("ellipse", { cx, cy: cy + r * 0.08, rx: r * 1.02, ry: r * 0.42, fill: "#000", opacity: 0.3 }) +
      el("ellipse", { cx, cy, rx: r, ry: r * 0.4, fill: o.agar || "#e8d9a8" }) + (o.inner || "") +
      el("ellipse", { cx, cy, rx: r, ry: r * 0.4, fill: `url(#${P}glass)`, stroke: "#f2f7f8", "stroke-width": 1.6, opacity: 0.9 }) +
      el("ellipse", { cx, cy: cy - 3, rx: r * 1.01, ry: r * 0.4, fill: "none", stroke: "#f2f7f8", "stroke-width": 1, opacity: 0.6 });
  }
  /* ---------- equipment ---------- */
  // Hanging shade lamp. on: boolean, color: light color, intensity 0..1 (beam opacity)
  function lamp(P, cx, y, o) {
    o = o || {}; const on = o.on !== false, c = o.color || "#fff3c4", w = o.w || 60, inten = o.intensity == null ? 1 : o.intensity;
    let s = el("line", { x1: cx, y1: 0, x2: cx, y2: y, stroke: "#4b5457", "stroke-width": 2 });
    if (on && o.beamTo) s += el("path", { d: `M${n(cx - w * 0.3)},${n(y + 14)} L${n(cx - (o.beamW || w))},${n(o.beamTo)} L${n(cx + (o.beamW || w))},${n(o.beamTo)} L${n(cx + w * 0.3)},${n(y + 14)} Z`, fill: c, opacity: n(0.12 + 0.28 * inten) });
    s += el("path", { d: `M${n(cx - 6)},${n(y)} L${n(cx + 6)},${n(y)} L${n(cx + w / 2)},${n(y + 16)} L${n(cx - w / 2)},${n(y + 16)} Z`, fill: "#1f5f4e", stroke: "#123a30", "stroke-width": 1 });
    s += el("ellipse", { cx, cy: y + 16, rx: w / 2, ry: 3, fill: on ? c : "#2b3437" });
    if (on) s += el("circle", { cx, cy: y + 18, r: w * 0.55, fill: `url(#${P}glow)`, opacity: n(0.4 + 0.6 * inten) });
    return s;
  }
  // Digital readout box
  function readout(x, y, label, value, o) {
    o = o || {}; const w = o.w || 110;
    return el("rect", { x, y, width: w, height: 38, rx: 6, fill: "#141a1c", stroke: "#3c4a4d" }) + text(x + 8, y + 13, label, { "text-anchor": "start", "font-size": 9.5, fill: "#9bb0b3", "letter-spacing": ".06em" }) + mono(x + 8, y + 31, value, { "text-anchor": "start", "font-size": 15, fill: o.color || "#7ee8d4" });
  }
  // Analog stopwatch face showing t of tmax
  function clock(cx, cy, r, t, tmax, label) {
    const a = (t / tmax) * 2 * Math.PI - Math.PI / 2;
    let s = el("circle", { cx, cy, r, fill: "#f7f5ef", stroke: "#2a3234", "stroke-width": 2.5 }) + el("rect", { x: cx - 3, y: cy - r - 6, width: 6, height: 6, fill: "#2a3234" });
    for (let i = 0; i < 12; i++) { const b = i / 12 * 2 * Math.PI; s += el("line", { x1: n(cx + Math.cos(b) * r * 0.78), y1: n(cy + Math.sin(b) * r * 0.78), x2: n(cx + Math.cos(b) * r * 0.92), y2: n(cy + Math.sin(b) * r * 0.92), stroke: "#2a3234", "stroke-width": 1.2 }); }
    s += el("path", { d: `M${cx},${cy} L${n(cx)},${n(cy - r * 0.85)} A${n(r * 0.85)},${n(r * 0.85)} 0 ${t / tmax > 0.5 ? 1 : 0} 1 ${n(cx + Math.cos(a) * r * 0.85)},${n(cy + Math.sin(a) * r * 0.85)} Z`, fill: "#0f766e", opacity: 0.22 });
    s += el("line", { x1: cx, y1: cy, x2: n(cx + Math.cos(a) * r * 0.8), y2: n(cy + Math.sin(a) * r * 0.8), stroke: "#be123c", "stroke-width": 2, "stroke-linecap": "round" }) + el("circle", { cx, cy, r: 2.5, fill: "#be123c" });
    if (label) s += text(cx, cy + r + 14, label, { "font-size": 11, fill: "#e8efee" });
    return s;
  }
  function thermometer(x, y, h, frac, label) {
    return el("rect", { x: x - 4, y, width: 8, height: h, rx: 4, fill: "#f7f5ef", stroke: "#6b7478" }) + el("rect", { x: x - 2, y: n(y + h * (1 - frac)), width: 4, height: n(h * frac), fill: "#dc2626" }) + el("circle", { cx: x, cy: y + h + 4, r: 6, fill: "#dc2626", stroke: "#6b7478" }) + (label ? text(x, y - 5, label, { "font-size": 10, fill: "#1d2a2e" }) : "");
  }
  // Small O2/gas bubble
  const bubble = (x, y, r, o) => el("circle", Object.assign({ cx: n(x), cy: n(y), r: n(r), fill: "#e6f6ff", "fill-opacity": 0.35, stroke: "#9fd5f0", "stroke-width": 0.9 }, o));
  // Leaf disk seen at an angle
  const leafDisk = (x, y, r, o) => { o = o || {}; const c = o.color || "#3f8f3a", tilt = o.tilt || 0; return el("ellipse", { cx: n(x), cy: n(y), rx: n(r), ry: n(r * (0.38 + 0.12 * Math.abs(tilt))), fill: c, stroke: mix(c, "#000000", 0.35), "stroke-width": 0.8, transform: tilt ? `rotate(${n(tilt * 12)} ${n(x)} ${n(y)})` : undefined }) + el("path", { d: `M${n(x - r * 0.6)},${n(y)} L${n(x + r * 0.6)},${n(y)}`, stroke: mix(c, "#ffffff", 0.35), "stroke-width": 0.6, opacity: 0.6 }); };
  const label = (x, y, s, o) => text(x, y, s, Object.assign({ "font-size": 11, "font-weight": 700, fill: "#e8efee" }, o));
  const tag = (x, y, s, o) => { o = o || {}; const w = Math.max(24, String(s).length * 6.2 + 10); return el("rect", { x: n(x - w / 2), y: n(y - 11), width: n(w), height: 15, rx: 3, fill: o.bg || "#f7f5ef", stroke: "#8a8f86", "stroke-width": 0.6 }) + text(x, y, s, { "font-size": 10, fill: o.color || "#1d2a2e", "font-weight": 600 }); };

  /* ---------- svg wrapper ---------- */
  function svg(W, H, inner, aria, o) {
    o = o || {};
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${String(aria || "").replace(/"/g, "&quot;")}" style="display:block;max-width:${o.max || W * 1.3}px;margin:0 auto;border-radius:10px">${inner}</svg>`;
  }

  /* ---------- animation player ----------
     mount: element. opts: {duration (ms), tmax (scene units), render(t) -> svg string, caption(t) -> html, units: "min", autoplay}
     Draws a scrubber and play button below the scene. Reduced motion: shows the final frame. */
  function player(mount, opts) {
    if (!mount) return null;
    if (mount._scene) mount._scene.stop();
    const tmax = opts.tmax, dur = opts.duration || 6000, step = opts.step || tmax / 300;
    mount.innerHTML = `<div class="scn-stage"></div><div class="scn-ctl noprint"><button type="button" class="alt scn-play" aria-label="Play">▶</button><input type="range" class="scn-t" min="0" max="${tmax}" step="${step}" value="0" aria-label="Time in the run"><span class="stat scn-lab"></span></div><div class="note scn-cap" aria-live="polite"></div>`;
    const stage = mount.querySelector(".scn-stage"), rng = mount.querySelector(".scn-t"), lab = mount.querySelector(".scn-lab"), cap = mount.querySelector(".scn-cap"), btn = mount.querySelector(".scn-play");
    let t = 0, raf = 0, last = 0, playing = false, lastDraw = -1;
    function draw(tt, force) {
      t = clamp(tt, 0, tmax); rng.value = t;
      lab.textContent = (opts.fmt ? opts.fmt(t) : (Math.round(t * 10) / 10) + " " + (opts.units || ""));
      const now = performance.now(); if (!force && now - lastDraw < 30) return; lastDraw = now;
      stage.innerHTML = opts.render(t);
      if (opts.caption) cap.innerHTML = opts.caption(t);
    }
    function frame(now) {
      if (!playing) return;
      const dt = last ? now - last : 16; last = now;
      const nt = t + dt / dur * tmax;
      if (nt >= tmax) { draw(tmax, true); stop(); return; }
      draw(nt); raf = requestAnimationFrame(frame);
    }
    function play() { if (t >= tmax) t = 0; playing = true; last = 0; btn.textContent = "❚❚"; btn.setAttribute("aria-label", "Pause"); raf = requestAnimationFrame(frame); }
    function stop() { playing = false; cancelAnimationFrame(raf); btn.textContent = "▶"; btn.setAttribute("aria-label", "Play"); }
    btn.onclick = () => (playing ? stop() : play());
    rng.oninput = () => { stop(); draw(+rng.value, true); };
    const api = { stop, play, seek: (v) => draw(v, true) };
    mount._scene = api;
    if (opts.autoplay !== false && !reduced()) { draw(0, true); play(); } else draw(tmax, true);
    return api;
  }
  // Static figure with caption, for concept diagrams in the Background section.
  function figure(mount, svgStr, caption) { if (mount) mount.innerHTML = `<figure class="scn-fig">${svgStr}${caption ? `<figcaption class="note">${caption}</figcaption>` : ""}</figure>`; }

  // Inject the small amount of CSS the kit needs (keeps lab pages unchanged)
  if (typeof document !== "undefined" && !document.getElementById("scnCss")) {
    const st = document.createElement("style"); st.id = "scnCss";
    st.textContent = ".scn-stage svg{box-shadow:0 2px 10px rgba(0,0,0,.18)}.scn-ctl{display:flex;gap:10px;align-items:center;margin-top:8px}.scn-ctl input{flex:1}.scn-ctl button{padding:4px 12px;min-width:46px}.scn-lab{min-width:6em;text-align:right}.scn-cap{margin-top:6px}.scn-fig{margin:10px 0}.scn-fig svg{box-shadow:0 2px 10px rgba(0,0,0,.15)}.scn-fig figcaption{margin-top:6px}.scn-row{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}";
    (document.head || document.documentElement).appendChild(st);
  }

  return { id, n, el, g, text, mono, label, tag, lerp, clamp, ease, jit, mix, defs, backdrop, cup, tube, rack, plate, lamp, readout, clock, thermometer, bubble, leafDisk, svg, player, figure, reduced };
})();
