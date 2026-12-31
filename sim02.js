/* sim02.js: a modeled sheep heart, its measurements, and a collection of hearts. Pure functions, no DOM.
   Original model and code by Mr C's Science. All sizes are chosen by the author to be typical. */
const Sim02 = (function () {
  "use strict";
  const C = typeof require !== "undefined" && typeof module !== "undefined" ? require("./core.js") : Core;

  // size: body mass as a share of the adult body mass of the breed; pct: heart mass as a percent of body mass; lv, rv: wall thickness compared with an adult heart scaled to the same mass
  const AGES = {
    newborn: { label: "Newborn lamb (first week)", short: "Newborn lamb", size: 0.065, pct: 0.75, lv: 0.85, rv: 1.90 },
    weaned: { label: "Weaned lamb (about 4 months)", short: "Weaned lamb", size: 0.45, pct: 0.50, lv: 1, rv: 1.15 },
    adult: { label: "Adult (over 2 years)", short: "Adult", size: 1, pct: 0.42, lv: 1, rv: 1 }
  };
  const ACTS = { barn: { label: "Low: kept in a barn", short: "Low activity", mass: 1, lv: 1 }, hill: { label: "High: grazes on steep hills", short: "High activity", mass: 1.10, lv: 1.03 } };
  // An adult heart of 294 g (a 70 kg sheep). cm for len and circ, mm for the rest. Every length follows the cube root of heart mass.
  const REF = 294, SIZE = { len: 10.5, circ: 24.5, lv: 12.6, rv: 4.2, atr: 2.0, aod: 24, ptd: 25, aow: 2.8, vcw: 0.9 };
  const KEYS = Object.keys(SIZE);

  // True values for one heart. f: individual factors (1 = average)
  function heart(o, f) {
    f = f || {}; const g = (k) => (f[k] == null ? 1 : f[k]), a = AGES[o.age], c = ACTS[o.act];
    const body = o.breed * a.size * g("body"), mass = body * 1000 * a.pct / 100 * c.mass * g("mass"), k = Math.cbrt(mass / REF), t = { age: o.age, act: o.act, breed: o.breed, body, mass };
    KEYS.forEach((q) => { t[q] = SIZE[q] * k * g(q); }); t.lv *= a.lv * c.lv; t.rv *= a.rv; return t;
  }
  // Each student gets one adult heart
  function truth(rngFor) {
    const r = rngFor("truth02"), u = (a, b) => a + (b - a) * r(), f = { mass: u(0.92, 1.08) }; KEYS.forEach((k) => { f[k] = u(0.95, 1.05); });
    const t = heart({ age: "adult", act: "barn", breed: Math.round(u(55, 85)) }, f); t.hr = Math.round(u(68, 88)); t.sv = Math.round(t.body * u(0.95, 1.1)); return t;
  }

  // What can be measured. need: the dissection stage that must be finished first
  const RULER = { len: { label: "Heart length, base to apex", need: "front" }, circ: { label: "Circumference at the widest part", need: "front" } };
  const BALANCE = { mass: { label: "Whole heart, drained and blotted", need: "front" } };
  const CALIPER = { aod: { label: "Aorta, outside diameter", need: "back" }, ptd: { label: "Pulmonary trunk, outside diameter", need: "back" }, aow: { label: "Aorta, wall", need: "back" }, vcw: { label: "Superior vena cava, wall", need: "back" }, atr: { label: "Right atrium, wall", need: "left" }, rv: { label: "Right ventricle, wall", need: "left" }, lv: { label: "Left ventricle, wall", need: "left" } };
  const MUSCLE = ["lv", "rv", "atr"];

  // One ruler or string reading, to 0.1 cm
  function ruler(what, tr, rng, force) {
    const m = C.mishap(rng, what === "circ" ? ["slant", "zero"] : ["zero"], 0.1, force); let v = tr[what] + (what === "circ" ? 0.2 : 0.08) * C.gauss(rng); const w = rng();
    if (m === "slant") v *= 1.10 + 0.06 * w;       // the string sloped across the heart
    if (m === "zero") v += 1;                      // the object started at the 1 cm mark
    return { what, value: C.round(Math.max(0.1, v), 1), unit: "cm", hidden: m };
  }
  // One balance reading, to 0.1 g
  function balance(what, tr, rng, force) {
    const m = C.mishap(rng, ["wet", "boat"], 0.1, force); let v = tr[what] * (1 + 0.005 * C.gauss(rng)) + 0.2 * C.gauss(rng); const w = rng();
    if (m === "wet") v *= 1.10 + 0.06 * w;         // the chambers still held water
    if (m === "boat") v += 25;                     // the tray was never zeroed out
    return { what, value: C.round(Math.max(0, v), 1), unit: "g", hidden: m };
  }
  // One caliper reading, to 0.1 mm
  function caliper(what, tr, rng, force) {
    const m = C.mishap(rng, MUSCLE.includes(what) ? ["fat", "squeeze"] : ["squeeze"], 0.1, force); let v = tr[what] * (1 + 0.02 * C.gauss(rng)) + 0.05 * C.gauss(rng); const w = rng();
    if (m === "fat") v += 2 + 1.5 * w;             // a layer of fat was between the jaws
    if (m === "squeeze") v *= 0.62 + 0.13 * w;     // the jaws were pressed into soft tissue
    return { what, value: C.round(Math.max(0.1, v), 1), unit: "mm", hidden: m };
  }

  // One heart from the modeled collection: a different individual every time
  function collect(o, rng, force) {
    const ln = (s) => C.lognorm(rng, s), t = heart(o, { body: ln(0.05), mass: ln(0.07), len: ln(0.03), lv: ln(0.05), rv: ln(0.06) });
    const m = C.mishap(rng, ["wet", "fat"], 0.1, force), w = rng(), mm = (v) => C.round(Math.max(0.1, v * (1 + 0.02 * C.gauss(rng)) + 0.05 * C.gauss(rng)), 1);
    return { age: o.age, act: o.act, breed: o.breed, body: C.round(t.body * (1 + 0.004 * C.gauss(rng)), 1), mass: C.round(t.mass * (1 + 0.005 * C.gauss(rng)) * (m === "wet" ? 1.22 + 0.08 * w : 1), 1), len: C.round(t.len + 0.08 * C.gauss(rng), 1), lv: mm(t.lv), rv: mm(t.rv + (m === "fat" ? 2 + 1.5 * w : 0)), hidden: m };
  }
  const pct = (g, kg) => g / (kg * 1000) * 100, ratio = (t) => t.lv / t.rv;
  return { AGES, ACTS, REF, SIZE, KEYS, RULER, BALANCE, CALIPER, MUSCLE, heart, truth, ruler, balance, caliper, collect, pct, ratio };
})();
if (typeof module !== "undefined") module.exports = Sim02;
