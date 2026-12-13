// shots.js — deterministic staged scenes for the four screenshots (?shot=1..4).
// Every pixel is still rendered by the game's own code; only the state is set.
import { speciesById } from "./data-species.js";
import { spawnParticles, spawnRing, tickFx } from "./state.js";

function fakeCatch(s, id, kg, value, timeId = "dusk") {
  const c = { speciesId: id, kg, cm: Math.round(18 + Math.cbrt(kg) * 26), value, timeId, spotId: s.spotId, quality: "GOOD" };
  s.ledger.push(c); s.creel.push(c); s.caughtCount++;
  const log = s.logbook[id] ?? { count: 0, bestKg: 0 };
  log.count++; log.bestKg = Math.max(log.bestKg, kg); s.logbook[id] = log;
  return c;
}
function stageFight(s, id, kg, value, dist, tension, phase, leap = 0) {
  s.mode = "fight";
  s.fight = {
    species: speciesById(id), kg, cm: Math.round(18 + Math.cbrt(kg) * 26), value,
    dist, startDist: dist + 8, stamina: 0.9, tension, slack: 0, overstress: 0,
    phase, phaseT: 9, leap, reelClickT: 0, creakT: 0, quality: "PERFECT",
  };
  s.bobber = { x: 292 + 150 + dist * 26, y: 508, depth: 2, dist: dist * 26, sweet: true };
}

export function stageShot(s, n) {
  s.shot = n; s.frozen = true; s.message = ""; s.messageT = 0;
  if (n === 1) {
    // COVER: the Leviathan leaps on a taut line at the lantern pier.
    s.t = 4.2; s.spotId = "pier"; s.castsMade = 9; s.castsLeft = 15; s.wind = 4;
    s.coins = 214; s.earned = 286; s.baitId = "glow"; s.baitsOwned.glow = 3;
    fakeCatch(s, "sprat", 0.3, 9); fakeCatch(s, "perch", 0.9, 34);
    fakeCatch(s, "mackerel", 1.4, 71); fakeCatch(s, "bass", 3.1, 238);
    fakeCatch(s, "bream", 1.8, 82); fakeCatch(s, "gurnard", 2.2, 201);
    fakeCatch(s, "seatrout", 3.8, 462, "dawn");
    stageFight(s, "leviathan", 34.5, 9800, 11.5, 0.94, "surge", 0.46);
    spawnParticles(s, 742, 508, 70, { speed: 300, color: "#eafaf6", size: 4 });
    spawnParticles(s, 742, 508, 26, { speed: 170, color: "#ffd98a", size: 3 });
    spawnRing(s, 742, 512, true); spawnRing(s, 742, 512, true);
    for (let i = 0; i < 7; i++) tickFx(s, 1 / 30);   // let the splash crown bloom
    s.rings[0].r = 60; s.rings[1].r = 104;
  } else if (n === 2) {
    // FIGHT: an opah thrashing at the surface, tension in the red.
    s.t = 7.7; s.spotId = "wreck"; s.castsMade = 11; s.castsLeft = 13; s.wind = -6;
    s.coins = 342; s.earned = 410; s.baitId = "glow"; s.baitsOwned.glow = 2;
    fakeCatch(s, "codling", 3.4, 238); fakeCatch(s, "eel", 1.9, 104);
    fakeCatch(s, "bass", 2.6, 196); fakeCatch(s, "conger", 7.2, 742);
    fakeCatch(s, "gurnard", 1.6, 148);
    stageFight(s, "opah", 11.8, 1790, 8.6, 0.9, "telegraph", 0);
    s.fight.stamina = 0.55;
    spawnParticles(s, 666, 508, 46, { speed: 240, color: "#eafaf6", size: 3.6 });
    spawnRing(s, 666, 512, true);
    for (let i = 0; i < 6; i++) tickFx(s, 1 / 30);
    s.rings[0].r = 78;
  } else if (n === 3) {
    // LOG & SHOP: logbook grid, day ledger, orders, Wren's shelf.
    s.t = 2.4; s.spotId = "pier"; s.castsMade = 13; s.castsLeft = 11;
    s.coins = 486; s.earned = 524; s.mode = "logshop";
    s.gearOwned = { rod1: true, line1: true, lamp1: true };
    fakeCatch(s, "sprat", 0.31, 9); fakeCatch(s, "sprat", 0.22, 6);
    fakeCatch(s, "perch", 1.02, 37); fakeCatch(s, "mullet", 1.5, 47);
    fakeCatch(s, "mackerel", 1.35, 68); fakeCatch(s, "bream", 2.1, 96);
    fakeCatch(s, "bass", 3.24, 246); fakeCatch(s, "eel", 2.4, 128);
    fakeCatch(s, "gurnard", 2.05, 186); fakeCatch(s, "koi", 4.6, 1104);
    s.soldCount = 4; s.creel = s.creel.slice(4);
    s.questsDone = { "q-sprat": true };
  } else if (n === 4) {
    // DAWN AT LANTERN ROCKS: cast charging, arc in the air, quest card.
    s.t = 11.3; s.spotId = "rocks"; s.castsMade = 20; s.castsLeft = 4; s.wind = 7;
    s.coins = 618; s.earned = 742; s.baitId = "spinner"; s.baitsOwned.spinner = 4;
    fakeCatch(s, "bass", 3.6, 272); fakeCatch(s, "seatrout", 4.4, 538, "dawn");
    fakeCatch(s, "opah", 9.8, 1470); fakeCatch(s, "mackerel", 1.2, 59);
    fakeCatch(s, "ray", 5.6, 468); fakeCatch(s, "gurnard", 2.4, 216);
    s.questsDone = { "q-sprat": true, "q-bass": true };
    s.mode = "charge"; s.power = 71; s.aimX = 940;
    s.visitor = { species: speciesById("seatrout"), kg: 4.1, angle: 2.4, radius: 120, state: "approach", dip: 0 };
    s.bobber = { x: 940, y: 520, depth: 1, dist: 648, sweet: true };
    spawnRing(s, 940, 520, true); s.rings[0].r = 46;
  }
}
