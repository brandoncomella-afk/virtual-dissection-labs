/* scene01.js: all the art for Lab 01. A modeled leopard-type frog drawn in code: outside, mouth, cuts, organ layers, heart,
   plus the measuring benches and the concept figures. Original artwork by Mr C's Science. */
const Scene01 = (() => {
  const S = Scene, { el, n, jit, mix, clamp, lerp } = S, INK = "#1d2a2e", CX = 380;
  const P = (id, ...inner) => el("g", { "data-p": id }, inner.join(""));
  const fade = (o, inner) => (o <= 0.01 ? "" : el("g", o >= 0.99 ? {} : { opacity: n(o * 10) / 10 }, inner));

  /* ---------- shape helpers ---------- */
  // Smooth closed curve through points
  function blob(p) { const N = p.length, q = (i) => p[(i + N) % N]; let d = `M${n(p[0][0])},${n(p[0][1])}`; for (let i = 0; i < N; i++) { const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); d += ` C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)},${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`; } return d + " Z"; }
  function curve(p) { let d = `M${n(p[0][0])},${n(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; d += ` C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)},${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`; } return d; }
  // Tapered tube: center points and full widths
  function taper(p, w) { const L = [], R = []; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.hypot(dx, dy) || 1, h = w[i] / 2; L.push([q[0] - dy / k * h, q[1] + dx / k * h]); R.push([q[0] + dy / k * h, q[1] - dx / k * h]); }); const e = p.length - 1, u = (i, j, w2) => { const dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1], k = Math.hypot(dx, dy) || 1; return [p[i][0] + dx / k * w2 * 0.42, p[i][1] + dy / k * w2 * 0.42]; }; return blob([u(0, 1, w[0]), ...L, u(e, e - 1, w[e]), ...R.reverse()]); }
  const mir = (p) => p.map(([x, y]) => [2 * CX - x, y]);
  const both = (half) => half.concat(half.slice().reverse().filter((q) => Math.abs(q[0] - CX) > 1).map(([x, y]) => [2 * CX - x, y]));
  const tube = (p, w, c, dark) => { const d = curve(p); return el("path", { d, fill: "none", stroke: dark, "stroke-width": w + 3, "stroke-linecap": "round", "stroke-linejoin": "round" }) + el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }) + el("path", { d, fill: "none", stroke: "#fff", "stroke-width": w * 0.22, opacity: 0.38, "stroke-linecap": "round", transform: `translate(${n(-w * 0.16)},${n(-w * 0.18)})` }); };
  const gloss = (cx, cy, rx, ry, rot) => el("ellipse", { cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry), fill: "#fff", opacity: 0.26, transform: rot ? `rotate(${rot} ${n(cx)} ${n(cy)})` : undefined });
  const hit = (d) => el("path", { d, fill: "#fff", "fill-opacity": 0, stroke: "#fff", "stroke-opacity": 0, "stroke-width": 16, "pointer-events": "all" });
  const grad = (id, a, b, c) => `<radialGradient id="${id}" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c || mix(b, "#000000", 0.22)}"/></radialGradient>`;
  function defs(G) {
    return el("defs", {}, grad(G + "sk", "#a9b86a", "#7f9649", "#5b7234") + grad(G + "bl", "#fbf6e4", "#efe5c6", "#d5c79d") + grad(G + "lv", "#a4584a", "#83392f", "#5e251f") + grad(G + "st", "#f0c9b4", "#dca58c", "#b67a63") + grad(G + "ht", "#cf6f66", "#ad463f", "#822f2b") + grad(G + "at", "#a34f57", "#7f343f", "#5d2430") + grad(G + "lg", "#f3b8b0", "#de8f89", "#b86862") + grad(G + "kd", "#a8574b", "#87392f", "#63271f") + grad(G + "gb", "#7fb35c", "#4d8740", "#2f5d2b") + grad(G + "sp", "#a02f39", "#7a1d28", "#54121b") + grad(G + "mo", "#f7c6bd", "#eda99f", "#d2837b") + grad(G + "tn", "#ef9c95", "#d97a75", "#b95a57") +
      `<linearGradient id="${G}cv" x1="0" x2="1"><stop offset="0" stop-color="#b98274"/><stop offset=".5" stop-color="#d3a393"/><stop offset="1" stop-color="#b98274"/></linearGradient><linearGradient id="${G}wx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7584"/><stop offset="1" stop-color="#48616f"/></linearGradient>` +
      `<pattern id="${G}mf" width="9" height="12" patternUnits="userSpaceOnUse"><path d="M4.5,0 L4.5,12" stroke="#b4645c" stroke-width="1" opacity=".5"/></pattern>`);
  }
  const tray = (G, H) => el("rect", { x: 152, y: 6, width: 456, height: H - 12, rx: 20, fill: "#b9c4c9", stroke: "#8b999f", "stroke-width": 1.5 }) + el("rect", { x: 161, y: 15, width: 438, height: H - 30, rx: 13, fill: `url(#${G}wx)`, stroke: "#3c525e", "stroke-width": 1.5 }) + el("path", { d: `M172,${H - 40} L172,32 Q172,26 180,26 L300,26`, stroke: "#fff", "stroke-width": 2, opacity: 0.25, fill: "none" });
  const pin = (x, y, c, dx, dy) => el("line", { x1: n(x), y1: n(y), x2: n(x + (dx || 8)), y2: n(y + (dy || -14)), stroke: "#dfe6e9", "stroke-width": 2.2 }) + el("circle", { cx: n(x + (dx || 8)), cy: n(y + (dy || -14)), r: 5.5, fill: c || "#be123c", stroke: "#fff", "stroke-width": 0.8 });

  /* ---------- whole frog, top or belly side. Body from y 92 (snout) to y 506 (vent) ---------- */
  const BODY = both([[380, 90], [402, 95], [426, 114], [444, 146], [450, 182], [453, 214], [463, 250], [473, 300], [474, 352], [465, 410], [446, 456], [416, 490], [394, 505], [380, 508]]);
  function foot(base, tips, r, fill, line, id) { // toes with web between them
    let web = `M${base[0]},${base[1]}`; tips.forEach((t, i) => { const u = tips[i + 1]; web += ` L${n(t[0])},${n(t[1])}`; if (u) web += ` Q${n(lerp(base[0], (t[0] + u[0]) / 2, 0.74))},${n(lerp(base[1], (t[1] + u[1]) / 2, 0.74))} ${n(u[0])},${n(u[1])}`; });
    return (r ? el("path", { d: web + " Z", fill: mix(fill, "#ffffff", 0.28), stroke: line, "stroke-width": 1, opacity: 0.95 }) : "") + tips.map((t) => el("path", { d: taper([base, [(base[0] + t[0]) / 2, (base[1] + t[1]) / 2], t], [9, 7, 5]), fill, stroke: line, "stroke-width": 1 })).join("");
  }
  function limbs(o) {
    const L = o.line, sp = o.spots, bar = (x, y, rx, ry, a) => (sp ? el("ellipse", { cx: x, cy: y, rx, ry, fill: "#47522a", stroke: "#c6cf92", "stroke-width": 1.4, transform: `rotate(${a} ${x} ${y})` }) : "");
    const F = o.pose === "out" ? { sh: [[448, 262], [502, 262], [536, 226]], fw: [30, 23, 15], fb: [540, 216], ft: [[524, 190], [540, 182], [557, 187], [568, 204]], th: [[428, 452], [480, 470], [530, 510]], sk: [[530, 508], [520, 580], [505, 626]], tb: [505, 624], tt: [[486, 690], [510, 697], [535, 692], [556, 676], [566, 654]] }
      : { sh: [[448, 262], [512, 298], [508, 352]], fw: [31, 24, 15], fb: [507, 356], ft: [[484, 388], [502, 398], [521, 394], [536, 378]], th: [[430, 452], [486, 428], [536, 404]], sk: [[534, 402], [520, 480], [494, 556]], tb: [534, 606], tt: [[508, 682], [532, 694], [556, 690], [576, 672], [585, 648]] };
    const leg = (p, w) => el("path", { d: taper(p, w), fill: o.fill, stroke: L, "stroke-width": 1.6 });
    const fore = foot(F.fb, F.ft, false, o.flat, L) + leg(F.sh, F.fw) + (o.pose === "out" ? "" : bar(497, 290, 9, 6, 30) + bar(509, 326, 6, 8, 0));
    const hind = leg(F.th, [58, 50, 34]) + leg(F.sk, [36, 30, 17]) + (o.pose === "out" ? "" : leg([[494, 554], [512, 580], [534, 606]], [18, 16, 15]) + bar(470, 434, 8, 17, -22) + bar(502, 420, 7, 14, -22) + bar(528, 446, 13, 6, 10) + bar(519, 492, 12, 6, 14) + bar(506, 528, 9, 5, 18));
    const web = foot(F.tb, F.tt, true, o.flat, L), side = (s) => el("g", s < 0 ? { transform: `translate(${2 * CX},0) scale(-1,1)` } : {}, P("hindlimb", hind) + P("webfoot", web) + P("forelimb", fore));
    return side(1) + side(-1);
  }
  function dorsalFrog(G) {
    const spots = [[355, 236, 11, 14], [404, 262, 12, 15], [352, 296, 13, 16], [408, 322, 12, 15], [354, 356, 12, 16], [404, 384, 13, 14], [358, 416, 11, 13], [398, 440, 10, 12], [330, 262, 8, 12], [434, 292, 9, 13], [326, 328, 9, 14], [434, 362, 9, 13], [334, 392, 8, 11], [378, 180, 9, 11], [428, 418, 8, 10]];
    let s = limbs({ fill: `url(#${G}sk)`, flat: "#8ba053", line: "#44552a", spots: true });
    s += P("skin", el("path", { d: blob(BODY), fill: `url(#${G}sk)`, stroke: "#44552a", "stroke-width": 2 }), spots.map(([x, y, a, b]) => el("ellipse", { cx: x, cy: y, rx: a, ry: b, fill: "#47522a", stroke: "#c6cf92", "stroke-width": 1.6 })).join(""),
      [1, -1].map((k) => el("path", { d: curve([[CX + k * 40, 178], [CX + k * 58, 236], [CX + k * 64, 310], [CX + k * 58, 390], [CX + k * 34, 466]]), fill: "none", stroke: "#dcd9a2", "stroke-width": 5, "stroke-linecap": "round" })).join(""));
    const eye = (k) => P("eye", el("ellipse", { cx: CX + k * 50, cy: 150, rx: 21, ry: 23, fill: "#8fa455", stroke: "#44552a", "stroke-width": 1.5 }) + el("ellipse", { cx: CX + k * 56, cy: 150, rx: 13, ry: 15, fill: "#d9a93a", stroke: "#5d4210", "stroke-width": 1.2 }) + el("ellipse", { cx: CX + k * 58, cy: 150, rx: 4.5, ry: 9, fill: "#15191a" }) + el("circle", { cx: CX + k * 54, cy: 144, r: 2.4, fill: "#fff" }));
    const tym = (k) => P("tympanum", el("circle", { cx: CX + k * 60, cy: 197, r: 12.5, fill: "#b8a869", stroke: "#5d5a2c", "stroke-width": 2 }) + el("circle", { cx: CX + k * 60, cy: 197, r: 4, fill: "#8d7d45" }));
    const nar = (k) => P("nares", el("circle", { cx: CX + k * 14, cy: 108, r: 13, fill: "#fff", "fill-opacity": 0 }) + el("ellipse", { cx: CX + k * 14, cy: 108, rx: 4, ry: 3, fill: "#20260f", stroke: "#c6cf92", "stroke-width": 1 }));
    s += eye(1) + eye(-1) + tym(1) + tym(-1) + nar(1) + nar(-1);
    return s + P("cloacalop", el("circle", { cx: CX, cy: 497, r: 15, fill: "#fff", "fill-opacity": 0 }) + el("ellipse", { cx: CX, cy: 497, rx: 6, ry: 7, fill: "#6d7f3d", stroke: "#3b4922", "stroke-width": 1.4 }) + el("path", { d: `M${CX},492 L${CX},503`, stroke: "#1d240e", "stroke-width": 2.6, "stroke-linecap": "round" }));
  }
  function external() {
    const G = S.id("g"); let s = defs(G) + tray(G, 720) + el("ellipse", { cx: CX + 5, cy: 312, rx: 104, ry: 210, fill: "#000", opacity: 0.18 }) + dorsalFrog(G);
    // enlarged eye
    const x = 546, y = 78; s += el("path", { d: `M448,140 L${x - 44},${y + 22}`, stroke: "#eef6f8", "stroke-width": 1.6, "stroke-dasharray": "4 4" }) + el("clipPath", { id: G + "ec" }, el("circle", { cx: x, cy: y, r: 47 })) + el("circle", { cx: x, cy: y, r: 47, fill: "#8fa455" });
    s += el("g", { "clip-path": `url(#${G}ec)` }, P("eye", el("ellipse", { cx: x, cy: y, rx: 35, ry: 30, fill: "#d9a93a", stroke: "#5d4210", "stroke-width": 2 }) + el("ellipse", { cx: x, cy: y - 5, rx: 19, ry: 9, fill: "#15191a" }) + el("circle", { cx: x - 11, cy: y - 13, r: 4, fill: "#fff" })) +
      P("nictitating", el("path", { d: `M${x - 40},${y + 6} Q${x},${y + 16} ${x + 40},${y + 6} L${x + 34},${y + 36} L${x - 34},${y + 36} Z`, fill: "#dfeef2", "fill-opacity": 0.8, stroke: "#7d9aa3", "stroke-width": 1.4 })) + el("path", { d: `M${x - 50},${y - 6} Q${x},${y - 54} ${x + 50},${y - 6} L${x + 50},${y - 50} L${x - 50},${y - 50} Z M${x - 50},${y + 12} Q${x},${y + 56} ${x + 50},${y + 12} L${x + 50},${y + 50} L${x - 50},${y + 50} Z`, fill: "#8fa455", stroke: "#44552a", "stroke-width": 1.4 }));
    return s + el("circle", { cx: x, cy: y, r: 47, fill: "none", stroke: "#fff", "stroke-width": 4 });
  }

  /* ---------- mouth, seen from the front ---------- */
  function mouth(f) {
    const G = S.id("g"), o = f.mouth || 0, H = 620; let s = defs(G) + tray(G, H);
    const k = lerp(0.46, 1, o), k2 = lerp(0.24, 1, o), hy = 300, sc = (q, inner) => el("g", { transform: `translate(0,${hy}) scale(1,${n(q * 100) / 100}) translate(0,${-hy})` }, inner);
    // head behind the mouth: eyes stay round, so they sit outside the scaled group
    const ty = hy - 250 * k - 20 * (1 - o); s += [1, -1].map((q) => el("ellipse", { cx: CX + q * 118, cy: n(ty + 40), rx: 40, ry: 36, fill: "#8fa455", stroke: "#44552a", "stroke-width": 2 }) + el("ellipse", { cx: CX + q * 124, cy: n(ty + 34), rx: 24, ry: 22, fill: "#d9a93a", stroke: "#5d4210", "stroke-width": 1.6 }) + el("ellipse", { cx: CX + q * 126, cy: n(ty + 34), rx: 14, ry: 7, fill: "#15191a" })).join("");
    const arc = (rx, ry, dir) => `M${CX - rx},${hy} C${CX - rx},${hy + dir * ry * 1.05} ${CX - rx * 0.55},${hy + dir * ry * 1.32} ${CX},${hy + dir * ry * 1.32} C${CX + rx * 0.55},${hy + dir * ry * 1.32} ${CX + rx},${hy + dir * ry * 1.05} ${CX + rx},${hy} Z`;
    let a = el("path", { d: arc(206, 172, -1), fill: `url(#${G}sk)`, stroke: "#44552a", "stroke-width": 2 });
    s += sc(k2, el("path", { d: arc(206, 192, 1), fill: `url(#${G}bl)`, stroke: "#a39668", "stroke-width": 2 }));
    a += [1, -1].map((q) => el("ellipse", { cx: CX + q * 20, cy: 81, rx: 5, ry: 3.5, fill: "#20260f" })).join("");
    const teeth = Array.from({ length: 45 }, (_, i) => { const t = (i + 0.5) / 45, A = Math.PI * t, x = CX - Math.cos(A) * 183, y = hy - Math.pow(Math.sin(A), 0.72) * 186 + 2; return el("path", { d: `M${n(x - 4)},${n(y)} L${n(x + (CX - x) * 0.035)},${n(y + 10)} L${n(x + 4)},${n(y)} Z`, fill: "#fffef4", stroke: "#a99f7d", "stroke-width": 0.8 }); }).join("");
    const inside = (b) => el("path", { d: arc(188, 148, -1), fill: `url(#${G}mo)`, stroke: "#a85c55", "stroke-width": 1.6 }) + el("path", { d: arc(188, 170, 1), fill: `url(#${G}mo)`, stroke: "#a85c55", "stroke-width": 1.6 }) + b;
    const dot = (id, x, y, rx, ry, c) => P(id, el("ellipse", { cx: x, cy: y, rx: rx + 9, ry: ry + 9, fill: "#fff", "fill-opacity": 0 }), el("ellipse", { cx: x, cy: y, rx, ry, fill: c || "#5b2320", stroke: "#8d443e", "stroke-width": 2.4 }));
    const parts = [1, -1].map((q) => el("ellipse", { cx: CX + q * 84, cy: 206, rx: 44, ry: 38, fill: "#f6cfc7", stroke: "#d08f86", "stroke-width": 1.4 })).join("") +
      P("maxteeth", el("path", { d: `M${CX - 183},${hy - 6} ` + Array.from({ length: 21 }, (_, i) => { const A = Math.PI * i / 20; return `L${n(CX - Math.cos(A) * 180)},${n(hy - Math.pow(Math.sin(A), 0.72) * 180 + 4)}`; }).join(" "), fill: "none", stroke: "#fff", "stroke-opacity": 0, "stroke-width": 24, "pointer-events": "stroke" }), teeth) +
      dot("intnares", CX - 50, 150, 10, 7) + dot("intnares", CX + 50, 150, 10, 7) +
      P("vomteeth", el("rect", { x: CX - 32, y: 138, width: 64, height: 28, rx: 8, fill: "#fff", "fill-opacity": 0 }), [1, -1].map((q) => el("ellipse", { cx: CX + q * 16, cy: 153, rx: 13, ry: 8, fill: "#f3beb5", stroke: "#c27d75", "stroke-width": 1.2 }) + [-7, 0, 7].map((d) => el("path", { d: `M${CX + q * 16 + d - 3},149 L${CX + q * 16 + d},160 L${CX + q * 16 + d + 3},149 Z`, fill: "#fffef4", stroke: "#a99f7d", "stroke-width": 0.8 })).join("")).join("")) +
      dot("eustachian", CX - 148, 262, 12, 9) + dot("eustachian", CX + 148, 262, 12, 9) +
      P("esophop", el("path", { d: blob([[CX - 66, 300], [CX - 36, 284], [CX, 280], [CX + 36, 284], [CX + 66, 300], [CX + 34, 314], [CX, 318], [CX - 34, 314]]), fill: "#6b2925", stroke: "#a85c55", "stroke-width": 3 }), [-30, -10, 10, 30].map((d) => el("path", { d: `M${CX + d},290 Q${CX + d * 0.8},300 ${CX + d * 0.7},310`, stroke: "#97504a", "stroke-width": 2, fill: "none" })).join("")) +
      P("tongue", el("path", { d: blob([[CX, 512], [CX - 62, 500], [CX - 80, 452], [CX - 62, 408], [CX - 34, 392], [CX, 418], [CX + 34, 392], [CX + 62, 408], [CX + 80, 452], [CX + 62, 500]]), fill: `url(#${G}tn)`, stroke: "#9c4a47", "stroke-width": 2 }), el("path", { d: `M${CX},426 L${CX},500`, stroke: "#b95a57", "stroke-width": 2, opacity: 0.7 }), gloss(CX - 30, 440, 13, 24, 14)) +
      P("glottis", el("ellipse", { cx: CX, cy: 354, rx: 27, ry: 24, fill: "#f5bdb3", stroke: "#b56a62", "stroke-width": 2 }), el("path", { d: `M${CX},340 Q${CX - 7},354 ${CX},369 Q${CX + 7},354 ${CX},340 Z`, fill: "#4b1b18", stroke: "#8d443e", "stroke-width": 1.2 }));
    s += sc(k, a) + fade(clamp(o * 2 - 1, 0, 1), inside(parts));
    if (o >= 0.06 && o < 0.98) s += el("g", { opacity: n(clamp(2 - 2 * o, 0, 1) * 10) / 10 }, sc(k, el("path", { d: arc(188, 148, -1), fill: "#a85c55" })) + sc(k2, el("path", { d: arc(188, 170, 1), fill: "#a85c55" })));
    if (o < 0.06) s += el("path", { d: `M${CX - 204},${hy} Q${CX},${hy + 26} ${CX + 204},${hy}`, fill: "none", stroke: "#2f3a1b", "stroke-width": 4 });
    return s;
  }

  /* ---------- organ layers. Drawn at trunk scale; also shown small inside the whole frog ---------- */
  function organs(G, f, t) {
    const lift = f.lift || 0, out = f.gutOut || 0, fem = t.sex === "female", fatK = clamp(0.45 + 0.5 * (t.fat / t.mass * 100), 0.55, 1.25), sides = (fn) => fn(1) + fn(-1);
    let s = el("path", { d: `M${CX},120 L${CX},700`, stroke: "#c39483", "stroke-width": 26, opacity: 0.55, "stroke-linecap": "round" }) + Array.from({ length: 11 }, (_, i) => el("path", { d: `M${CX - 10},${150 + i * 50} L${CX + 10},${150 + i * 50}`, stroke: "#a97766", "stroke-width": 2, opacity: 0.6 })).join("");
    s += P("vessel", el("path", { d: `M${CX},250 L${CX},600`, stroke: "#4c6c9c", "stroke-width": 9, "stroke-linecap": "round" }) + [500, 530, 560].map((y) => sides((k) => el("path", { d: `M${CX},${y - 8} L${CX + k * 20},${y}`, stroke: "#4c6c9c", "stroke-width": 4 }))).join(""));
    // oviducts (females): white, coiled, along the sides to the cloaca
    if (fem) s += sides((k) => { const p = [], X = (v) => CX + k * v; for (let i = 0; i <= 26; i++) { const y = 262 + i * 14, w = i % 2 ? 9 : -9; p.push([X(126 + w - Math.pow(Math.max(0, i - 19), 2) * 0.9), y]); } p.push([X(52), 652], [X(30), 676], [X(12), 700]); return P("oviduct", hit(curve(p)).replace('fill="#fff"', 'fill="none"'), tube(p, 10, "#f6efe6", "#b9a896")); });
    s += sides((k) => P("kidneys", el("path", { d: blob([[CX + k * 18, 474], [CX + k * 34, 470], [CX + k * 44, 496], [CX + k * 44, 550], [CX + k * 34, 592], [CX + k * 20, 588], [CX + k * 15, 530]]), fill: `url(#${G}kd)`, stroke: "#4c1d17", "stroke-width": 1.6 }), el("path", { d: curve([[CX + k * 26, 488], [CX + k * 28, 530], [CX + k * 25, 576]]), stroke: "#e2a63c", "stroke-width": 4, fill: "none", "stroke-linecap": "round" })) + el("path", { d: curve([[CX + k * 32, 590], [CX + k * 26, 640], [CX + k * 8, 698]]), stroke: "#e9d7b8", "stroke-width": 3.4, fill: "none" }));
    // fat bodies: finger-like, attached at the front end of the kidneys; size follows this frog's hidden season
    s += sides((k) => { const X = (v) => CX + k * v, tips = [[108, 402], [132, 432], [136, 470], [124, 508], [96, 446]]; return P("fatbodies", hit(taper([[X(40), 462], [X(90), 448], [X(128), 452]], [20, 60, 90])), tips.map(([x, y]) => el("path", { d: taper([[X(34), 464], [X(lerp(34, x, 0.55)), lerp(464, y, 0.5) - 4], [X(lerp(60, x, 0.6 + 0.4 * Math.min(1, fatK))), y]], [9, 15 * fatK, 17 * fatK]), fill: "#f1b73d", stroke: "#b57a17", "stroke-width": 1.4 })).join("")); });
    if (fem) s += sides((k) => { const X = (v) => CX + k * v, d = blob([[X(48), 486], [X(74), 476], [X(100), 490], [X(112), 524], [X(108), 566], [X(86), 596], [X(58), 590], [X(46), 556], [X(52), 520]]); let e = ""; for (let i = 0; i < 70; i++) { const a = 6.283 * jit(i, 1), r = Math.sqrt(jit(i, 2)); e += el("circle", { cx: n(X(80 + 26 * r * Math.cos(a))), cy: n(536 + 50 * r * Math.sin(a)), r: 4.4, fill: i % 4 ? "#2d2a2b" : "#efe6cf", stroke: "#efe6cf", "stroke-width": 0.9 }); } return P("gonad", el("path", { d, fill: "#cdbb9d", stroke: "#8a7552", "stroke-width": 1.6 }), e); });
    else s += sides((k) => P("gonad", el("ellipse", { cx: CX + k * 30, cy: 486, rx: 13, ry: 23, fill: "#f3e2a4", stroke: "#ad8f43", "stroke-width": 1.8, transform: `rotate(${k * 8} ${CX + k * 30} 486)` }), gloss(CX + k * 30 - 3, 478, 4, 9)));
    // lungs
    s += sides((k) => { const X = (v) => CX + k * v, d = blob([[X(92), 168], [X(116), 160], [X(142), 188], [X(150), 240], [X(138), 296], [X(116), 324], [X(96), 296], [X(86), 230]]); let c = ""; for (let i = 0; i < 26; i++) { const a = 6.283 * jit(i, 21), r = Math.sqrt(jit(i, 22)); c += el("circle", { cx: n(X(117 + 23 * r * Math.cos(a))), cy: n(240 + 66 * r * Math.sin(a)), r: 7, fill: "none", stroke: "#b86862", "stroke-width": 1, opacity: 0.6 }); } return P("lungs", el("path", { d, fill: `url(#${G}lg)`, stroke: "#96504b", "stroke-width": 1.8 }), c); });
    s += P("cloaca", el("path", { d: taper([[CX, 688], [CX, 712], [CX, 738]], [34, 38, 26]), fill: "#d9a58f", stroke: "#8d5c49", "stroke-width": 1.8 }), el("path", { d: `M${CX - 6},700 L${CX - 4},730 M${CX + 6},700 L${CX + 4},730`, stroke: "#a87460", "stroke-width": 1.6 }));

    /* digestive tract, spleen and liver: these leave the body together when gutOut runs */
    let g = P("esophagus", hit(curve([[392, 66], [410, 130], [430, 196], [444, 248]])).replace('fill="#fff"', 'fill="none"'), tube([[388, 62], [408, 130], [430, 196], [446, 250]], 17, "#e6b09b", "#9c6450"));
    g += P("largeint", el("path", { d: taper([[398, 598], [392, 630], [384, 664], [380, 694]], [32, 36, 32, 24]), fill: "#b08a63", stroke: "#6f5233", "stroke-width": 1.8 }), gloss(386, 622, 5, 14));
    g += P("mesentery", el("path", { d: blob([[352, 424], [392, 452], [440, 474], [478, 516], [464, 566], [400, 602], [334, 606], [286, 560], [278, 490], [300, 440]]), fill: "#f4dcd0", "fill-opacity": 0.86, stroke: "#cfa493", "stroke-width": 1 }), [[300, 470], [312, 520], [330, 572], [390, 588], [440, 540], [440, 500]].map(([x, y]) => el("path", { d: curve([[374, 470], [(374 + x) / 2 + 6, (470 + y) / 2 - 6], [x, y]]), stroke: "#c0504d", "stroke-width": 1.8, fill: "none", opacity: 0.75 })).join(""));
    g += P("ileum", tube([[318, 372], [296, 404], [286, 440], [312, 462], [332, 486], [300, 506], [272, 530], [288, 560], [334, 550], [388, 534], [440, 522], [474, 540], [458, 570], [406, 574], [350, 578], [312, 594], [328, 616], [364, 614], [394, 600]], 20, "#e9b6a2", "#a3654f"));
    g += P("pancreas", el("path", { d: blob([[352, 386], [368, 374], [388, 382], [404, 372], [426, 384], [440, 402], [424, 412], [404, 404], [388, 414], [368, 406], [354, 410]]), fill: "#f3d98f", stroke: "#b8944a", "stroke-width": 1.6 }), [362, 380, 398, 416].map((x) => el("circle", { cx: x, cy: 394, r: 5, fill: "none", stroke: "#cfa957", "stroke-width": 1.2 })).join(""));
    g += el("path", { d: curve([[364, 326], [352, 346], [338, 366]]), stroke: "#4d8740", "stroke-width": 4, fill: "none" });
    g += P("duodenum", tube([[392, 444], [364, 436], [342, 412], [334, 382], [328, 360], [318, 372]], 20, "#f0a58f", "#a3563f"));
    g += P("stomach", el("path", { d: taper([[442, 244], [462, 266], [494, 306], [502, 356], [480, 402], [444, 432], [412, 444]], [22, 42, 62, 64, 54, 38, 20]), fill: `url(#${G}st)`, stroke: "#8d5642", "stroke-width": 2 }), el("path", { d: curve([[470, 282], [500, 330], [494, 376], [458, 416]]), stroke: "#fff", "stroke-width": 5, opacity: 0.25, fill: "none" }), el("path", { d: curve([[452, 272], [478, 320], [476, 370], [440, 410]]), stroke: "#b67a63", "stroke-width": 2, opacity: 0.7, fill: "none" }));
    g += P("pylorus", el("circle", { cx: 402, cy: 446, r: 15, fill: "#fff", "fill-opacity": 0 }), el("path", { d: "M405,432 Q396,446 401,460", stroke: "#8d3b2c", "stroke-width": 8, fill: "none", "stroke-linecap": "round" }), el("path", { d: "M405,433 Q397,446 401,459", stroke: "#c96c58", "stroke-width": 4, fill: "none", "stroke-linecap": "round" }));
    g += P("spleen", el("circle", { cx: 396, cy: 494, r: 14, fill: `url(#${G}sp)`, stroke: "#3f0c13", "stroke-width": 1.8 }), gloss(391, 489, 4, 3));
    g += P("gallbladder", el("circle", { cx: 368, cy: 316, r: 16, fill: `url(#${G}gb)`, stroke: "#234a20", "stroke-width": 1.8 }), gloss(362, 310, 4, 3));
    if (f.cutEnds && out < 0.5) g += [[430, 224, 1], [382, 680, 0]].map(([x, y]) => el("path", { d: `M${x - 22},${y} L${x + 22},${y}`, stroke: "#2b0f0c", "stroke-width": 4 })).join("");

    // heart in its sac
    const heart = P("heart", el("path", { d: blob([[376, 124], [414, 138], [421, 180], [408, 220], [380, 242], [348, 222], [327, 182], [334, 140]]), fill: "#f6d6cc", "fill-opacity": 0.55, stroke: "#d5a396", "stroke-width": 1.2 }), el("ellipse", { cx: 355, cy: 165, rx: 24, ry: 20, fill: `url(#${G}at)`, stroke: "#481a24", "stroke-width": 1.5 }), el("ellipse", { cx: 400, cy: 165, rx: 19, ry: 18, fill: `url(#${G}at)`, stroke: "#481a24", "stroke-width": 1.5 }),
      el("path", { d: blob([[346, 184], [378, 174], [410, 184], [407, 208], [380, 238], [351, 210]]), fill: `url(#${G}ht)`, stroke: "#6a231f", "stroke-width": 1.8 }), tube([[366, 186], [376, 160], [380, 138]], 12, "#e0938a", "#8d3b36"), tube([[380, 138], [362, 122], [336, 108]], 7, "#e0938a", "#8d3b36"), tube([[380, 138], [398, 122], [424, 108]], 7, "#e0938a", "#8d3b36"), gloss(396, 200, 5, 11, 20));
    // liver lobes: folded aside when lifted
    const lobe = (p, dx, dy, r, cx, cy) => el("g", { transform: `translate(${n(dx * lift)},${n(dy * lift)}) rotate(${n(r * lift)} ${cx} ${cy}) translate(${cx},${cy}) scale(${n((1 - 0.2 * lift) * 100) / 100}) translate(${-cx},${-cy})` }, el("path", { d: blob(p), fill: `url(#${G}lv)`, stroke: "#46170f", "stroke-width": 2 }) + gloss(cx - 14, cy - 30, 9, 20, 16));
    const liver = P("liver", lobe([[264, 244], [304, 224], [350, 230], [382, 258], [390, 308], [366, 352], [318, 380], [272, 360], [246, 306]], -58, -54, -14, 310, 300), lobe([[396, 262], [446, 246], [498, 262], [524, 306], [518, 362], [482, 402], [430, 392], [390, 354], [380, 304]], 84, -44, 16, 454, 318), lobe([[376, 238], [412, 226], [454, 232], [472, 260], [450, 290], [410, 300], [380, 288], [368, 260]], 98, -34, 10, 414, 260));
    const go = (inner) => (out <= 0 ? inner : out >= 0.99 ? "" : el("g", { transform: `translate(${n(150 * out)},${n(60 * out)})`, opacity: n((1 - out) * 10) / 10 }, inner));
    s += go(g) + heart;
    s += P("bladder", el("path", { d: blob([[380, 674], [396, 660], [421, 663], [430, 682], [418, 701], [394, 709], [380, 713], [366, 709], [342, 701], [330, 682], [339, 663], [364, 660]]), fill: "#f3e6bf", "fill-opacity": out > 0.5 ? 0.88 : 0.8, stroke: "#b59b5a", "stroke-width": 1.8 }), gloss(354, 675, 8, 5, -20), gloss(409, 675, 8, 5, 20));
    return s + go(liver);
  }
  const CAV = both([[380, 58], [420, 66], [470, 110], [514, 170], [534, 250], [538, 350], [532, 450], [512, 560], [476, 660], [424, 726], [380, 744]]);
  function torso(f, t) {
    const G = S.id("g"), H = 760; let s = defs(G) + tray(G, H);
    s += [1, -1].map((k) => { const X = (v) => CX + k * v; return el("path", { d: blob([[X(60), 50], [X(140), 74], [X(206), 120], [X(212), 250], [X(214), 400], [X(208), 560], [X(180), 660], [X(90), 730], [X(110), 400]]), fill: "#efe3cd", stroke: "#7d8f4d", "stroke-width": 4 }) + el("path", { d: blob([[X(50), 66], [X(130), 100], [X(184), 160], [X(190), 280], [X(192), 420], [X(184), 560], [X(150), 650], [X(70), 722], [X(110), 400]]), fill: "#d98e83", stroke: "#a3564c", "stroke-width": 2 }) + el("path", { d: blob([[X(50), 66], [X(130), 100], [X(184), 160], [X(190), 280], [X(192), 420], [X(184), 560], [X(150), 650], [X(70), 722], [X(110), 400]]), fill: `url(#${G}mf)` }) + [150, 330, 530].map((y) => pin(X(y === 150 ? 190 : 200), y, y === 330 ? "#1d4ed8" : "#be123c", k * 10, -12)).join(""); }).join("");
    s += el("path", { d: blob(both([[380, 22], [430, 26], [474, 46], [466, 84], [420, 82], [380, 78]])), fill: `url(#${G}bl)`, stroke: "#a39668", "stroke-width": 2 });
    s += el("path", { d: blob(CAV), fill: `url(#${G}cv)`, stroke: "#8a4a3f", "stroke-width": 3 });
    return s + organs(G, f, t);
  }

  /* ---------- the frog on its back: pinning and cutting ---------- */
  function belly(f, t) {
    const G = S.id("g"), H = 720, so = f.skinOpen || 0, mo = f.muscleOpen || 0; let s = defs(G) + tray(G, H) + el("ellipse", { cx: CX + 5, cy: 312, rx: 104, ry: 210, fill: "#000", opacity: 0.18 });
    s += [1, -1].map((k) => el("ellipse", { cx: CX + k * 62, cy: 146, rx: 14, ry: 17, fill: "#8fa455", stroke: "#44552a", "stroke-width": 1.5 })).join("");
    s += limbs({ fill: `url(#${G}bl)`, flat: "#ede3c4", line: "#a39668", pose: "out" });
    if (f.pinned) s += fade(f.pinned, [[540, 204], [220, 204], [521, 662], [239, 662]].map(([x, y], i) => pin(x, y, i % 2 ? "#1d4ed8" : "#be123c", x > CX ? 10 : -10, -16)).join(""));
    s += el("path", { d: blob(BODY), fill: `url(#${G}bl)`, stroke: "#a39668", "stroke-width": 2 }) + el("path", { d: curve([[330, 168], [352, 128], [380, 112], [408, 128], [430, 168]]), fill: "none", stroke: "#cbbd92", "stroke-width": 2 });
    const L = [[380, 196], [380, 492]], edge = [[72, 212], [88, 260], [96, 320], [94, 390], [76, 450], [40, 490]];
    const opening = blob(both([[380, 196], [416, 200], [452, 216], [464, 262], [472, 320], [470, 390], [452, 446], [416, 484], [380, 494]]));
    if (so > 0.02) {
      s += el("path", { d: opening, fill: "#d98e83", stroke: "#a3564c", "stroke-width": 1.5 });
      if (mo < 0.98) {
        s += P("abmuscle", el("path", { d: blob(both([[380, 292], [430, 288], [468, 300], [471, 390], [452, 446], [416, 484], [380, 494]])), fill: "#e09a8e" }), el("path", { d: blob(both([[380, 292], [430, 288], [468, 300], [471, 390], [452, 446], [416, 484], [380, 494]])), fill: `url(#${G}mf)` }), [336, 382, 428].map((y) => el("path", { d: `M${CX - 58},${y} Q${CX},${y + 10} ${CX + 58},${y}`, stroke: "#f6ddd5", "stroke-width": 3, fill: "none" })).join(""));
        s += P("pectoral", [1, -1].map((k) => { const X = (v) => CX + k * v; return el("path", { d: blob([[X(4), 204], [X(36), 206], [X(70), 224], [X(82), 262], [X(56), 280], [X(24), 288], [X(4), 286]]), fill: "#cf7a6e", stroke: "#9c4a40", "stroke-width": 1.4 }) + [214, 232, 250, 268].map((y) => el("path", { d: `M${X(8)},${y + 6} Q${X(40)},${y + 2} ${X(72)},${(y + 250) / 2}`, stroke: "#f0c3ba", "stroke-width": 1.4, fill: "none" })).join(""); }).join(""));
        s += P("abvein", el("path", { d: `M${CX},290 L${CX},490`, stroke: "#fff", "stroke-opacity": 0, "stroke-width": 22 }), el("path", { d: curve([[380, 292], [383, 340], [378, 400], [381, 486]]), stroke: "#35578f", "stroke-width": 7, fill: "none", "stroke-linecap": "round" }), el("path", { d: curve([[380, 292], [383, 340], [378, 400], [381, 486]]), stroke: "#8fb0dd", "stroke-width": 2, fill: "none" }));
      }
      if (mo > 0.02) {
        const cav = blob(both([[380, 202], [414, 208], [446, 226], [456, 270], [462, 330], [458, 396], [440, 446], [410, 480], [380, 490]]));
        s += el("clipPath", { id: G + "cl" }, el("path", { d: cav })) + el("g", { opacity: n(Math.min(1, mo * 2) * 10) / 10 }, el("path", { d: cav, fill: `url(#${G}cv)`, stroke: "#8a4a3f", "stroke-width": 1.5 }) + el("g", { "clip-path": `url(#${G}cl)` }, el("g", { transform: "translate(380,177) scale(.43) translate(-380,-60)" }, organs(G, {}, t))));
        s += flaps(edge.map(([x, y]) => [x - 10, y + 2]), mo, 34, "#d98e83", "#a3564c");
      }
      s += flaps(edge, so, 50, "#f3e8d2", "#7d8f4d"); if (so > 0.9) s += [1, -1].map((k) => pin(CX + k * 132, 270, "#1d4ed8", k * 9, -14) + pin(CX + k * 134, 400, "#be123c", k * 9, -14)).join("");
    }
    const cut = (d) => el("path", { d, stroke: "#5f1d18", "stroke-width": 3.4, fill: "none", "stroke-linecap": "round" });
    if (so < 0.05) { if (f.skinMid) s += fade(f.skinMid, cut(`M${L[0]} L${L[1]}`)); if (f.skinSide) s += fade(f.skinSide, cut(SIDES)); }
    else if (mo < 0.05) { if (f.muscleCut) s += fade(f.muscleCut, cut(OFF)); if (f.boneCut) s += fade(f.boneCut, cut(CHEST)); }
    return s;
  }
  // a pair of flaps hinged at the flanks: t = 0 closed over the middle, 1 folded outward
  function flaps(edge, t, w, inner, line) { return [1, -1].map((k) => { const h = edge.map(([x, y]) => [CX + k * x, y]), e = edge.map(([x, y], i) => [CX + k * (x + lerp(-x, w * Math.sin(Math.PI * (i + 0.7) / (edge.length + 0.4)) + 10, t)), y]); return el("path", { d: curve(h) + " L" + curve(e.reverse()).slice(1) + " Z", fill: t > 0.45 ? inner : "#efe5c6", stroke: line, "stroke-width": 2 }); }).join(""); }
  const SIDES = "M380,204 L314,214 M380,204 L446,214 M380,482 L326,470 M380,482 L434,470", OFF = "M392,298 L394,340 L390,400 L392,476", CHEST = "M392,296 L390,250 L388,210";

  /* ---------- the heart, enlarged ---------- */
  function heartView(f) {
    const G = S.id("g"), H = 600, o = f.heartOpen || 0; let s = defs(G) + tray(G, H);
    const V = [[258, 300], [300, 262], [380, 252], [462, 262], [502, 300], [492, 380], [450, 460], [392, 528], [332, 470], [274, 388]], RA = [[238, 200], [272, 152], [336, 144], [382, 164], [388, 232], [350, 284], [282, 284], [240, 250]], LA = [[386, 170], [430, 146], [490, 156], [520, 200], [512, 252], [468, 286], [410, 282], [384, 230]];
    s += [1, -1].map((k) => tube([[CX + k * 4, 116], [CX + k * 36, 84], [CX + k * 92, 62], [CX + k * 142, 56]], 26, "#e0938a", "#8d3b36") + tube([[CX + k * 24, 98], [CX + k * 66, 98], [CX + k * 126, 104]], 15, "#e0938a", "#8d3b36")).join("");
    const cut = clamp(o * 1.3, 0, 1);
    s += P("ratrium", el("path", { d: blob(RA), fill: `url(#${G}at)`, stroke: "#481a24", "stroke-width": 2.5 }), fade(cut, el("path", { d: blob(RA.map(([x, y]) => [lerp(306, x, 0.86), lerp(210, y, 0.84)])), fill: "#7d92bd", stroke: "#efc7c5", "stroke-width": 3 }) + [0, 1, 2, 3].map((i) => el("path", { d: `M${262 + i * 22},${176 + 6 * (i % 2)} q8,26 2,54`, stroke: "#5b719e", "stroke-width": 3, fill: "none", opacity: 0.7 })).join("")));
    s += P("latrium", el("path", { d: blob(LA), fill: `url(#${G}at)`, stroke: "#481a24", "stroke-width": 2.5 }), fade(cut, el("path", { d: blob(LA.map(([x, y]) => [lerp(454, x, 0.85), lerp(212, y, 0.83)])), fill: "#d4605c", stroke: "#efc7c5", "stroke-width": 3 }) + [0, 1, 2].map((i) => el("path", { d: `M${428 + i * 24},${180 + 5 * (i % 2)} q7,24 1,48`, stroke: "#a83e3d", "stroke-width": 3, fill: "none", opacity: 0.7 })).join("")));
    const wall = V.map(([x, y]) => [lerp(380, x, 0.76), lerp(372, y, 0.76)]); let tr = "";
    for (let i = 0; i < 34; i++) { const a = 6.283 * i / 34, R = 0.93, q = [380 + 96 * Math.cos(a) * R, 372 + 108 * Math.sin(a) * R]; if (q[1] < 288) continue; const w = Math.max(0.35, 1 - Math.max(0, q[1] - 372) / 190), x = 380 + (q[0] - 380) * w + 4; tr += el("path", { d: `M${n(x)},${n(q[1])} L${n(lerp(x, 380, 0.34 + 0.16 * jit(i, 3)))},${n(lerp(q[1], 350, 0.34))}`, stroke: "#c4655d", "stroke-width": 7, "stroke-linecap": "round" }); }
    s += P("ventricle", el("path", { d: blob(V), fill: `url(#${G}ht)`, stroke: "#6a231f", "stroke-width": 3 }), fade(cut, `<linearGradient id="${G}mx" x1="0" x2="1"><stop offset="0" stop-color="#8a7fae"/><stop offset="1" stop-color="#c0626f"/></linearGradient>` + el("path", { d: blob(wall), fill: `url(#${G}mx)`, stroke: "#7f2d28", "stroke-width": 3 }) + tr + [[300, 298], [440, 298]].map(([x, y]) => el("path", { d: `M${x - 18},${y - 12} Q${x - 8},${y + 14} ${x},${y + 16} Q${x + 8},${y + 14} ${x + 18},${y - 12}`, fill: "#f7e3d6", stroke: "#a86a55", "stroke-width": 2 })).join("")), o < 0.4 ? gloss(420, 340, 14, 44, 20) : "");
    const co = [[340, 292], [352, 236], [370, 176], [380, 118]]; s += P("conus", tube(co, 46, "#e0938a", "#8d3b36"), fade(cut, el("path", { d: curve(co.map(([x, y], i) => [x, i ? y : y - 6])), stroke: "#b88a9d", "stroke-width": 30, fill: "none", "stroke-linecap": "round" }) + el("path", { d: curve([[330, 280], [360, 258], [342, 226], [376, 200], [358, 168], [390, 140], [378, 120]]), stroke: "#fbe9dc", "stroke-width": 6, fill: "none", "stroke-linecap": "round" })));
    return s;
  }

  const views = {
    external: { W: 760, H: 720, crop: [152, 456], draw: external, aria: "The frog seen from above in a dissection tray, head at the top, with an enlarged eye" },
    mouth: { W: 760, H: 620, crop: [152, 456], draw: mouth, aria: "The frog's head seen from the front, with the mouth" },
    belly: { W: 760, H: 720, crop: [152, 456], draw: belly, aria: "The frog on its back in the tray, head at the top" },
    torso: { W: 760, H: 760, crop: [152, 456], draw: torso, aria: "The opened body cavity seen from the belly side, head end at the top" },
    heart: { W: 760, H: 600, crop: [152, 456], draw: heartView, aria: "The heart, enlarged, seen from the belly side" }
  };

  /* ---------- measuring benches ---------- */
  const still = (mount, svg, cap) => { mount.innerHTML = `<div class="scn-stage">${svg}</div><div class="note scn-cap">${cap}</div>`; };
  const wood = (W, H) => el("rect", { width: W, height: H, fill: "#e7e2d5" }) + el("rect", { y: H - 112, width: W, height: 112, fill: "#38474c" }) + el("rect", { y: H - 112, width: W, height: 3, fill: "#6b7a7f" });
  // frog lying along the ruler: snout at x0, vent at x0 + len
  const frogAlong = (G, x0, y, len) => { const k = len / 414; return el("g", { transform: `translate(${n(x0)},${y}) scale(${n(k * 1000) / 1000}) rotate(-90) translate(${-CX},-92)` }, dorsalFrog(G)); };
  function rulerScene(mount, r, t, label) {
    const W = 640, H = 330, G = S.id("g"), u = 29, X0 = 26, zero = r.hidden === "zero" ? 1 : 0, x = X0 + zero * u, end = X0 + r.value * u, ry = 226; let s = defs(G) + el("rect", { width: W, height: H, fill: "#dfe7ea" }) + el("rect", { x: 8, y: 40, width: W - 16, height: 270, rx: 14, fill: "#5a7584", stroke: "#b9c4c9", "stroke-width": 6 });
    if (r.what === "svl") s += frogAlong(G, x, 136, end - x);
    else if (r.what === "limb") { const L = end - x, y = 158, q = (a) => x + L * a; s += foot([q(0.72), y], [[q(0.9), y - 30], [q(0.96), y - 17], [q(1), y], [q(0.96), y + 16], [q(0.89), y + 28]], true, "#8ba053", "#44552a") + el("path", { d: taper([[q(0.04), y], [q(0.16), y], [q(0.34), y]], [44, 58, 26]), fill: `url(#${G}sk)`, stroke: "#44552a", "stroke-width": 1.8 }) + el("path", { d: taper([[q(0.33), y], [q(0.44), y], [q(0.6), y]], [28, 40, 18]), fill: `url(#${G}sk)`, stroke: "#44552a", "stroke-width": 1.8 }) + el("path", { d: taper([[q(0.59), y], [q(0.66), y], [q(0.74), y]], [17, 17, 15]), fill: `url(#${G}sk)`, stroke: "#44552a", "stroke-width": 1.8 }) + [0.14, 0.24, 0.42, 0.52].map((a) => el("ellipse", { cx: n(q(a)), cy: y - 2, rx: 6, ry: 12, fill: "#47522a", stroke: "#c6cf92", "stroke-width": 1.4 })).join(""); }
    else { const p = [], N = 40, coil = r.hidden === "coil"; for (let i = 0; i <= N; i++) { const a = i / N; let px = lerp(x + 7, end - 7, a), py = 170 + 4 * Math.sin(a * 9); if (coil && a > 0.3 && a < 0.72) { const b = (a - 0.3) / 0.42 * 4 * Math.PI; px += 22 * Math.sin(b); py -= 26 * (1 - Math.cos(b)); } p.push([px, py]); } s += tube(p, 14, "#e9b6a2", "#a3654f"); }
    s += el("rect", { x: X0 - 12, y: ry, width: u * 20 + 26, height: 56, rx: 4, fill: "#f8eec2", stroke: "#a58d3c", "stroke-width": 1.4 }); for (let i = 0; i <= 200; i++) { const xx = X0 + i * u / 10; s += el("line", { x1: n(xx), y1: ry, x2: n(xx), y2: ry + (i % 10 ? (i % 5 ? 8 : 13) : 20), stroke: INK, "stroke-width": i % 10 ? 0.7 : 1.3 }); if (i % 10 === 0) s += S.text(xx, ry + 35, i / 10, { fill: INK, "font-size": 13, "font-weight": 700 }); } s += S.text(X0 + 20 * u - 2, ry + 50, "cm", { fill: INK, "font-size": 12, "text-anchor": "end" });
    s += [x, end].map((v) => el("line", { x1: n(v), y1: 66, x2: n(v), y2: ry, stroke: "#fff", "stroke-width": 1.6, "stroke-dasharray": "5 4" })).join("") + S.text(18, 27, label, { "text-anchor": "start", fill: INK, "font-size": 16, "font-weight": 700 }) + S.readout(490, 48, "RULER READING", r.value.toFixed(1) + " cm", { w: 132 });
    still(mount, S.svg(W, H, s, `${label} against a centimeter ruler. The far end reads ${r.value.toFixed(1)} centimeters`, { max: 820 }), "The reading is taken at the far end of the object. Check where the object starts and whether it lies straight.");
  }
  function balanceScene(mount, r, t, label) {
    const W = 640, H = 330, G = S.id("g"), cx = 320, py = 196; let s = defs(G) + wood(W, H);
    s += el("ellipse", { cx, cy: 300, rx: 190, ry: 12, fill: "#000", opacity: 0.3 }) + el("path", { d: `M${cx - 160},296 L${cx - 140},222 L${cx + 140},222 L${cx + 160},296 Z`, fill: "#dfe4e6", stroke: "#8b979b", "stroke-width": 2 }) + el("rect", { x: cx - 74, y: 238, width: 148, height: 42, rx: 6, fill: "#141a1c" }) + S.mono(cx + 62, 268, r.value.toFixed(2) + " g", { "text-anchor": "end", "font-size": 25, fill: "#7ee8d4" });
    s += el("rect", { x: cx - 16, y: py + 8, width: 32, height: 18, fill: "#aab4b8" }) + el("ellipse", { cx, cy: py + 8, rx: 112, ry: 13, fill: "#c9d0d3", stroke: "#7f8b8f", "stroke-width": 1.6 });
    const zeroed = r.hidden !== "boat"; s += el("circle", { cx: cx + 102, cy: 259, r: 6, fill: zeroed ? "#4ade80" : "#4a5558" }) + S.text(cx + 102, 280, "ZEROED", { "font-size": 10, fill: INK, "font-weight": 700 });
    s += el("path", { d: `M${cx - 92},${py - 16} L${cx + 92},${py - 16} L${cx + 74},${py + 6} L${cx - 74},${py + 6} Z`, fill: "#fff", stroke: "#a9b2b5", "stroke-width": 1.6 });
    if (r.hidden === "wet") s += el("ellipse", { cx, cy: py + 1, rx: 66, ry: 6, fill: "#8fc7dd", opacity: 0.85 }) + [-46, -20, 30, 52].map((d, i) => el("path", { d: `M${cx + d},${py - 26 + 4 * i} q-5,8 0,11 q5,-3 0,-11 Z`, fill: "#8fc7dd", stroke: "#5b9ab3", "stroke-width": 1 })).join("");
    if (r.what === "mass") s += el("g", { transform: `translate(${cx - 100},${py - 62}) scale(.48) rotate(-90) translate(-380,-92)` }, dorsalFrog(G));
    if (r.what === "liver") s += el("g", { transform: `translate(${cx},${py - 52}) scale(.55)` }, [[[-70, -30], [-20, -46], [6, -10], [-2, 44], [-40, 74], [-80, 40]], [[14, -8], [60, -26], [98, 10], [90, 60], [44, 80], [10, 48]], [[-16, -56], [22, -66], [54, -44], [36, -16], [0, -14]]].map((p) => el("path", { d: blob(p), fill: `url(#${G}lv)`, stroke: "#46170f", "stroke-width": 3 })).join(""));
    if (r.what === "fat") { const k = clamp(0.45 + 0.5 * (t.fat / t.mass * 100), 0.55, 1.25); s += [1, -1].map((q) => [[-14, -52], [8, -60], [28, -46], [36, -26]].map(([x, y]) => el("path", { d: taper([[cx + q * 24, py - 10], [cx + q * (24 + x * 0.5 + 6), py - 12 + y * 0.5], [cx + q * (30 + x), py - 10 + y * k]], [7, 10 * k, 11 * k]), fill: "#f1b73d", stroke: "#b57a17", "stroke-width": 1.4 })).join("")).join(""); }
    if (r.what === "food") for (let i = 0; i < 16; i++) { const x = cx - 46 + 92 * jit(i, 4), y = py - 14 - 16 * jit(i, 5); s += el("ellipse", { cx: n(x), cy: n(y), rx: 9, ry: 5, fill: i % 3 ? "#4a3a2a" : "#7a6a3a", stroke: "#2a2016", "stroke-width": 1, transform: `rotate(${n(180 * jit(i, 6))} ${n(x)} ${n(y)})` }) + (i % 4 === 0 ? el("path", { d: `M${n(x)},${n(y)} l10,-7 M${n(x)},${n(y)} l-9,-8`, stroke: "#2a2016", "stroke-width": 1.2 }) : ""); }
    s += S.text(18, 28, label + " on the balance", { "text-anchor": "start", fill: INK, "font-size": 16, "font-weight": 700 });
    still(mount, S.svg(W, H, s, `${label} on a digital balance reading ${r.value.toFixed(2)} grams`, { max: 820 }), "Before you trust a mass, check that the balance was zeroed with the weigh boat on it and that the sample was blotted dry.");
  }
  function collectionScene(mount, r, M) {
    const W = 640, H = 350, G = S.id("g"), u = 26, len = r.svl * u; let s = defs(G) + el("rect", { width: W, height: H, fill: "#dfe7ea" }) + el("rect", { x: 10, y: 44, width: 374, height: 292, rx: 14, fill: "#5a7584", stroke: "#b9c4c9", "stroke-width": 6 });
    for (let i = 0; i <= 13; i++) s += el("line", { x1: 26 + i * u, y1: 60, x2: 26 + i * u, y2: 306, stroke: "#fff", "stroke-width": i % 5 ? 0.5 : 1.2, opacity: 0.4 }) + (i % 5 === 0 ? S.text(26 + i * u, 323, i + " cm", { "font-size": 12 }) : "");
    s += frogAlong(G, 26, 184, len) + S.text(18, 28, `${M.SEXES[r.sex].label}, ${M.SEASONS[r.season].short.toLowerCase()}`, { "text-anchor": "start", fill: INK, "font-size": 16, "font-weight": 700 });
    [["BODY LENGTH", r.svl.toFixed(1) + " cm"], ["BODY MASS", r.mass.toFixed(2) + " g"], ["SMALL INTESTINE", r.gut.toFixed(1) + " cm"], ["HIND LIMB", r.limb.toFixed(1) + " cm"], ["LIVER", r.liver.toFixed(2) + " g"], ["FAT BODIES", r.fat.toFixed(2) + " g"], ["STOMACH CONTENTS", r.food.toFixed(2) + " g"]].forEach(([a, b], i) => (s += S.readout(400, 44 + i * 42, a, b, { w: 226, color: i < 2 ? "#e8efee" : i === 5 ? "#fde68a" : "#7ee8d4" })));
    still(mount, S.svg(W, H, s, `One frog from the modeled class collection: ${r.svl} centimeters long, ${r.mass} grams`, { max: 820 }), "One frog from the modeled class collection. The table lists every frog you measured.");
  }

  /* ---------- concept figures ---------- */
  function directions(mount) {
    const W = 720, H = 400, G = S.id("g"); let s = defs(G) + el("rect", { width: W, height: H, fill: "#fbfaf5" });
    const T = (x, y, t, o) => S.text(x, y, t, Object.assign({ fill: INK, "font-size": 14, "font-weight": 700 }, o));
    const put = (x, inner) => el("g", { transform: `translate(${x},34) scale(.46) translate(-380,-70)` }, inner);
    s += put(190, dorsalFrog(G)) + put(530, [1, -1].map((k) => el("ellipse", { cx: CX + k * 62, cy: 146, rx: 14, ry: 17, fill: "#8fa455", stroke: "#44552a", "stroke-width": 1.5 })).join("") + limbs({ fill: `url(#${G}bl)`, flat: "#ede3c4", line: "#a39668", pose: "out" }) + el("path", { d: blob(BODY), fill: `url(#${G}bl)`, stroke: "#a39668", "stroke-width": 2 }));
    s += T(190, 24, "Dorsal view (back)") + T(530, 24, "Ventral view (belly)") + el("line", { x1: 360, y1: 14, x2: 360, y2: H - 14, stroke: "#d9d5c8", "stroke-width": 1.5 });
    [[190, "Left", "Right"], [530, "Right", "Left"]].forEach(([x, a, b]) => { s += T(x - 118, 145, "Frog's", { fill: "#0f766e" }) + T(x - 118, 162, a, { fill: "#0f766e", "font-size": 16 }) + T(x + 118, 145, "Frog's", { fill: "#b45309" }) + T(x + 118, 162, b, { fill: "#b45309", "font-size": 16 }); });
    s += T(190, 372, "Anterior: toward the head.  Posterior: toward the tail end.", { "font-size": 11.5, "font-weight": 600 }) + T(530, 372, "Medial: toward the midline.  Lateral: toward the side.", { "font-size": 11.5, "font-weight": 600 });
    S.figure(mount, S.svg(W, H, s, "Two frogs, one seen from the back and one from the belly, showing that the frog's left and right change places on the page when it lies on its back", { max: 860 }), "Left and right always belong to the frog. When the frog lies on its back with its head at the top, its left side is on the right side of your screen.");
  }
  function breathing(mount) {
    const W = 720, H = 300, INKB = "#1d4ed8"; let s = `<defs><marker id="dxar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${INKB}"/></marker></defs>` + el("rect", { width: W, height: H, fill: "#fbfaf5" });
    const T = (x, y, t, o) => S.text(x, y, t, Object.assign({ fill: INK, "font-size": 13.5, "font-weight": 600 }, o)), ar = (d) => el("path", { d, stroke: INKB, "stroke-width": 4, fill: "none", "marker-end": "url(#dxar)" });
    s += T(180, 26, "Frog: air is pushed in", { "font-size": 16, "font-weight": 700 }) + T(540, 26, "Human: air is pulled in", { "font-size": 16, "font-weight": 700 }) + el("line", { x1: 360, y1: 14, x2: 360, y2: H - 14, stroke: "#d9d5c8", "stroke-width": 1.5 });
    // frog, side view: mouth floor and lung
    s += el("path", { d: blob([[46, 130], [70, 98], [120, 84], [190, 92], [270, 120], [318, 160], [300, 200], [220, 212], [130, 206], [74, 182], [50, 158]]), fill: "#a9b86a", stroke: "#44552a", "stroke-width": 2 }) + el("path", { d: blob([[56, 142], [90, 130], [136, 134], [146, 152], [120, 178], [80, 172]]), fill: "#f7c6bd", stroke: "#a85c55", "stroke-width": 1.6 }) + el("path", { d: blob([[170, 140], [210, 132], [256, 146], [262, 168], [220, 180], [176, 168]]), fill: "#de8f89", stroke: "#96504b", "stroke-width": 1.6 }) + el("path", { d: "M144,150 L172,152", stroke: "#a85c55", "stroke-width": 8 }) + el("circle", { cx: 104, cy: 92, r: 13, fill: "#d9a93a", stroke: "#44552a", "stroke-width": 2 }) + el("circle", { cx: 104, cy: 92, r: 5, fill: "#15191a" });
    s += ar("M100,234 L100,186") + ar("M126,150 L200,154") + T(112, 252, "Mouth floor lifts") + T(212, 122, "Lung", { fill: INK }) + T(180, 280, "Moist skin also trades gases with air or water.");
    // human chest
    s += el("path", { d: blob([[470, 70], [510, 56], [570, 56], [610, 70], [632, 130], [628, 214], [580, 236], [500, 236], [452, 214], [448, 130]]), fill: "#f3dccb", stroke: "#b58a6d", "stroke-width": 2 }) + [[-1], [1]].map(([k]) => el("path", { d: blob([[540 + k * 14, 94], [540 + k * 34, 82], [540 + k * 62, 112], [540 + k * 72, 164], [540 + k * 62, 194], [540 + k * 18, 186]]), fill: "#de8f89", stroke: "#96504b", "stroke-width": 1.6 })).join("") + el("path", { d: "M540,40 L540,100 M540,100 L520,116 M540,100 L560,116", stroke: "#8fb0c4", "stroke-width": 8, fill: "none" }) + el("path", { d: "M458,206 Q540,176 622,206", stroke: "#b4443c", "stroke-width": 7, fill: "none" }) + ar("M540,200 L540,228") + ar("M560,38 L560,84");
    s += T(540, 258, "Diaphragm moves down and ribs lift.") + T(540, 280, "The chest gets larger, so air flows in.");
    S.figure(mount, S.svg(W, H, s, "A frog pushes air into its lungs by lifting the floor of its mouth. A human pulls air in by lowering the diaphragm", { max: 860 }), "A frog has no diaphragm and no rib cage around its lungs. It gulps air into its mouth and pushes it down.");
  }
  const places = { SIDES, OFF, CHEST };
  return { views, places, rulerScene, balanceScene, collectionScene, directions, breathing };
})();
