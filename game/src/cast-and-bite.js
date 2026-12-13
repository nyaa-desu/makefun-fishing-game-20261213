// cast-and-bite.js — aiming, the charged cast, wind, depth, and reading the
// bite: a shadow circles, nibbles dip the bobber, then the true bite strikes.
// Early presses scare the fish; late presses miss; perfect hooks start strong.
import { clamp, range, pickWeighted } from "./rng.js";
import { SPECIES, TIMES } from "./data-species.js";
import { spotById } from "./data-spots.js";
import { baitById } from "./data-gear.js";
import { MIRA_X, castFactor, biteWindowMul, rareBonus, say, spawnParticles, spawnRing, floater, timeOfNight } from "./state.js";
import { sfx } from "./audio-synth.js";

export function newWind(s) {
  const [lo, hi] = spotById(s.spotId).wind;
  s.wind = Math.round(range(s.rng, lo, hi));
}
export function depthAt(s, x) {
  const d = (x - 430) / 780 + spotById(s.spotId).depthBias * 0.35;
  return d < 0.34 ? 0 : d < 0.68 ? 1 : 2;
}
export const depthName = (d) => ["Shallows", "Mid-water", "The Deep"][d];

export function beginCharge(s) {
  if (s.mode !== "aim") return;
  if ((s.baitsOwned[s.baitId] ?? 0) <= 0) { s.baitId = "crumb"; say(s, "Out of that bait — bread crumb it is."); }
  s.mode = "charge"; s.power = 0; s.charging = true;
}
export function updateCharge(s, dt) {
  s.power = clamp(s.power + dt * 62, 0, 100);
  if (s.power >= 100) releaseCast(s);   // held too long: it flies anyway
}
export function castLandingX(s) {
  const dist = 170 + (s.power / 100) * 600 * castFactor(s) + s.wind * 7;
  return clamp(MIRA_X + 130 + dist, 445, 1215);
}
export function releaseCast(s) {
  if (s.mode !== "charge") return;
  s.charging = false;
  if (s.baitId !== "crumb") s.baitsOwned[s.baitId]--;
  s.castsLeft--; s.castsMade++;
  const tx = castLandingX(s);
  const sweet = Math.abs(tx - s.aimX) < 46;
  s.bobber = { x: tx, y: 500 + depthAt(s, tx) * 20, depth: depthAt(s, tx), dist: tx - MIRA_X, sweet };
  s.castAnim = { t: 0, dur: 0.85, fromX: MIRA_X + 180, fromY: 300, toX: tx, toY: s.bobber.y };
  s.mode = "castfly";
  sfx.cast();
  if (sweet) floater(s, tx, 430, "SWEET SPOT!", "#ffd98a", 30);
}

export function updateCastFly(s, dt) {
  const c = s.castAnim; if (!c) { s.mode = "wait"; return; }
  c.t += dt;
  if (c.t >= c.dur) {
    s.castAnim = null; s.mode = "wait";
    spawnRing(s, s.bobber.x, s.bobber.y, true);
    spawnParticles(s, s.bobber.x, s.bobber.y, 22, { speed: 130, color: "#dff4f2" });
    sfx.plip();
    chooseVisitor(s);
  }
}

