// shop-and-log.js — Old Tam buys the creel and sets orders; Wren sells tackle.
// The logbook records every species found, best weights, and the day ledger:
// each catch and its value, and what the whole day was worth.
import { GEAR, BAITS, QUESTS, gearById, baitById } from "./data-gear.js";
import { speciesById } from "./data-species.js";
import { creelValue, dayWorth, say, timeOfNight } from "./state.js";
import { sfx } from "./audio-synth.js";

export function recordCatch(s) {
  const f = s.fight;
  const entry = {
    speciesId: f.species.id, kg: f.kg, cm: f.cm, value: f.value,
    timeId: timeOfNight(s).id, spotId: s.spotId, quality: f.quality,
  };
  const isNew = !s.logbook[f.species.id];
  s.creel.push(entry); s.ledger.push(entry); s.caughtCount++;
  const log = s.logbook[f.species.id] ?? { count: 0, bestKg: 0 };
  log.count++; log.bestKg = Math.max(log.bestKg, f.kg);
  s.logbook[f.species.id] = log;
  s.lastCatch = { ...entry, isNew };
  sfx.catchJingle(f.species.rarity);
  return entry;
}

export function sellCreel(s) {
  const total = creelValue(s);
  if (total <= 0) { say(s, "Old Tam peers in. “Empty creel, empty purse, Mira.”"); sfx.deny(); return 0; }
  s.coins += total; s.earned += total; s.soldCount += s.creel.length;
  say(s, `Old Tam counts out ${total} coins. “Lamp tax won't know what hit it.”`, 3.2);
  s.creel = [];
  sfx.coin();
  return total;
}

export function buyGear(s, gearId) {
  const g = gearById(gearId);
  if (!g || s.gearOwned[gearId]) return false;
  const lower = GEAR.filter((x) => x.line === g.line && x.tier < g.tier);
  if (lower.some((x) => !s.gearOwned[x.id])) { say(s, `Wren taps the shelf. “Start with the ${lower[0].name}, love.”`); sfx.deny(); return false; }
  if (s.coins < g.price) { say(s, `Wren shakes her head. “${g.price} coins. You're short, Mira.”`); sfx.deny(); return false; }
  s.coins -= g.price; s.gearOwned[gearId] = true;
  say(s, `Bought: ${g.name}. ${g.blurb}`, 3.2);
  sfx.buy();
  return true;
}

export function buyBait(s, baitId, n = 5) {
  const b = baitById(baitId);
  const cost = b.price * n;
  if (b.price === 0) { s.baitId = baitId; return true; }
  if (s.coins < cost) { say(s, `Not enough coins for ${n}× ${b.name} (${cost}c).`); sfx.deny(); return false; }
  s.coins -= cost;
  s.baitsOwned[baitId] = (s.baitsOwned[baitId] ?? 0) + n;
  s.baitId = baitId;
  say(s, `Bought ${n}× ${b.name} for ${cost} coins.`);
  sfx.buy();
  return true;
}

export function questProgress(s, quest) {
  const need = quest.need;
  const pool = [...s.creel, ...s.ledger.filter((c) => !s.creel.includes(c))];
  const matches = pool.filter((c) => {
    if (need.species && c.speciesId !== need.species) return false;
    if (need.minKg && c.kg < need.minKg) return false;
    if (need.minRarity && speciesById(c.speciesId).rarity < need.minRarity) return false;
    return true;
  });
  return { have: Math.min(matches.length, need.count), need: need.count, done: matches.length >= need.count };
}

export function claimQuest(s, questId) {
  const q = QUESTS.find((x) => x.id === questId);
  if (!q || s.questsDone[questId]) return false;
  if (!questProgress(s, q).done) { say(s, `${q.giver}: “Not yet, Mira. ${q.text}”`); sfx.deny(); return false; }
  s.questsDone[questId] = true;
  s.coins += q.reward; s.earned += q.reward;
  say(s, `Order filled: ${q.title} — +${q.reward} coins!`, 3.4);
  sfx.quest();
  return true;
}

export function dawnGrade(s) {
  const worth = dayWorth(s) + Object.keys(s.questsDone).length * 40;
  const paid = s.earned + creelValue(s) >= s.tax;
  const grade = worth >= 1500 ? "S" : worth >= 950 ? "A" : worth >= 600 ? "B" : worth >= 350 ? "C" : "D";
  return { worth, paid, grade };
}
export { BAITS, GEAR, QUESTS };
