// fight-reel.js — the fight: hold to reel, release through the surge.
// Tension has a safe band and a snapping point; slack lets the hook fall out;
// stamina drains until the fish can be lifted. Species fight their own way:
// dashers run, divers pull deep, jumpers leap, the stubborn just lean.
import { clamp, range } from "./rng.js";
import { MIRA_X, tensionLimit, reelFactor, say, spawnParticles, spawnRing, floater } from "./state.js";
import { sfx } from "./audio-synth.js";

export function startFight(s) {
  const v = s.visitor;
  const distM = Math.max(6, (s.bobber.x - MIRA_X) / 26);
  s.fight = {
    species: v.species, kg: v.kg, cm: v.cm, value: v.value,
    dist: distM, startDist: distM,
    stamina: clamp(0.55 + v.species.strength * 0.55 + v.kg * 0.045, 0.6, 2.6),
    tension: s.hookQuality === "PERFECT" ? 0.3 : 0.45,
    slack: 0, overstress: 0, phase: "calm", phaseT: range(s.rng, 1.2, 2.4),
    leap: 0, reelClickT: 0, creakT: 0, quality: s.hookQuality ?? "GOOD",
  };
  s.mode = "fight";
  say(s, `${v.species.name} on the line! Hold SPACE to reel — release when it surges!`, 3.4);
}

export function fishFightPos(s) {
  const f = s.fight;
  const x = MIRA_X + 150 + f.dist * 26;
  const leapY = f.leap > 0 ? Math.sin(clamp(f.leap, 0, 1) * Math.PI) * 150 : 0;
  const dive = f.species.fight === "diver" && f.phase === "surge" ? 58 : 0;
  const y = 508 + dive + Math.sin(s.t * 5.2) * 9 - leapY;
  return { x: clamp(x, 430, 1225), y, leaping: leapY > 26 };
}

// Returns "caught" | "snapped" | "escaped" | null.
export function updateFight(s, dt, reeling) {
  const f = s.fight; if (!f) return null;
  const sp = f.species, limit = tensionLimit(s);
  f.phaseT -= dt;
  if (f.phase === "calm" && f.phaseT <= 0) {
    f.phase = "telegraph"; f.phaseT = 0.75; sfx.surge();
    floater(s, fishFightPos(s).x, 400, "IT'S GOING TO SURGE!", "#ffb37a", 27);
  } else if (f.phase === "telegraph" && f.phaseT <= 0) {
    f.phase = "surge";
    f.phaseT = sp.fight === "dasher" ? 0.85 : sp.fight === "stubborn" ? 1.7 : 1.15;
    if (sp.fight === "jumper") { f.leap = 0.001; sfx.splash(); }
    const p = fishFightPos(s);
    spawnParticles(s, p.x, 508, 26, { speed: 210, color: "#eafaf6" });
    spawnRing(s, p.x, 512, true);
  } else if (f.phase === "surge" && f.phaseT <= 0) {
    f.phase = "calm";
    f.phaseT = range(s.rng, 1.5, 3.0) / (0.7 + sp.strength * 0.35);
  }
  if (f.leap > 0) { f.leap += dt * 1.5; if (f.leap >= 1) { f.leap = 0; const p = fishFightPos(s); spawnParticles(s, p.x, 508, 30, { speed: 230 }); sfx.splash(); } }

  const surging = f.phase === "surge";
  const pull = sp.strength * (surging ? 0.85 : 0.3) * (0.65 + f.stamina * 0.35);
  if (reeling) {
    const gain = (surging ? 0.25 : 2.6) * reelFactor(s) * (f.quality === "PERFECT" ? 1.15 : 1);
    f.dist -= gain * dt * (1.15 - clamp(f.stamina, 0, 1.6) * 0.32);
    f.tension += dt * (0.34 + pull * 0.75);
    f.stamina -= dt * (surging ? 0.02 : 0.16) * reelFactor(s);
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { sfx.reel(); f.reelClickT = 0.11; }
  } else {
    f.tension -= dt * 0.62;
    f.dist += dt * (surging ? 2.4 * sp.strength * 0.6 : 0.25);
    f.stamina += dt * 0.012;   // it rests a little while you give line
  }
  if (surging && !reeling) f.tension += dt * pull * 0.22;  // even giving line strains
  f.tension = clamp(f.tension, 0, limit * 1.25);
  f.dist = clamp(f.dist, 0, f.startDist + 14);

  const load = f.tension / limit;
  if (load > 0.78) {
    f.creakT -= dt;
    if (f.creakT <= 0) { sfx.creak(); f.creakT = 0.28; }
    s.shake = Math.max(s.shake, (load - 0.78) * 9);
  }
  if (load >= 1) { f.overstress += dt; if (f.overstress > 0.38) return loseFish(s, "snapped"); }
  else f.overstress = Math.max(0, f.overstress - dt * 2);

  if (f.tension < 0.08) {
    f.slack += dt;
    if (f.slack > 2.2) return loseFish(s, "escaped");
  } else f.slack = Math.max(0, f.slack - dt * 1.6);

  if (f.dist <= 1.6 && f.stamina < 0.85) return "caught";
  if (f.dist <= 0.4) return "caught";
  return null;
}

function loseFish(s, how) {
  const f = s.fight;
  const p = fishFightPos(s);
  spawnParticles(s, p.x, 508, 36, { speed: 240, color: "#eafaf6" });
  spawnRing(s, p.x, 512, true);
  if (how === "snapped") { s.snapped++; sfx.snap(); say(s, `SNAP! The line gave way — the ${f.species.name} is gone.`, 3.4); }
  else { s.escaped++; sfx.splash(); say(s, `Slack line… the ${f.species.name} shook the hook free.`, 3.4); }
  s.shake = Math.max(s.shake, 6);
  return how;
}

export const tensionLoad = (s) => (s.fight ? s.fight.tension / tensionLimit(s) : 0);