// Which fish comes to look: spot, time of night, depth, bait, lantern, luck.
export function chooseVisitor(s) {
  const time = timeOfNight(s).id;
  const bait = baitById(s.baitId);
  const rare = bait.rareBoost + rareBonus(s) + (s.bobber.sweet ? 0.22 : 0);
  const weights = (sp) => {
    if (!sp.spots.includes(s.spotId)) return 0;
    let w = Math.pow(0.42, sp.rarity - 1) * (1 + rare * (sp.rarity - 1) * 1.6);
    if (!sp.times.includes(time)) w *= 0.12;
    w *= sp.depth === s.bobber.depth ? 2.4 : Math.abs(sp.depth - s.bobber.depth) === 1 ? 0.8 : 0.22;
    w *= sp.baits.includes(s.baitId) ? 2.6 : 0.55;
    return w;
  };
  const sp = pickWeighted(s.rng, SPECIES, weights);
  const kg = range(s.rng, sp.kg[0], sp.kg[1]) * (0.75 + s.rng() * 0.55);
  s.visitor = {
    species: sp, kg, cm: Math.round(18 + Math.cbrt(kg) * 26),
    value: Math.max(2, Math.round(kg * sp.value * range(s.rng, 0.85, 1.2))),
    angle: s.rng() * Math.PI * 2, radius: 130, state: "approach",
    nibbles: 1 + ((s.rng() * 3) | 0), timer: range(s.rng, 1.1, 2.2), dip: 0,
  };
  s.bite = null;
}

export function updateWait(s, dt) {
  const v = s.visitor; if (!v || !s.bobber) return;
  v.angle += dt * (v.state === "approach" ? 0.9 : 1.7);
  v.radius = Math.max(38, v.radius - dt * 46);
  v.dip = Math.max(0, v.dip - dt * 3.2);
  if (s.bite) s.bite.timer -= dt;
  v.timer -= dt;
  if (v.timer > 0) return;
  if (v.state === "approach" || v.state === "nibble") {
    if (v.nibbles > 0) {
      v.state = "nibble"; v.nibbles--; v.dip = 0.45; v.timer = range(s.rng, 0.7, 1.5);
      spawnRing(s, s.bobber.x, s.bobber.y);
      sfx.nibble();
    } else {
      // the true bite: big dip, splash, exclamation — strike now
      v.state = "bite"; v.dip = 1;
      const window = (0.95 - v.species.rarity * 0.09) * biteWindowMul(s);
      v.timer = window;
      s.bite = { timer: window, window };
      spawnRing(s, s.bobber.x, s.bobber.y, true);
      spawnParticles(s, s.bobber.x, s.bobber.y, 30, { speed: 190, color: "#eafaf6" });
      s.shake = Math.max(s.shake, 3);
      sfx.bite();
    }
  } else if (v.state === "bite") {
    s.bite = null; v.state = "gone"; v.timer = 1.0;
    say(s, "Too slow — it felt the hook and left.");
    sfx.deny();
  } else if (v.state === "gone") {
    endCast(s);
  }
}

// Space/click while waiting. Returns "hooked" | "scared" | "waiting".
export function strike(s) {
  const v = s.visitor;
  if (!v) return "waiting";
  if (v.state === "bite" && s.bite) {
    const frac = s.bite.timer / s.bite.window;
    const quality = frac > 0.55 ? "PERFECT" : "GOOD";
    if (quality === "PERFECT") { sfx.perfect(); floater(s, s.bobber.x, s.bobber.y - 120, "PERFECT!", "#ffd98a", 40); }
    else floater(s, s.bobber.x, s.bobber.y - 120, "HOOKED!", "#bfe3a8", 36);
    s.hookQuality = quality;
    return "hooked";
  }
  if (v.state === "nibble" || v.state === "approach") {
    if (s.rng() < 0.72) {
      v.state = "gone"; v.timer = 0.9;
      say(s, "Too eager — you scared it off. Wait for the big dip!");
      spawnParticles(s, s.bobber.x, s.bobber.y, 16, { speed: 150 });
      sfx.splash();
      return "scared";
    }
    say(s, "It flinched… but stayed. Patience.");
    v.nibbles = Math.max(0, v.nibbles - 1); v.timer = Math.min(v.timer, 0.8);
    return "waiting";
  }
  return "waiting";
}

export function endCast(s) {
  s.visitor = null; s.bite = null; s.bobber = null; s.fight = null;
  newWind(s);
  s.mode = s.castsLeft <= 0 ? "dawn" : "aim";
  if (s.mode === "dawn") sfx.dawn();
}
export { TIMES };
