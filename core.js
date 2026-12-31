/* core.js: shared pure helpers for every dissection lab simulation. No DOM access.
   Original code by Mr C's Science. Works in the browser (global Core) and in node (require). */
const Core = (function () {
  "use strict";
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const mean = (a) => sum(a) / a.length;
  const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(sum(a.map((v) => (v - m) * (v - m))) / (a.length - 1)); };
  const sem = (a) => (a.length < 2 ? 0 : sd(a) / Math.sqrt(a.length));
  const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const round = (x, d) => { const p = Math.pow(10, d || 0); return Math.round((x + Number.EPSILON) * p) / p; };
  const sf = (x, n) => (Number.isFinite(x) ? Number(Number(x).toPrecision(n)) : NaN);

  // ---- random draws; r is a uniform generator (Bench rngFor, or mulberry below) ----
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const lognorm = (r, s) => Math.exp(s * gauss(r) - s * s / 2);          // mean 1, spread about s
  function poisson(r, lam) {
    if (lam <= 0) return 0;
    if (lam > 60) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r)));
    const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1;
  }
  function binom(r, n, p) { let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k; }
  function shuffle(r, a) { const s = a.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
  function pickWeighted(r, w) { let u = r() * sum(w); for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i; } return w.length - 1; }
  // Deterministic generator for node tests and key tables (same family as Bench.student().rngFor)
  function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const rngFor = (who) => (tag) => mulberry(hash(who + "|" + tag));
  // Pick a mishap. Always uses two draws so streams stay aligned. force: "none" or a kind (tests)
  function mishap(r, kinds, p, force) { const u = r(), w = r(); if (force === "none") return null; if (force) return force; return u < p ? kinds[Math.min(kinds.length - 1, Math.floor(w * kinds.length))] : null; }

  // ---- summaries and fits; st is Bench.stats (needed only for t critical values) ----
  function summarize(v, st) { const n = v.length; return { n, mean: n ? mean(v) : NaN, sd: sd(v), sem: sem(v), ci: n > 1 && st ? st.tCrit(n - 1) * sem(v) : NaN }; }
  const errBar = (s, type) => (type === "sd" ? s.sd : type === "sem" ? s.sem : s.ci);
  function linfit(pts, st) {
    const n = pts.length; if (n < 2) return null;
    const xb = mean(pts.map((p) => p[0])), yb = mean(pts.map((p) => p[1])); let sxx = 0, sxy = 0, syy = 0;
    pts.forEach((p) => { sxx += (p[0] - xb) ** 2; sxy += (p[0] - xb) * (p[1] - yb); syy += (p[1] - yb) ** 2; });
    if (!sxx) return null;
    const m = sxy / sxx, b = yb - m * xb, out = { n, m, b, r2: syy ? sxy * sxy / (sxx * syy) : 1, x0: m ? -b / m : NaN };
    if (n > 2) { const s = Math.sqrt(Math.max(0, syy - m * sxy) / (n - 2)); out.sm = s / Math.sqrt(sxx); if (st) { out.slopeCI = st.tCrit(n - 2) * out.sm; out.pSlope = out.sm ? st.tP(m / out.sm, n - 2) : NaN; } }
    return out;
  }
  // x where a series first crosses a level, by straight-line interpolation (either direction); null if never
  function cross(xs, ys, level) {
    for (let i = 1; i < ys.length; i++) { const a = ys[i - 1] - level, b = ys[i] - level; if (a === 0) return xs[i - 1]; if (a * b < 0 || b === 0) return xs[i - 1] + (xs[i] - xs[i - 1]) * a / (a - b); }
    return null;
  }

  // ---- student-designed investigations (Part B) ----
  // factors: [{id,label,type:"num"|"choice",min,max,unit,opts:{key:label}}]; d: {vals:{id:[...]}, reps, controls:{id:bool}, q}
  function buildLevels(factors, d) {
    const lens = factors.map((f) => (d.vals[f.id] || []).length);
    if (lens.some((n) => !n)) return { error: "Every factor needs at least one value (fill in: " + factors.filter((f, i) => !lens[i]).map((f) => f.label).join(", ") + ")." };
    const L = Math.max(...lens);
    if (lens.some((n) => n !== 1 && n !== L)) return { error: "Two lists have different lengths. Change one factor at a time, or give paired lists the same number of values." };
    const varying = factors.filter((f, i) => lens[i] > 1);
    const show = (f, v) => (f.type === "choice" ? f.opts[v] || v : v + (f.unit ? " " + f.unit : ""));
    const levels = [];
    for (let i = 0; i < L; i++) { const v = {}; factors.forEach((f) => { const a = d.vals[f.id]; v[f.id] = a.length === 1 ? a[0] : a[i]; }); levels.push({ v, label: varying.length ? varying.map((f) => show(f, v[f.id])).join(", ") : "single condition", x: varying.length === 1 && varying[0].type === "num" ? v[varying[0].id] : null }); }
    return { levels, varying, L };
  }
  function checkDesign(cfg, d) {
    const items = [], add = (level, text) => items.push({ level, text }), q = (d.q || "").trim();
    if (q.length < 20) add("bad", "Write your testable question as a full sentence before you run."); else add("ok", "A question is written." + (q.includes("?") ? "" : " Phrase it as a question that names both variables."));
    cfg.factors.forEach((f) => (d.vals[f.id] || []).forEach((v) => {
      if (f.type === "num" && !(v >= f.min && v <= f.max)) add("bad", f.label + " must be between " + f.min + " and " + f.max + (f.unit ? " " + f.unit : "") + ".");
      if (f.type === "choice" && !(v in f.opts)) add("bad", "“" + v + "” is not a choice for " + f.label + ".");
    }));
    const b = buildLevels(cfg.factors, d);
    if (b.error) { add("bad", b.error); return { items, b, total: 0, ok: false }; }
    if (!b.varying.length) add("bad", "Nothing varies, so there is no independent variable.");
    else if (b.varying.length > 1) add("warn", "More than one factor changes together (" + b.varying.map((f) => f.label).join("; ") + "). A difference could come from either one: the design is confounded.");
    else {
      const f = b.varying[0], need = f.type === "num" ? 3 : 2; add("ok", "Exactly one independent variable: " + f.label + ".");
      if (new Set(d.vals[f.id].map(String)).size < b.L) add("warn", "The same level is listed twice.");
      if (b.L < need) add("warn", "Only " + b.L + " levels. Use three or more to see a trend."); else add("ok", b.L + " levels of the independent variable.");
    }
    const ctl = (cfg.controls || []).filter((c) => d.controls && d.controls[c.id]);
    if ((cfg.controls || []).length) { if (ctl.length) add("ok", "Control included: " + ctl.map((c) => c.label).join("; ") + "."); else add("warn", cfg.noControl || "No control group is included. What will you compare against?"); }
    if (d.reps >= 3) add("ok", d.reps + " replicates per condition."); else if (d.reps === 2) add("warn", "Two replicates: the spread is very uncertain."); else add("bad", "One replicate per condition gives no measure of spread.");
    (cfg.extra ? cfg.extra(d, b) : []).forEach((x) => add(x.level, x.text));
    const total = (b.L + ctl.length) * d.reps, cap = cfg.max || 60;
    if (total > cap) add("bad", "That is " + total + " runs; the limit is " + cap + "."); else add("ok", total + " runs in all.");
    return { items, b, ctl, total, ok: !items.some((x) => x.level === "bad") };
  }
  function parseNums(s) { const vals = [], bad = []; String(s || "").replace(/−/g, "-").split(/[,;\s]+/).filter(Boolean).forEach((t) => { const v = Number(t); if (Number.isFinite(v)) vals.push(v); else bad.push(t); }); return { vals, bad }; }

  return { sum, mean, sd, sem, median, clamp, round, sf, gauss, lognorm, poisson, binom, shuffle, pickWeighted, hash, mulberry, rngFor, mishap, summarize, errBar, linfit, cross, buildLevels, checkDesign, parseNums };
})();
if (typeof module !== "undefined") module.exports = Core;
