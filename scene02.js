/* scene02.js: all the art for Lab 02. A modeled sheep heart drawn in code: front, back, opened right side, opened left side and a
   blood-flow diagram, plus the measuring benches and the concept figures. Original artwork by Mr C's Science. */
const Scene02 = (() => {
  const S = Scene, { el, n, jit, mix, clamp, lerp } = S, INK = "#1d2a2e", CX = 380;
  const P = (id, ...inner) => el("g", { "data-p": id }, inner.join(""));
  const fade = (o, inner) => (o <= 0.01 ? "" : el("g", o >= 0.99 ? {} : { opacity: n(o * 10) / 10 }, inner));

  /* ---------- shape helpers ---------- */
  const seg = (a, b, c, e) => ` C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)},${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`;
  function blob(p) { const N = p.length, q = (i) => p[(i + N) % N]; let d = `M${n(p[0][0])},${n(p[0][1])}`; for (let i = 0; i < N; i++) d += seg(q(i - 1), q(i), q(i + 1), q(i + 2)); return d + " Z"; }
  function curve(p) { let d = `M${n(p[0][0])},${n(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) d += seg(p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]); return d; }
  const mir = (p) => p.map(([x, y]) => [2 * CX - x, y]);
  const line = (d, w, c, o) => el("path", Object.assign({ d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, o));
  const tube = (p, w, c, dark, cap) => { const d = curve(p), k = { "stroke-linecap": cap || "round" }; return line(d, w + 3, dark, k) + line(d, w, c, k) + line(d, w * 0.2, "#fff", { opacity: 0.32, transform: `translate(${n(-w * 0.2)},0)`, "stroke-linecap": cap || "round" }); };
  // the cut end of a vessel: wall ring and dark opening. wall is in drawing units
  const ring = (x, y, rx, ry, wall, c, dark, rot) => el("g", rot ? { transform: `rotate(${rot} ${x} ${y})` } : {}, el("ellipse", { cx: x, cy: y, rx, ry, fill: c, stroke: dark, "stroke-width": 1.8 }) + el("ellipse", { cx: x, cy: y, rx: rx - wall, ry: ry - wall * 0.72, fill: "#4a2426", stroke: dark, "stroke-width": 1.2 }));
  const gloss = (cx, cy, rx, ry, rot) => el("ellipse", { cx, cy, rx, ry, fill: "#fff", opacity: 0.17, transform: `rotate(${rot || 0} ${cx} ${cy})`, "pointer-events": "none" });
  const hit = (d, w) => el("path", { d, fill: "none", stroke: "#fff", "stroke-opacity": 0, "stroke-width": w || 16, "pointer-events": "stroke" });
  const grad = (id, a, b, c) => `<radialGradient id="${id}" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  function defs(G) {
    return el("defs", {}, grad(G + "v", "#cb8069", "#ab5744", "#7f392d") + grad(G + "r", "#d48d76", "#b86650", "#8d4535") + grad(G + "a", "#a5625a", "#844541", "#5e2d2b") + grad(G + "in", "#c98a80", "#ad665e", "#86463f") + grad(G + "at", "#cfa199", "#b27a73", "#8b5650") + grad(G + "pm", "#dc9284", "#bb6455", "#8c4237") +
      `<linearGradient id="${G}wx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7584"/><stop offset="1" stop-color="#48616f"/></linearGradient><linearGradient id="${G}cp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c06e58"/><stop offset=".45" stop-color="#bd6b55"/><stop offset="1" stop-color="#bd6b55" stop-opacity="0"/></linearGradient>`);
  }
  const tray = (G, H) => el("rect", { x: 152, y: 6, width: 456, height: H - 12, rx: 20, fill: "#b9c4c9", stroke: "#8b999f", "stroke-width": 1.5 }) + el("rect", { x: 161, y: 15, width: 438, height: H - 30, rx: 13, fill: `url(#${G}wx)`, stroke: "#3c525e", "stroke-width": 1.5 });
  const pin = (x, y, dx, dy, c) => el("line", { x1: x, y1: y, x2: x + dx, y2: y + dy, stroke: "#dfe6e9", "stroke-width": 2.2 }) + el("circle", { cx: x + dx, cy: y + dy, r: 5.5, fill: c || "#be123c", stroke: "#fff", "stroke-width": 0.8 });
  const AO = ["#efcfb6", "#a4705a"], PT = ["#e5b3a2", "#96594c"], VN = ["#bd9ba6", "#765561"], ART = "#b3282d", VEIN = "#4b6791", FAT = ["#f5e6b6", "#c4a35a"], DK = "#5b231b";
  // lobes of fat along a path of points
  const fatty = (p, r) => p.map(([x, y], i) => el("ellipse", { cx: x, cy: y, rx: n(r * (0.85 + 0.4 * jit(i, 2))), ry: n(r * (0.6 + 0.3 * jit(i, 5))), fill: FAT[0], stroke: FAT[1], "stroke-width": 1.1, transform: `rotate(${n(60 * jit(i, 7) - 30)} ${x} ${y})` })).join("");
  const along = (p, k) => { const out = []; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < k; j++) out.push([n(lerp(p[i][0], p[i + 1][0], j / k)), n(lerp(p[i][1], p[i + 1][1], j / k))]); return out.concat([p.at(-1)]); };
  const fibers = (list) => list.map((p) => line(curve(p), 1.3, "#6e2c22", { opacity: 0.28 })).join("");

  /* ---------- the outside, from the front. The heart's left is on the viewer's right ---------- */
  const VM = [[246, 296], [290, 264], [380, 256], [470, 262], [516, 296], [526, 360], [510, 440], [476, 530], [434, 604], [406, 630], [376, 612], [330, 540], [282, 456], [250, 374]];
  const GRV = [[474, 270], [446, 350], [400, 440], [344, 548]];
  const RVB = [[246, 296], [290, 264], [380, 256], [474, 266], [446, 350], [400, 440], [346, 552], [328, 536], [282, 456], [250, 374]];
  const RAU = [[230, 268], [216, 222], [236, 180], [280, 160], [326, 176], [350, 214], [342, 254], [310, 262], [288, 286], [252, 284]], LAU = [[478, 268], [494, 218], [528, 200], [560, 222], [568, 264], [552, 304], [524, 300], [510, 322], [486, 304]];
  const TRUNK = [[417, 296], [424, 246], [446, 186], [478, 128]], AORT = [[376, 290], [364, 210], [366, 150], [398, 96]];
  function vesselsFront() {
    return P("svc", tube([[284, 236], [274, 170], [264, 88]], 44, VN[0], VN[1], "butt"), ring(263.5, 86, 23, 10, 2.5, VN[0], VN[1], 6)) +
      P("brachio", tube([[360, 170], [340, 120], [334, 74]], 30, AO[0], AO[1], "butt"), ring(334, 72, 16.5, 7, 4, AO[0], AO[1], 6)) +
      P("aorta", tube(AORT, 58, AO[0], AO[1], "butt"), ring(399, 94, 30.5, 14, 8, AO[0], AO[1], 31));
  }
  function frontHeart(G, o) {
    o = o || {}; let s = vesselsFront();
    s += P("lauricle", el("path", { d: blob(LAU), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }), [[506, 250], [526, 232], [544, 252]].map(([x, y]) => line(`M${x},${y} q8,18 0,34`, 1.6, "#4a2222", { opacity: 0.5 })).join(""), gloss(530, 226, 16, 6, 12));
    s += P("lventricle", el("path", { d: blob(VM), fill: `url(#${G}v)`, stroke: DK, "stroke-width": 2.4 }), fibers([[[490, 320], [482, 400], [440, 500]], [[508, 330], [500, 420], [452, 540]], [[466, 340], [450, 420], [404, 520]]]), gloss(486, 380, 9, 46, 12));
    s += P("apex", el("path", { d: "M398,540 Q372,566 366,592 Q384,628 406,630 Q430,622 446,584 Q424,552 398,540 Z", fill: "#8d4032", "fill-opacity": 0.38 }), line("M412,574 q14,14 2,30 q-10,8 -16,-2", 1.5, DK, { opacity: 0.55 }));
    s += P("rventricle", el("path", { d: blob(RVB), fill: `url(#${G}r)`, stroke: DK, "stroke-width": 1.6 }), fibers([[[280, 330], [300, 410], [344, 500]], [[320, 330], [336, 400], [364, 470]], [[364, 336], [376, 390], [388, 420]]]), gloss(286, 370, 10, 44, -14));
    s += P("fat", fatty(along([[258, 288], [300, 282], [352, 276], [388, 284]], 4).concat(along([[448, 280], [484, 290], [512, 306]], 3)), 12));
    s += P("groove", line(curve(GRV), 23, "#86402f"), line(curve(GRV), 19, "#dcbf86"), fatty(along(GRV, 4).filter((q, i) => i % 3 !== 1), 7.5));
    const g2 = GRV.map(([x, y]) => [x - 4, y]), br = [[[446, 336], [470, 372], [476, 420]], [[424, 384], [452, 430], [452, 478]], [[392, 446], [420, 490], [420, 526]], [[436, 356], [404, 366], [378, 396]], [[404, 424], [372, 432], [350, 456]]];
    s += P("coronary", br.map((q) => hit(curve(q), 13)).join(""), line(curve(GRV.map(([x, y]) => [x + 5, y])), 3.6, VEIN), line(curve(g2), 5, ART), br.map((q) => line(curve(q), 3, ART)).join(""));
    s += P("ptrunk", tube(TRUNK, 60, PT[0], PT[1], "butt"), ring(479, 126, 31.5, 14, 4.5, PT[0], PT[1], 29)) + P("rventricle", el("path", { d: "M376,300 Q384,268 414,270 Q444,272 452,296 L440,336 L400,356 L370,330 Z", fill: `url(#${G}cp)` }), line("M377,298 Q386,268 414,270 Q442,272 451,292", 1.8, DK));
    s += P("rauricle", el("path", { d: blob(RAU), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }), [[250, 206], [276, 190], [302, 200], [322, 218]].map(([x, y]) => line(`M${x},${y} q8,22 0,42`, 1.6, "#4a2222", { opacity: 0.5 })).join(""), gloss(268, 184, 22, 7, -14));
    return s;
  }
  const SAC = [[224, 262], [222, 206], [262, 160], [330, 144], [420, 150], [500, 160], [566, 200], [580, 270], [552, 400], [510, 520], [452, 624], [406, 652], [362, 628], [302, 530], [252, 430], [228, 340]];
  function front(f) {
    const G = S.id("h"), o = f.sacOff || 0; let s = defs(G) + tray(G, 700) + el("ellipse", { cx: 396, cy: 420, rx: 152, ry: 218, fill: "#000", opacity: 0.16 }) + frontHeart(G);
    if (o < 0.98) { const side = (k) => { const id = G + (k < 0 ? "cl" : "cr"); return el("clipPath", { id }, el("rect", { x: k < 0 ? 150 : 392, y: 100, width: k < 0 ? 242 : 230, height: 580 })) + el("g", { transform: `translate(${n(k * 70 * o)},0)`, opacity: n((1 - o) * 10) / 10 }, el("g", { "clip-path": `url(#${id})` }, el("path", { d: blob(SAC), fill: "#f0ece3", "fill-opacity": 0.72, stroke: "#c9bfae", "stroke-width": 2.5 }) + [[250, 300], [286, 460], [360, 580], [470, 520], [530, 360], [330, 220]].map(([x, y], i) => line(`M${x},${y} q${14 - 5 * i},30 6,64`, 1.6, "#fff", { opacity: 0.7 })).join("") + fatty([[300, 176], [330, 166], [452, 176], [540, 214], [560, 250], [270, 500]], 13))); }; s += side(-1) + side(1); }
    return s;
  }

  /* ---------- the outside, from the back. The heart's left is on the viewer's left ---------- */
  const PG = [[450, 330], [452, 410], [434, 490], [412, 560]], VB = mir(VM);
  function rod(o, a, b, c) { // a: handle, b: opening, c: where the tip ends inside
    if (o <= 0.01) return ""; const k = clamp(o * 1.6 - 0.6, 0, 1), t = [lerp(b[0], c[0], k), lerp(b[1], c[1], k)], q = clamp(o * 2.2, 0, 1), h = [lerp(a[0] + (a[0] - b[0]), a[0], q), lerp(a[1] + (a[1] - b[1]), a[1], q)], e = [lerp(h[0], b[0], q), lerp(h[1], b[1], q)];
    return el("g", { "pointer-events": "none" }, line(`M${n(h[0])},${n(h[1])} L${n(e[0])},${n(e[1])}`, 7, "#6d787c") + line(`M${n(h[0])},${n(h[1])} L${n(e[0])},${n(e[1])}`, 3.4, "#dbe2e4") + (k > 0 ? line(`M${b[0]},${b[1]} L${n(t[0])},${n(t[1])}`, 4, "#fff", { "stroke-dasharray": "3 9" }) + el("circle", { cx: n(t[0]), cy: n(t[1]), r: 8, fill: "#fde68a", stroke: "#fff", "stroke-width": 2.5 }) : ""));
  }
  function backHeart(G) {
    let s = P("ptrunkend", tube([[312, 250], [294, 180], [284, 122]], 58, PT[0], PT[1], "butt"), ring(283, 118, 30.5, 19, 4, PT[0], PT[1], -8)) + P("aortaend", tube([[378, 250], [374, 170], [378, 108]], 60, AO[0], AO[1], "butt"), ring(378, 104, 31.5, 20, 9.5, AO[0], AO[1], 2));
    s += P("svc", tube([[482, 250], [488, 180], [494, 112]], 48, VN[0], VN[1], "butt"), ring(494, 108, 25.5, 16, 2.6, VN[0], VN[1], 4));
    const RVb = [[450, 280], [500, 272], [514, 300], [510, 374], [478, 456], [432, 536], [412, 560], [434, 490], [452, 410]];
    s += P("lventricle", el("path", { d: blob(VB), fill: `url(#${G}v)`, stroke: DK, "stroke-width": 2.4 }), fibers([[[270, 340], [282, 430], [330, 540]], [[310, 350], [320, 440], [356, 560]], [[360, 360], [370, 440], [384, 540]], [[404, 360], [410, 430], [402, 510]]]), gloss(272, 400, 9, 46, -14));
    s += P("rventricle", el("path", { d: blob(RVb), fill: `url(#${G}r)`, stroke: DK, "stroke-width": 1.4 }), fibers([[[486, 340], [474, 410], [440, 500]]]));
    s += P("pgroove", line(curve(PG), 20, "#86402f"), line(curve(PG), 16, "#dcbf86"), fatty(along(PG, 4).filter((q, i) => i % 2), 6.5), line(curve(PG), 4, ART), line(curve(PG.map(([x, y]) => [x + 7, y])), 3.4, VEIN));
    s += P("lauricle", el("path", { d: blob([[252, 226], [218, 236], [198, 264], [206, 298], [236, 316], [270, 300]]), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }));
    s += P("latrium", el("path", { d: blob([[236, 282], [244, 220], [296, 186], [370, 180], [430, 202], [448, 260], [430, 312], [350, 326], [274, 320]]), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }), gloss(320, 288, 44, 9, 3));
    s += P("ivc", tube([[500, 290], [530, 316], [548, 332]], 44, VN[0], VN[1], "butt"), ring(549, 333, 15, 23.5, 2.6, VN[0], VN[1], 42));
    s += P("ratrium", el("path", { d: blob([[434, 226], [464, 188], [518, 188], [550, 222], [554, 276], [520, 326], [474, 334], [440, 296]]), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }), gloss(474, 214, 8, 20, 14));
    s += P("fatb", fatty(along([[244, 324], [300, 338], [380, 344], [452, 344], [506, 340]], 4), 11));
    s += P("csinus", tube([[262, 326], [320, 338], [390, 342], [462, 334]], 15, "#7c93b4", "#465a7c"));
    s += P("pveins", [[284, 236, -14], [344, 220, 0], [402, 238, 12]].map(([x, y, r]) => el("ellipse", { cx: x, cy: y + 5, rx: 26, ry: 21, fill: VN[0], stroke: VN[1], "stroke-width": 1.6 }) + ring(x, y, 22, 16, 2.6, "#d3b4bb", VN[1], r)).join(""));
    return s;
  }
  function back(f) {
    const G = S.id("h"); return defs(G) + tray(G, 700) + el("ellipse", { cx: 368, cy: 420, rx: 150, ry: 216, fill: "#000", opacity: 0.16 }) + backHeart(G) + rod(f.probeSvc || 0, [520, 34], [494, 108], [490, 272]) + rod(f.probePv || 0, [206, 150], [284, 236], [336, 286]) + rod(f.probeAo || 0, [396, 28], [378, 104], [322, 452]);
  }

  /* ---------- opened hearts: drawn at outside scale, then enlarged ---------- */
  const K = 1.16, big = (inner) => el("g", { transform: `translate(${n(386 - 386 * K)},${n(350 - 350 * K)}) scale(${K})` }, inner), at = (x, y) => [n(386 + (x - 386) * K), n(350 + (y - 350) * K)];
  const bigD = (p) => "M" + p.map(([x, y]) => at(x, y).join(",")).join(" L");
  const cutLine = (d, o) => (o <= 0.01 ? "" : line(d, 6, "#3c1512", { pathLength: 100, "stroke-dasharray": `${n(100 * o)} 200`, "stroke-linecap": "butt" }) + line(d, 1.6, "#f1c8b8", { pathLength: 100, "stroke-dasharray": `${n(100 * o)} 200`, "stroke-linecap": "butt" }));
  const xOn = (p, y) => { for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const a = p[i - 1], b = p[i]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1)); } return p.at(-1)[0]; };
  // open a window from a cut line (points from top to bottom)
  const openUp = (W, cut, o) => W.map(([x, y]) => [lerp(xOn(cut, y), x, o), y]);
  const grow = (p, c, k) => p.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
  const flap = (p) => el("path", { d: blob(p), fill: "#f6e6d6", stroke: "#a9826c", "stroke-width": 1.5 });
  // cusps of a semilunar valve: three pockets in a row
  const cusps = (x, y, w, rot) => el("g", { transform: `translate(${x},${y}) rotate(${rot || 0})` }, el("rect", { x: -1.6 * w, y: -4, width: 3.2 * w, height: w * 0.95, fill: "#fff", "fill-opacity": 0 }) + [-1, 0, 1].map((i) => el("path", { d: `M${n((i - 0.48) * w)},0 Q${n((i - 0.46) * w)},${n(w * 0.95)} ${n(i * w)},${n(w * 0.98)} Q${n((i + 0.46) * w)},${n(w * 0.95)} ${n((i + 0.48) * w)},0 Q${n(i * w)},${n(w * 0.34)} ${n((i - 0.48) * w)},0 Z`, fill: "#fbeee0", stroke: "#9a6f5a", "stroke-width": 1.5 }) + line(`M${n((i - 0.3) * w)},${n(w * 0.45)} Q${n(i * w)},${n(w * 0.75)} ${n((i + 0.3) * w)},${n(w * 0.45)}`, 1, "#c79c85")).join(""));
  // a cone of muscle from its base on the wall (b) to its tip (t)
  const cone = (G, b, t, w) => el("path", { d: `M${b[0] - w},${b[1]} C${b[0] - w * 0.8},${lerp(b[1], t[1], 0.5)} ${t[0] - w * 0.45},${t[1] + 8} ${t[0]},${t[1]} C${t[0] + w * 0.45},${t[1] + 8} ${b[0] + w * 0.8},${lerp(b[1], t[1], 0.5)} ${b[0] + w},${b[1]} Q${b[0]},${b[1] + w * 0.7} ${b[0] - w},${b[1]} Z`, fill: `url(#${G}pm)`, stroke: "#6a2b22", "stroke-width": 1.6 }) + line(`M${b[0]},${b[1] - 2} L${n(lerp(b[0], t[0], 0.7))},${n(lerp(b[1], t[1], 0.7))}`, 1.2, "#6a2b22", { opacity: 0.4 });
  const cords = (list) => list.map((c) => hit(`M${c[0]},${c[1]} L${c[2]},${c[3]}`, 7)).join("") + list.map((c) => line(`M${c[0]},${c[1]} Q${n((c[0] + c[2]) / 2 + 2)},${n((c[1] + c[3]) / 2)} ${c[2]},${c[3]}`, 3, "#8a5f4c") + line(`M${c[0]},${c[1]} Q${n((c[0] + c[2]) / 2 + 2)},${n((c[1] + c[3]) / 2)} ${c[2]},${c[3]}`, 1.7, "#fff7ea")).join("");
  const ridges = (list, c) => list.map((p) => line(curve(p), 4, c, { opacity: 0.55 })).join("");

  /* right side: cut from the pulmonary trunk down the wall of the right ventricle */
  const RCUT = [[466, 152], [434, 214], [416, 290], [396, 350], [364, 420], [330, 490]], RIN = [[290, 298], [340, 290], [386, 284], [406, 260], [440, 270], [426, 306], [408, 350], [376, 416], [340, 488], [322, 502], [304, 470], [280, 412], [266, 356], [270, 318]], RATC = [[290, 176], [282, 220], [276, 276]], RATW = [[244, 246], [240, 212], [260, 186], [298, 180], [326, 200], [332, 236], [314, 256], [286, 270], [258, 266]];
  function right(f) {
    const G = S.id("h"), c = f.rvCut || 0, o = f.rvOpen || 0, a = f.raCut || 0, seen = clamp(o * 2 - 1, 0, 1); let s = frontHeart(G);
    if (a > 0.01) { const w = openUp(RATW, RATC, a); s += P("ratrium", el("path", { d: blob(grow(w, [286, 226], 1.07)), fill: "#e2b3a6", stroke: "#5e2d2b", "stroke-width": 1.5 }), el("path", { d: blob(w), fill: `url(#${G}at)`, stroke: "#5e2d2b", "stroke-width": 1.3 }), a > 0.8 ? ridges([[[262, 200], [258, 224], [264, 250]], [[282, 194], [280, 220], [282, 250]], [[304, 196], [304, 220], [300, 246]]], "#7c4742") + el("ellipse", { cx: 292, cy: 190, rx: 15, ry: 6, fill: "#4a2426", stroke: "#8b5650", "stroke-width": 1.4 }) : ""); }
    if (o > 0.01) {
      const w = openUp(RIN, RCUT, o), ptw = [[402, 268], [416, 226], [440, 178], [458, 146], [482, 158], [464, 200], [448, 240], [438, 276]];
      const fl = openUp([[276, 330], [248, 326], [224, 348], [216, 396], [230, 448], [262, 486], [306, 494], [284, 440], [270, 384]], [[330, 320], [330, 500]], o);
      s += P("rvwall", el("path", { d: blob(fl), fill: "#c07a6e", stroke: "#f0b9a6", "stroke-width": 8, "paint-order": "stroke" }), el("path", { d: blob(fl), fill: `url(#${G}in)`, stroke: "#7c3a30", "stroke-width": 1.2 }), fade(seen, ridges([[[252, 350], [236, 380], [234, 420]], [[262, 392], [252, 424], [262, 462]]], "#7c3f38")));
      s += P("rvwall", el("path", { d: blob(grow(w, [344, 390], 1.09)), fill: "#f0b9a6", stroke: "#7c3a30", "stroke-width": 1.5 }));
      s += P("ptrunk", el("path", { d: blob(ptw.map(([x, y]) => [lerp(xOn(RCUT, y), x, o), y])), fill: "#f3d5c8", stroke: PT[1], "stroke-width": 2.4 }));
      s += P("septum", el("path", { d: blob(w), fill: `url(#${G}in)`, stroke: "#7c3a30", "stroke-width": 1.3 }));
      if (seen > 0) s += fade(seen, P("septum", ridges([[[382, 330], [376, 360], [388, 380]], [[330, 474], [348, 452], [356, 440]], [[296, 420], [304, 446], [318, 470]]], "#7c3f38")) +
        P("modband", hit("M394,366 Q366,398 312,432", 13), line("M394,366 Q366,398 312,432", 13, "#6a2b22"), line("M394,366 Q366,398 312,432", 10, "#e0a08f")) +
        P("chordae", cords([[286, 344, 298, 398], [296, 350, 299, 398], [312, 354, 302, 400], [322, 356, 338, 412], [334, 352, 340, 412], [352, 346, 342, 414], [362, 338, 344, 416]])) +
        P("papillary", cone(G, [300, 448], [300, 394], 13), cone(G, [334, 470], [341, 408], 12)) +
        P("tricuspid", flap([[272, 300], [300, 300], [302, 330], [290, 350], [278, 338]]), flap([[338, 298], [370, 294], [368, 328], [356, 346], [342, 334]]), flap([[296, 302], [342, 300], [340, 338], [320, 362], [302, 342]]), line("M270,300 Q320,286 372,294", 5, "#f9efe2"), line("M270,300 Q320,286 372,294", 1.2, "#a9826c")) +
        P("pvalve", cusps(429, 246, 14, 19)));
      if (seen > 0.9) s += [[222, 366, -16, -14], [226, 440, -20, 6], [270, 490, -14, 18]].map((q) => pin(...q)).join("");
    } else s += cutLine(curve(RCUT), c);
    return defs(G) + tray(G, 700) + el("ellipse", { cx: 398, cy: 430, rx: 172, ry: 236, fill: "#000", opacity: 0.16 }) + big(s);
  }

  /* left side facing the viewer: cut from the aorta down the wall of the left ventricle */
  const VL = [[222, 316], [250, 276], [320, 256], [430, 252], [520, 268], [552, 322], [544, 412], [506, 512], [446, 600], [408, 636], [376, 618], [318, 544], [260, 456], [226, 380]], LG = [[306, 272], [288, 360], [312, 470], [366, 590]];
  const LCUT = [[392, 116], [388, 200], [396, 292], [414, 400], [414, 500], [406, 596]], LIN = [[350, 326], [366, 300], [370, 278], [418, 278], [426, 298], [452, 302], [494, 310], [506, 350], [494, 424], [460, 506], [422, 566], [402, 570], [378, 520], [354, 446], [342, 372]], LAUR = [[422, 304], [412, 262], [432, 222], [478, 202], [534, 212], [564, 256], [552, 304], [492, 312]], LAW = [[440, 284], [430, 256], [448, 232], [484, 220], [526, 232], [544, 260], [534, 288], [488, 294]], LATC = [[482, 206], [484, 250], [482, 302]];
  function left(f) {
    const G = S.id("h"), c = f.lvCut || 0, o = f.lvOpen || 0, a = f.laCut || 0, seen = clamp(o * 2 - 1, 0, 1); let s = "";
    s += P("aorta", tube([[392, 300], [388, 200], [392, 104]], 62, AO[0], AO[1], "butt"), ring(392, 100, 32.5, 15, 8.5, AO[0], AO[1], 0)) + P("pveins", [[518, 178], [554, 200]].map(([x, y]) => tube([[x - 34, y + 36], [x, y]], 30, VN[0], VN[1], "butt") + ring(x + 1, y - 1, 9, 16.5, 2, VN[0], VN[1], -46)).join(""));
    s += P("rventricle", el("path", { d: blob(VL), fill: `url(#${G}r)`, stroke: DK, "stroke-width": 2.4 }), fibers([[[250, 340], [262, 420], [300, 500]]]));
    s += P("lventricle", el("path", { d: blob([[306, 262], [430, 252], [520, 268], [552, 322], [544, 412], [506, 512], [446, 600], [408, 636], [376, 618], [364, 592], [312, 470], [288, 360]]), fill: `url(#${G}v)`, stroke: DK, "stroke-width": 1.8 }), fibers([[[330, 330], [340, 430], [390, 560]], [[470, 340], [480, 430], [440, 550]], [[520, 330], [514, 420], [470, 530]]]), gloss(516, 380, 9, 44, 12));
    s += P("ptrunk", tube([[288, 302], [286, 240], [306, 172], [328, 124]], 58, PT[0], PT[1], "butt"), ring(329, 121, 30.5, 14, 4.2, PT[0], PT[1], 26)) + P("rventricle", el("path", { d: "M254,320 Q256,282 288,280 Q316,280 320,306 L300,346 L262,350 Z", fill: `url(#${G}cp)` }), line("M255,312 Q260,281 288,280 Q314,280 319,300", 1.8, DK));
    s += P("groove", line(curve(LG), 21, "#86402f"), line(curve(LG), 17, "#dcbf86"), fatty(along(LG, 4), 6.5)) + P("coronary", line(curve(LG), 5, ART), line(curve([[290, 340], [320, 372], [330, 410]]), 3, ART));
    s += P("lauricle", el("path", { d: blob(LAUR), fill: `url(#${G}a)`, stroke: "#432020", "stroke-width": 2 }), gloss(476, 216, 24, 6, -8));
    if (a > 0.01) { const w = openUp(LAW, LATC, a); s += P("latrium", el("path", { d: blob(grow(w, [486, 258], 1.09)), fill: "#e2b3a6", stroke: "#5e2d2b", "stroke-width": 1.5 }), el("path", { d: blob(w), fill: `url(#${G}at)`, stroke: "#5e2d2b", "stroke-width": 1.3 }), a > 0.8 ? el("ellipse", { cx: 516, cy: 246, rx: 9, ry: 7, fill: "#4a2426", stroke: "#8b5650", "stroke-width": 1.4 }) + el("ellipse", { cx: 494, cy: 236, rx: 9, ry: 6, fill: "#4a2426", stroke: "#8b5650", "stroke-width": 1.4 }) + ridges([[[448, 250], [446, 264], [452, 278]]], "#7c4742") : ""); }
    if (o > 0.01) {
      const w = openUp(LIN, LCUT, o), out = openUp([[318, 296], [384, 276], [450, 280], [518, 286], [542, 346], [532, 436], [494, 526], [436, 604], [400, 612], [350, 542], [320, 458], [306, 372]], LCUT, o), aw = [[370, 122], [414, 122], [418, 200], [420, 256], [420, 286], [368, 286], [366, 256], [364, 200]].map(([x, y]) => [lerp(xOn(LCUT, y), x, o), y]);
      s += P("lvwall", el("path", { d: blob(out), fill: "#dd9482", stroke: "#6a2b22", "stroke-width": 2 }), fibers([[[330, 330], [330, 420], [366, 520]], [[520, 330], [512, 430], [470, 530]], [[322, 380], [334, 460], [384, 570]]]));
      s += P("aorta", el("path", { d: blob(aw), fill: "#f8e6d4", stroke: "#c59a7c", "stroke-width": 7 }));
      s += P("septum", el("path", { d: blob(w), fill: `url(#${G}in)`, stroke: "#6a2b22", "stroke-width": 1.4 }));
      if (seen > 0) s += fade(seen, P("septum", ridges([[[366, 470], [382, 500], [398, 546]], [[480, 400], [474, 440], [456, 476]]], "#7c3f38")) +
        P("chordae", cords([[426, 372, 424, 432], [434, 384, 426, 432], [446, 386, 430, 434], [454, 376, 472, 426], [466, 372, 474, 426], [478, 368, 476, 426], [490, 356, 478, 428]])) +
        P("papillary", cone(G, [418, 512], [426, 426], 18), cone(G, [462, 486], [475, 420], 16)) +
        P("mitral", flap([[468, 310], [500, 312], [496, 344], [482, 366], [466, 350]]), flap([[414, 312], [470, 308], [466, 352], [442, 384], [420, 358]]), line("M410,312 Q456,300 502,312", 5, "#f9efe2"), line("M410,312 Q456,300 502,312", 1.2, "#a9826c")) +
        P("avalve", cusps(393, 258, 18, 0)) + P("corop", [[375, 240], [411, 238]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 10, fill: "#fff", "fill-opacity": 0 }) + el("ellipse", { cx: x, cy: y, rx: 5.5, ry: 4.5, fill: "#5a1f1c", stroke: ART, "stroke-width": 2 })).join("")));
      if (seen > 0.9) s += [[322, 390, -26, -8], [352, 530, -26, 10], [536, 400, 24, -8], [500, 516, 22, 12]].map((q) => pin(...q)).join("");
    } else s += cutLine(curve(LCUT), c);
    const r = f.probeCor || 0; if (r > 0) s += rod(r, [246, 170], [375, 240], [300, 300]);
    return defs(G) + tray(G, 700) + el("ellipse", { cx: 398, cy: 430, rx: 174, ry: 236, fill: "#000", opacity: 0.16 }) + big(s);
  }

  /* ---------- the blood-flow diagram. Flags: one for each stop, plus oxR and oxL when the blood has been marked ---------- */
  const FLOW = ["t_vc", "t_ra", "t_tv", "t_rv", "oxR", "t_pv", "t_pt", "t_lung", "oxL", "t_vn", "t_la", "t_mv", "t_lv", "t_av", "t_ao"];
  const SPOT = { vc: [268, 620], ra: [284, 344], tv: [300, 404], rv: [334, 492], pv: [370, 372], pt: [424, 246], lung: [196, 186], vn: [520, 296], la: [474, 344], mv: [466, 400], lv: [452, 492], av: [410, 408], ao: [366, 176], body: [380, 694], poor: [226, 746], rich: [452, 746] };
  function flow(f) {
    const G = S.id("h"), BLUE = "#5d7fb8", RED = "#c9484a", on = (k) => (f["t_" + k] || 0) > 0.02;
    const col = (k, side) => { const base = "#ded8ca"; if (!on(k)) return base; const q = f["t_" + k], m = side === "R" ? f.oxR || 0 : f.oxL || 0; return mix(base, mix("#a39b8b", side === "R" ? BLUE : RED, m), q); };
    const vs = (p, w, k, side) => line(curve(p), w + 4, "#6f6759", { "stroke-linecap": "butt" }) + line(curve(p), w, col(k, side), { "stroke-linecap": "butt" });
    const arrow = (k, d) => (on(k) ? line(d, 4, "#fff", { "marker-end": `url(#${G}ar)`, "stroke-linecap": "butt", opacity: n(f["t_" + k] * 10) / 10, "pointer-events": "none" }) : "");
    let s = `<defs><marker id="${G}ar" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="#fff"/></marker></defs>` + el("rect", { x: 156, y: 8, width: 448, height: 764, rx: 16, fill: "#fbfaf5", stroke: "#cfc8b8", "stroke-width": 2 });
    // lungs and body tissues
    const lung = (k) => el("path", { d: blob([[-24, -92], [14, -84], [36, -30], [38, 42], [16, 78], [-22, 70], [-30, 10]].map(([x, y]) => [CX + k * 180 - k * x * 0.92, 172 + y * 0.95])), fill: on("lung") ? "#f0b3ad" : "#f3d6d0", stroke: "#b0716a", "stroke-width": 2 });
    s += P("lungs", lung(-1), lung(1)) + S.text(200, 72, "Lungs", { fill: INK, "font-size": 14, "font-weight": 700 }) + S.text(560, 72, "Lungs", { fill: INK, "font-size": 14, "font-weight": 700 });
    s += P("pveins", vs([[214, 232], [300, 300], [440, 330]], 18, "vn", "L"));
    s += P("aorta", vs([[404, 134], [440, 176], [452, 240], [444, 420], [430, 660]], 28, "ao", "L"));
    s += P("ptrunk", vs([[424, 206], [330, 208], [226, 176]], 22, "pt", "R"));
    s += P("vc", vs([[270, 50], [272, 180], [276, 320]], 26, "vc", "R"), vs([[340, 676], [272, 650], [262, 560], [262, 370]], 26, "vc", "R"));
    s += el("path", { d: blob([[318, 664], [380, 650], [452, 664], [466, 696], [440, 722], [380, 728], [322, 722], [298, 696]]), fill: "#f1dcc9", stroke: "#b58a6d", "stroke-width": 2 }) + S.text(380, 701, "Body tissues", { fill: INK, "font-size": 14, "font-weight": 700 });
    // heart: outer muscle, then the chambers
    s += P("muscle", el("path", { d: blob([[230, 350], [252, 296], [320, 284], [380, 300], [440, 284], [512, 298], [538, 352], [540, 440], [510, 530], [446, 600], [404, 606], [340, 580], [276, 520], [238, 440]]), fill: "#cf8f80", stroke: "#7c3a30", "stroke-width": 2.4 }));
    const ch = (id, k, side, p) => P(id, el("path", { d: blob(p), fill: col(k, side), stroke: "#7c3a30", "stroke-width": 1.8 }));
    s += ch("ratrium", "ra", "R", [[250, 352], [262, 314], [300, 304], [334, 318], [340, 356], [328, 392], [276, 394]]) + ch("latrium", "la", "L", [[430, 340], [446, 312], [486, 304], [516, 322], [520, 360], [500, 388], [440, 386]]);
    s += ch("rventricle", "rv", "R", [[262, 416], [330, 414], [356, 400], [378, 404], [380, 440], [384, 520], [376, 566], [330, 554], [284, 504], [260, 452]]) + ch("lventricle", "lv", "L", [[424, 420], [500, 414], [500, 460], [476, 528], [436, 570], [418, 540], [414, 480]]);
    s += P("aorta", vs([[426, 424], [398, 360], [364, 270], [364, 180], [404, 134], [440, 176]], 30, "ao", "L"));
    s += P("ptrunk", vs([[360, 411], [376, 340], [416, 262], [424, 200]], 32, "pt", "R"), vs([[424, 208], [480, 200], [536, 184]], 22, "pt", "R"));
    s += P("pveins", vs([[540, 246], [522, 290], [498, 330]], 18, "vn", "L"));
    // valves: pairs of flaps
    const valve = (id, k, x, y, rot, w) => P(id, el("circle", { cx: x, cy: y, r: w + 4, fill: "#fff", "fill-opacity": 0 }), el("g", { transform: `rotate(${rot} ${x} ${y})` }, [-1, 1].map((q) => el("path", { d: `M${x + q * w},${y - 5} Q${x + q * w * 0.5},${y} ${x + q * 2},${y + 13} Q${x + q * w * 0.75},${y + 8} ${x + q * w},${y + 5} Z`, fill: on(k) ? "#fcd34d" : "#fff", stroke: "#4a2a20", "stroke-width": 1.8 })).join("")));
    s += valve("tricuspid", "tv", 300, 400, 0, 22) + valve("mitral", "mv", 466, 396, 0, 22) + valve("pvalve", "pv", 370, 372, 194, 15) + valve("avalve", "av", 410, 398, 162, 14);
    s += arrow("vc", "M270,90 L271,150") + arrow("vc", "M262,560 L262,500") + arrow("ra", "M300,326 L300,372") + arrow("rv", "M312,456 Q336,520 358,460") + arrow("pt", "M382,330 L402,286") + arrow("pt", "M370,206 L312,200") + arrow("pt", "M464,202 L500,196") + arrow("vn", "M530,268 L514,304") + arrow("la", "M466,324 L466,368") + arrow("lv", "M468,440 Q452,520 430,460") + arrow("ao", "M364,260 L364,210") + arrow("ao", "M438,600 L434,640");
    const chip = (x, w, c, t) => el("rect", { x, y: 730, width: w, height: 32, rx: 16, fill: c, stroke: "#fff", "stroke-width": 2 }) + S.text(x + w / 2 + 12, 751, t, { fill: "#fff", "font-size": 14, "font-weight": 700 });
    return s + chip(204, 146, BLUE, "Oxygen-poor") + chip(430, 146, RED, "Oxygen-rich");
  }

  const view = (H, draw, aria) => ({ W: 760, H, crop: [152, 456], draw, aria });
  const views = { front: view(700, front, "The sheep heart in a dissection tray, front side up, apex at the bottom"), back: view(700, back, "The sheep heart turned over, back side up, with the openings of the large vessels at the top"), right: view(700, right, "The sheep heart from the front, enlarged, with the right side opened as the stage goes on"), left: view(700, left, "The left side of the sheep heart, enlarged, opened as the stage goes on"), flow: view(780, flow, "A diagram of the heart, the lungs and the body tissues, with the vessels that join them") };
  const paths = { rcut: bigD(RCUT.slice(1)), rflap: bigD([[330, 330], [306, 400], [312, 462]]), rgroove: bigD([[452, 336], [410, 422], [356, 526]]), rleft: bigD([[506, 340], [494, 430], [452, 530]]), racut: bigD(RATC), rtrunk: bigD([[424, 196], [462, 214]]), rsept: bigD([[384, 330], [360, 456]]), lcut: bigD(LCUT.slice(1)), lgroove: bigD(LG), lacross: bigD([[438, 470], [532, 446]]), lacut: bigD([[482, 210], [482, 296]]), lpt: bigD([[268, 210], [322, 226]]), lrims: bigD([[330, 330], [328, 430], [366, 540]]) + " " + bigD([[526, 340], [520, 430], [474, 540]]), laor: bigD([[394, 130], [390, 196]]) };

  /* ---------- measuring benches ---------- */
  const still = (mount, svg, cap) => { mount.innerHTML = `<div class="scn-stage">${svg}</div><div class="note scn-cap">${cap}</div>`; };
  const title = (t) => S.text(18, 27, t, { "text-anchor": "start", fill: INK, "font-size": 16, "font-weight": 700 });
  // heart on its side with the top of the auricles at x0 and the apex at x0 + len
  const lying = (G, x0, y, len) => el("g", { transform: `translate(${n(x0)},${y}) scale(${n(len / 470 * 1000) / 1000}) rotate(-90) translate(-392,-160)` }, frontHeart(G));
  function rulerScene(mount, r, t, label) {
    const W = 640, H = 330, G = S.id("h"), isLen = r.what === "len", N = isLen ? 21 : 30, u = isLen ? 24 : 19.4, X0 = isLen ? 74 : 32, x = X0 + (r.hidden === "zero" ? u : 0), end = X0 + r.value * u, ry = 238; let s = defs(G) + el("rect", { width: W, height: H, fill: "#dfe7ea" }) + el("rect", { x: 8, y: 40, width: W - 16, height: 278, rx: 14, fill: "#5a7584", stroke: "#b9c4c9", "stroke-width": 6 });
    if (isLen) s += lying(G, x, 154, end - x);
    else { const k = 0.27; s += el("g", { transform: `translate(${130 - 390 * k},${48 - 60 * k}) scale(${k})` }, frontHeart(G) + (r.hidden === "slant" ? line("M238,330 Q380,470 508,452", 13, "#fff") : line("M246,330 Q384,372 524,330", 13, "#fff"))) + S.text(212, 128, "How the string went around", { "text-anchor": "start", fill: "#fff", "font-size": 14 }) + line(`M${n(x)},222 Q${n((x + end) / 2)},227 ${n(end)},222`, 5, "#fff"); }
    s += el("rect", { x: X0 - 14, y: ry, width: u * N + 28, height: 54, rx: 4, fill: "#f8eec2", stroke: "#a58d3c", "stroke-width": 1.4 }); for (let i = 0; i <= N * 10; i++) { const xx = X0 + i * u / 10; if (!isLen && i % 5) continue; s += el("line", { x1: n(xx), y1: ry, x2: n(xx), y2: ry + (i % 10 ? (i % 5 ? 8 : 13) : 20), stroke: INK, "stroke-width": i % 10 ? 0.7 : 1.3 }); if (i % 10 === 0) s += S.text(xx, ry + 35, i / 10, { fill: INK, "font-size": 12, "font-weight": 700 }); } s += S.text(X0 + N * u + 6, ry + 49, "cm", { fill: INK, "font-size": 12, "text-anchor": "end" });
    s += [x, end].map((v) => el("line", { x1: n(v), y1: isLen ? 56 : 206, x2: n(v), y2: ry, stroke: "#fff", "stroke-width": 1.6, "stroke-dasharray": "5 4" })).join("") + title(label) + S.readout(490, 48, "RULER READING", r.value.toFixed(1) + " cm", { w: 132 });
    still(mount, S.svg(W, H, s, `${label}. The far end reads ${r.value.toFixed(1)} centimeters`, { max: 820 }), isLen ? "The reading is taken at the apex. Check that the top of the auricles starts at zero." : "A string went once around the widest part of the ventricles. Then it was laid along the ruler. Check that the string was level and that it starts at zero.");
  }
  function balanceScene(mount, r, t, label) {
    const W = 640, H = 330, G = S.id("h"), cx = 320, py = 206; let s = defs(G) + el("rect", { width: W, height: H, fill: "#e7e2d5" }) + el("rect", { y: H - 112, width: W, height: 112, fill: "#38474c" }) + el("rect", { y: H - 112, width: W, height: 3, fill: "#6b7a7f" });
    s += el("ellipse", { cx, cy: 306, rx: 190, ry: 10, fill: "#000", opacity: 0.3 }) + el("path", { d: `M${cx - 160},302 L${cx - 140},230 L${cx + 140},230 L${cx + 160},302 Z`, fill: "#dfe4e6", stroke: "#8b979b", "stroke-width": 2 }) + el("rect", { x: cx - 78, y: 244, width: 152, height: 42, rx: 6, fill: "#141a1c" }) + S.mono(cx + 64, 274, r.value.toFixed(1) + " g", { "text-anchor": "end", "font-size": 25, fill: "#7ee8d4" });
    s += el("rect", { x: cx - 16, y: py + 8, width: 32, height: 18, fill: "#aab4b8" }) + el("ellipse", { cx, cy: py + 8, rx: 132, ry: 13, fill: "#c9d0d3", stroke: "#7f8b8f", "stroke-width": 1.6 });
    s += el("circle", { cx: cx + 104, cy: 265, r: 6, fill: r.hidden !== "boat" ? "#4ade80" : "#4a5558" }) + S.text(cx + 104, 286, "ZEROED", { "font-size": 10, fill: INK, "font-weight": 700 });
    s += lying(G, cx - 74, 128, 168) + el("path", { d: `M${cx - 118},${py - 18} L${cx + 118},${py - 18} L${cx + 98},${py + 6} L${cx - 98},${py + 6} Z`, fill: "#fff", "fill-opacity": 0.93, stroke: "#a9b2b5", "stroke-width": 1.6 });
    if (r.hidden === "wet") s += el("ellipse", { cx, cy: py - 1, rx: 88, ry: 6, fill: "#8fc7dd", opacity: 0.9 }) + [[-104, -64], [-98, -46], [-108, -30], [60, -34]].map(([a, b]) => el("path", { d: `M${cx + a},${py + b} q-6,10 0,14 q6,-4 0,-14 Z`, fill: "#8fc7dd", stroke: "#5b9ab3", "stroke-width": 1 })).join("");
    still(mount, S.svg(W, H, s + title(label), `${label} on a digital balance reading ${r.value.toFixed(1)} grams`, { max: 820 }), "Before you trust a mass, check that the balance was zeroed with the tray on it and that no water is left inside the heart.");
  }
  function caliperScene(mount, r, t, label) {
    const W = 640, H = 330, G = S.id("h"), dia = r.what === "aod" || r.what === "ptd", u = dia ? 7 : 12, w = Math.max(4, r.value * u), x0 = 178, x1 = x0 + w, sq = r.hidden === "squeeze", tw = sq ? w / 0.7 : w, cy = 208; let s = defs(G) + el("rect", { width: W, height: H, fill: "#dfe7ea" }) + el("rect", { x: 8, y: 40, width: W - 16, height: 278, rx: 14, fill: "#5a7584", stroke: "#b9c4c9", "stroke-width": 6 });
    const V = { aod: AO, aow: AO, ptd: PT, vcw: VN }[r.what], mid = (x0 + x1) / 2;
    if (dia) { const ry = Math.min(98, sq ? 98 : w / 2), wall = (r.what === "aod" ? 2.8 : 1.6) * u; s += el("ellipse", { cx: mid, cy, rx: w / 2, ry, fill: V[0], stroke: V[1], "stroke-width": 2 }) + el("ellipse", { cx: mid, cy, rx: w / 2 - wall, ry: ry - wall, fill: "#4a2426", stroke: V[1], "stroke-width": 1.5 }); }
    else { // a strip of wall seen on its cut edge
      const L = mid - tw / 2, R = mid + tw / 2, p = (a) => (sq ? a : 0), fat = r.hidden === "fat" ? clamp(w * 0.32, 24, 40) : 0, a = V ? V[0] : "#d58a78", b = V ? V[1] : "#6a2b22";
      s += el("path", { d: `M${n(L)},118 L${n(L)},172 Q${n(x0)},190 ${n(x0)},208 Q${n(x0)},226 ${n(L)},244 L${n(L)},296 L${n(R - fat)},296 L${n(R - fat)},244 Q${n(x1 - fat)},226 ${n(x1 - fat)},208 Q${n(x1 - fat)},190 ${n(R - fat)},172 L${n(R - fat)},118 Z`, fill: a, stroke: b, "stroke-width": 1.8 }) + (w > 30 ? [0.25, 0.5, 0.75].map((q) => line(`M${n(L + (tw - fat) * q)},126 q6,80 0,160`, 1.3, b, { opacity: 0.4 })).join("") : "");
      if (fat) s += el("rect", { x: n(x1 - fat), y: 118, width: n(fat), height: 178, rx: 8, fill: FAT[0], stroke: FAT[1], "stroke-width": 1.6 }) + fatty([[x1 - fat / 2, 140], [x1 - fat / 2, 176], [x1 - fat / 2, 210], [x1 - fat / 2, 246], [x1 - fat / 2, 280]].map((q) => q.map(n)), fat * 0.38);
    }
    // calipers: beam along the top, fixed jaw on the left, sliding jaw on the right
    const M = { fill: "#cfd6d9", stroke: "#5e676b", "stroke-width": 1.6 }; s += el("rect", { x: 96, y: 62, width: 520, height: 26, rx: 3, ...M }) + Array.from({ length: 48 }, (_, i) => el("line", { x1: 186 + i * 8.6, y1: 88, x2: 186 + i * 8.6, y2: i % 5 ? 81 : 76, stroke: INK, "stroke-width": 0.8 })).join("");
    s += el("path", { d: `M112,62 L${x0},62 L${x0},226 L${x0 - 9},226 L${x0 - 26},110 L112,96 Z`, ...M }) + el("path", { d: `M${n(x1)},56 L${n(x1 + 156)},56 L${n(x1 + 156)},108 L${n(x1 + 28)},108 L${n(x1 + 9)},226 L${n(x1)},226 Z`, ...M }) + el("rect", { x: n(x1 + 34), y: 64, width: 108, height: 36, rx: 5, fill: "#141a1c" }) + S.mono(x1 + 134, 89, r.value.toFixed(1) + " mm", { "text-anchor": "end", "font-size": 18, fill: "#7ee8d4" });
    still(mount, S.svg(W, H, s + title(label + " (enlarged)"), `${label} between the jaws of digital calipers reading ${r.value.toFixed(1)} millimeters`, { max: 820 }), "The jaws should just touch both sides. Check that they do not press into the tissue and that only the wall is between them.");
  }
  function collectionScene(mount, r, M) {
    const W = 640, H = 350, G = S.id("h"), u = 24; let s = defs(G) + el("rect", { width: W, height: H, fill: "#dfe7ea" }) + el("rect", { x: 10, y: 44, width: 374, height: 292, rx: 14, fill: "#5a7584", stroke: "#b9c4c9", "stroke-width": 6 });
    for (let i = 0; i <= 13; i++) s += el("line", { x1: 62 + i * u, y1: 58, x2: 62 + i * u, y2: 306, stroke: "#fff", "stroke-width": i % 5 ? 0.5 : 1.2, opacity: 0.4 }) + (i % 5 === 0 ? S.text(62 + i * u, 323, i + " cm", { "font-size": 12 }) : "");
    s += lying(G, 62, 184, r.len * u) + title(`${M.AGES[r.age].short}, ${M.ACTS[r.act].short.toLowerCase()}`);
    [["BODY MASS", r.body.toFixed(1) + " kg"], ["HEART MASS", r.mass.toFixed(1) + " g"], ["HEART LENGTH", r.len.toFixed(1) + " cm"], ["LEFT VENTRICLE WALL", r.lv.toFixed(1) + " mm"], ["RIGHT VENTRICLE WALL", r.rv.toFixed(1) + " mm"]].forEach(([a, b], i) => (s += S.readout(400, 50 + i * 56, a, b, { w: 226, color: i < 1 ? "#e8efee" : "#7ee8d4" })));
    if (r.hidden === "wet") s += [[150, 268], [190, 276], [230, 268]].map(([x, y]) => el("path", { d: `M${x},${y} q-6,10 0,14 q6,-4 0,-14 Z`, fill: "#8fc7dd", stroke: "#5b9ab3" })).join("");
    still(mount, S.svg(W, H, s, `One modeled heart, ${r.len} centimeters long, ${r.mass} grams`, { max: 820 }), "One heart from the modeled collection. The table lists every heart you measured.");
  }

  /* ---------- concept figures ---------- */
  function directions(mount) {
    const W = 720, H = 400, G = S.id("h"), T = (x, y, t, o) => S.text(x, y, t, Object.assign({ fill: INK, "font-size": 14, "font-weight": 700 }, o)), put = (x, inner) => el("g", { transform: `translate(${x},42) scale(.5) translate(-380,-60)` }, inner);
    let s = defs(G) + el("rect", { width: W, height: H, fill: "#fbfaf5" }) + put(180, frontHeart(G)) + put(540, backHeart(G)) + T(180, 24, "Front view") + T(540, 24, "Back view") + el("line", { x1: 360, y1: 14, x2: 360, y2: H - 14, stroke: "#d9d5c8", "stroke-width": 1.5 });
    [[180, "Right", "Left"], [540, "Left", "Right"]].forEach(([x, a, b]) => { const c = (q) => (q === "Left" ? "#b45309" : "#0f766e"); s += T(x - 132, 235, "Heart's", { fill: c(a) }) + T(x - 132, 253, a, { fill: c(a), "font-size": 16 }) + T(x + 132, 235, "Heart's", { fill: c(b) }) + T(x + 132, 253, b, { fill: c(b), "font-size": 16 }); });
    s += T(180, 380, "The pointed end is at the bottom.", { "font-size": 13, "font-weight": 600 }) + T(540, 380, "The heart was turned over like a page.", { "font-size": 13, "font-weight": 600 });
    S.figure(mount, S.svg(W, H, s, "A sheep heart from the front and from the back. The heart's left is on the right side of the front view and on the left side of the back view", { max: 860 }), "Left and right always belong to the heart, as if it were still in the animal's chest. In the front view, the heart's left side is on the right side of your screen.");
  }
  function loops(mount) {
    const W = 720, H = 300, T = (x, y, t, o) => S.text(x, y, t, Object.assign({ fill: INK, "font-size": 14, "font-weight": 600 }, o)); let s = `<defs><marker id="dx2ar" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 Z" fill="#475569"/></marker></defs>` + el("rect", { width: W, height: H, fill: "#fbfaf5" });
    const box = (x, y, w, h, c, t) => el("rect", { x, y, width: w, height: h, rx: 18, fill: c, stroke: "#8a6a5c", "stroke-width": 2 }) + T(x + w / 2, y + h / 2 + 5, t, { "font-size": 17, "font-weight": 700 }), ar = (d) => line(d, 5, "#475569", { "marker-end": "url(#dx2ar)" });
    s += box(40, 110, 130, 76, "#f0c4bd", "Lungs") + box(295, 96, 130, 104, "#dba294", "Heart") + box(550, 110, 130, 76, "#f1dcc9", "Body") + ar("M290,116 Q232,70 176,112") + ar("M176,184 Q232,228 288,182") + ar("M430,116 Q488,70 544,112") + ar("M544,184 Q488,228 432,182");
    s += T(232, 58, "Pulmonary circuit", { "font-size": 16, "font-weight": 700 }) + T(488, 58, "Systemic circuit", { "font-size": 16, "font-weight": 700 }) + T(232, 246, "a short trip, at low pressure") + T(488, 246, "a long trip, at high pressure") + T(360, 282, "Blood passes through the heart twice on each full trip.");
    S.figure(mount, S.svg(W, H, s, "Two loops. The pulmonary circuit joins the heart and the lungs. The systemic circuit joins the heart and the body", { max: 860 }), "The heart is two pumps side by side. One pump serves each circuit, and both pumps beat at the same time.");
  }
  return { views, paths, at, FLOW, SPOT, rulerScene, balanceScene, caliperScene, collectionScene, directions, loops };
})();
