// state.js — one tide of Lantern Tide: coins, creel, logbook, quests, gear,
// and the derived numbers (cast power, tension limit, bite window) they feed.
import { makeRng } from "./rng.js";
import { GEAR, LAMP_TAX, CASTS_PER_TIDE } from "./data-gear.js";
import { TIMES } from "./data-species.js";

export const W = 1280, H = 720;
export const HORIZON = 428;          // where sky meets sea
export const DECK_Y = 486;           // pier deck height (Mira stands here)
export const MIRA_X = 292;

export function newTide(seed = 20261213) {
  return {
    rng: makeRng(seed), seed, t: 0, mode: "title", prevMode: "aim",
    spotId: "pier", baitId: "worm", baitsOwned: { crumb: 99, worm: 6 },
    coins: 60, earned: 0, tax: LAMP_TAX,
    castsLeft: CASTS_PER_TIDE, castsMade: 0,
    creel: [],            // tonight's unsold catch {speciesId, kg, cm, value, timeId}
    ledger: [],           // every catch tonight, sold or not (the day's worth)
    caughtCount: 0, soldCount: 0, escaped: 0, snapped: 0,
    logbook: {},          // speciesId -> {count, bestKg}
    questsDone: {}, gearOwned: {},
    aimX: 820, power: 0, charging: false, wind: 0,
    bobber: null,         // {x, y, depth, dist}
    visitor: null,        // fish circling the bobber while waiting
    bite: null,           // {phase, timer, window}
    fight: null,          // active fight (see fight-reel.js)
    lastCatch: null, message: "", messageT: 0,
    shopTab: "log", shopSel: 0, paused: false, help: false,
    particles: [], rings: [], floaters: [], shake: 0,
    shot: 0, frozen: false, banner: null,
  };
}

// Time of night advances with casts: first third dusk, then midnight, then dawn.
export function timeOfNight(s) {
  const done = s.castsMade;
  if (done < CASTS_PER_TIDE / 3) return TIMES[0];
  if (done < (CASTS_PER_TIDE * 2) / 3) return TIMES[1];
  return TIMES[2];
}
export function ownedTier(s, line) {
  let tier = 0;
  for (const g of GEAR) if (g.line === line && s.gearOwned[g.id]) tier = Math.max(tier, g.tier);
  return tier;
}
function gearStat(s, line, key, fallback) {
  let best = fallback;
  for (const g of GEAR) if (g.line === line && s.gearOwned[g.id] && g[key]) best = Math.max(best, g[key]);
  return best;
}
export const castFactor    = (s) => gearStat(s, "rod", "cast", 1);
export const reelFactor    = (s) => gearStat(s, "rod", "reel", 1);
export const tensionLimit  = (s) => gearStat(s, "line", "tension", 1);
export const biteWindowMul = (s) => gearStat(s, "lamp", "bite", 1);
export const rareBonus     = (s) => gearStat(s, "lamp", "rare", 0);

export const creelValue = (s) => s.creel.reduce((a, c) => a + c.value, 0);
export const dayWorth   = (s) => s.ledger.reduce((a, c) => a + c.value, 0);
export const bestCatch  = (s) => s.ledger.reduce((b, c) => (!b || c.value > b.value ? c : b), null);

export function say(s, text, seconds = 2.6) { s.message = text; s.messageT = seconds; }

export function spawnParticles(s, x, y, n, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = (opts.angle ?? -Math.PI / 2) + (s.rng() - 0.5) * (opts.spread ?? 1.6);
    const sp = (opts.speed ?? 160) * (0.35 + s.rng());
    s.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0, max: (opts.life ?? 0.8) * (0.5 + s.rng()),
      size: (opts.size ?? 3) * (0.5 + s.rng()),
      color: opts.color ?? "#dff4f2", gravity: opts.gravity ?? 520,
    });
  }
  if (s.particles.length > 700) s.particles.splice(0, s.particles.length - 700);
}
export function spawnRing(s, x, y, big = false) {
  s.rings.push({ x, y, r: big ? 14 : 6, max: big ? 120 : 56, life: 0 });
}
export function floater(s, x, y, text, color = "#ffd98a", size = 30) {
  s.floaters.push({ x, y, text, color, size, life: 0 });
}
export function tickFx(s, dt) {
  for (const p of s.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt; }
  s.particles = s.particles.filter((p) => p.life < p.max);
  for (const r of s.rings) { r.life += dt; r.r += dt * (r.max > 80 ? 150 : 80); }
  s.rings = s.rings.filter((r) => r.r < r.max);
  for (const f of s.floaters) { f.life += dt; f.y -= dt * 42; }
  s.floaters = s.floaters.filter((f) => f.life < 1.6);
  if (s.messageT > 0) s.messageT -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 26);
}
