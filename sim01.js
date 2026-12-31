/* sim01.js: a modeled leopard-type frog, its measurements, and a class collection. Pure functions, no DOM.
   Original model and code by Mr C's Science. All sizes are chosen by the author to be typical of adult frogs. */
const Sim01 = (function () {
  "use strict";
  const C = typeof require !== "undefined" && typeof module !== "undefined" ? require("./core.js") : Core;

  // fat, liver: percent of body mass; fed: how full the stomach starts out compared with summer
  const SEASONS = {
    spring: { label: "Early spring (just after winter)", short: "Early spring", fat: 0.30, liver: 2.6, fed: 0.4 },
    summer: { label: "Summer", short: "Summer", fat: 0.80, liver: 3.2, fed: 1 },
    fall: { label: "Fall (just before winter)", short: "Fall", fat: 1.60, liver: 4.2, fed: 0.8 }
  };
  const SEXES = { female: { label: "Female", fat: 0.85 }, male: { label: "Male", fat: 1 } };
  const A = 0.095;            // body mass (g) = A x length^3 (cm)
  const LIMB = 1.6;           // hind limb length / snout-vent length
  const GUT = 15, GUTEXP = 1.15; // small intestine is 15 cm at 7.5 cm of body length and grows a little faster than the body
  const MEAL = 2.5, HALF = 12;   // stomach contents just after a summer meal (% of body mass); half leaves every 12 h

  // True values for a frog. f: individual factors (1 = average)
  function frog(o, f) {
    f = Object.assign({ mass: 1, limb: 1, gut: 1, liver: 1, fat: 1, food: 1 }, f);
    const se = SEASONS[o.season], sx = SEXES[o.sex], mass = A * Math.pow(o.svl, 3) * f.mass;
    return { sex: o.sex, season: o.season, svl: o.svl, hrs: o.hrs, mass, limb: LIMB * o.svl * f.limb, gut: GUT * Math.pow(o.svl / 7.5, GUTEXP) * f.gut,
      liver: mass * se.liver / 100 * f.liver, fat: mass * se.fat * sx.fat / 100 * f.fat, food: mass * MEAL / 100 * se.fed * Math.pow(0.5, o.hrs / HALF) * f.food };
  }
  // Each student gets one frog: sex, season and size are hidden in the seed
  function truth(rngFor) {
    const r = rngFor("truth01"), u = (a, b) => a + (b - a) * r();
    const sex = r() < 0.5 ? "female" : "male", season = Object.keys(SEASONS)[Math.min(2, Math.floor(r() * 3))], svl = C.round(u(6.8, 8.4), 2), hrs = C.round(u(2, 16), 1);
    return frog({ sex, season, svl, hrs }, { mass: u(0.94, 1.06), limb: u(0.97, 1.03), gut: u(0.93, 1.07), liver: u(0.92, 1.08), fat: u(0.88, 1.12), food: u(0.8, 1.2) });
  }

  // What can be measured. need: the dissection stage that must be finished first
  const RULER = { svl: { label: "Snout-vent length", need: "external" }, limb: { label: "Hind limb length", need: "external" }, gut: { label: "Small intestine, uncoiled", need: "deep" } };
  const BALANCE = { mass: { label: "Whole body", need: "external" }, liver: { label: "Liver", need: "deep" }, fat: { label: "Both fat bodies", need: "deep" }, food: { label: "Stomach contents", need: "deep" } };

  // One ruler reading, to 0.1 cm
  function ruler(what, tr, rng, force) {
    const m = C.mishap(rng, what === "gut" ? ["coil", "zero"] : ["zero"], 0.1, force), sdev = what === "gut" ? 0.015 * tr.gut : 0.06;
    let v = tr[what] + sdev * C.gauss(rng); const w = rng();
    if (m === "coil") v *= 0.70 + 0.12 * w;        // some loops were never straightened
    if (m === "zero") v += 1;                      // the object started at the 1 cm mark, not at zero
    return { what, value: C.round(Math.max(0.1, v), 1), unit: "cm", hidden: m };
  }
  // One balance reading, to 0.01 g
  function balance(what, tr, rng, force) {
    const m = C.mishap(rng, ["wet", "boat"], 0.1, force); let v = tr[what] * (1 + 0.01 * C.gauss(rng)) + 0.008 * C.gauss(rng); const w = rng();
    if (m === "wet") v = what === "mass" ? v * (1.05 + 0.04 * w) : v * (1.2 + 0.15 * w) + 0.08;   // not blotted dry
    if (m === "boat") v += 2.1;                    // the weigh boat was never zeroed out
    return { what, value: C.round(Math.max(0, v), 2), unit: "g", hidden: m };
  }

  // One frog from the modeled class collection: a different individual every time
  function collect(o, rng, force) {
    const ln = (s) => C.lognorm(rng, s), svl = C.clamp(o.svl + 0.12 * C.gauss(rng), 4.5, 9.5);
    const t = frog({ sex: o.sex, season: o.season, svl, hrs: o.hrs }, { mass: ln(0.06), limb: ln(0.03), gut: ln(0.06), liver: ln(0.10), fat: ln(0.22), food: ln(0.25) });
    const m = C.mishap(rng, ["coil", "wet"], 0.1, force), w = rng(), g = (v, wet) => C.round(Math.max(0, (v * (1 + 0.01 * C.gauss(rng)) + 0.008 * C.gauss(rng)) * (wet ? 1.25 + 0.15 * w : 1) + (wet ? 0.15 : 0)), 2);
    return { sex: o.sex, season: o.season, hrs: o.hrs, svl: C.round(svl + 0.05 * C.gauss(rng), 1), limb: C.round(t.limb + 0.06 * C.gauss(rng), 1), gut: C.round(t.gut * (1 + 0.015 * C.gauss(rng)) * (m === "coil" ? 0.70 + 0.12 * w : 1), 1),
      mass: g(t.mass), liver: g(t.liver, m === "wet"), fat: g(t.fat, m === "wet"), food: g(t.food), hidden: m };
  }
  const pct = (part, whole) => part / whole * 100;
  return { SEASONS, SEXES, A, LIMB, GUT, GUTEXP, MEAL, HALF, RULER, BALANCE, frog, truth, ruler, balance, collect, pct };
})();
if (typeof module !== "undefined") module.exports = Sim01;
