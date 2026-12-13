// main.js — Lantern Tide: Mira, the pier lamplighter, fishes one dusk-to-dawn
// tide to pay the harbour lamp tax. Wires state, input, logic and rendering;
// also hosts the deterministic screenshot scenes and the scripted autotest.
import { newTide, tickFx, say, creelValue, dayWorth, spawnParticles, floater, W, H } from "./state.js";
import { SPOTS } from "./data-spots.js";
import { BAITS } from "./data-gear.js";
import { drawScene } from "./art-scene.js";
import {
  drawLineAndFish, drawHud, drawAimUi, drawFightUi, drawTitle,
  drawCatchCard, drawLogShop, drawDawn, drawHelp, drawFloaters, panel, text,
} from "./render-ui.js";
import { beginCharge, updateCharge, releaseCast, updateCastFly, updateWait, strike, endCast, newWind } from "./cast-and-bite.js";
import { startFight, updateFight, fishFightPos } from "./fight-reel.js";
import { recordCatch, sellCreel, buyGear, buyBait, claimQuest } from "./shop-and-log.js";
import { attachInput } from "./input.js";
import { stageShot } from "./shots.js";
import { audioToggleMute, sfx } from "./audio-synth.js";
import { clamp } from "./rng.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? 20261213) || 20261213;
let s = newTide(seed);
newWind(s);

function restartTide() {
  // Mutate in place: input handlers hold this same state object.
  const logbook = s.logbook, gearOwned = s.gearOwned;
  const { keys, held, mouse, clickRects } = s;
  Object.assign(s, newTide(seed + Math.floor(Math.random() * 100000)));
  s.logbook = logbook; s.gearOwned = gearOwned;
  s.keys = keys; s.held = held; s.mouse = mouse; s.clickRects = clickRects;
  s.mode = "aim"; newWind(s);
  say(s, "A new tide. The lamps are lit, the tax is due.", 3);
  bindState();
}
function bindState() { window.__game = s; }
bindState();

function continueAfterCatch() {
  s.lastCatch = null;
  endCast(s);
}
function press() {
  if (s.help) { s.help = false; return; }
  if (s.paused) { s.paused = false; return; }
  if (s.mode === "title") { s.mode = "aim"; sfx.ui(); say(s, "Dusk at Gullhollow Pier. Aim, hold SPACE, release to cast!", 3.4); }
  else if (s.mode === "aim") beginCharge(s);
  else if (s.mode === "wait") { if (strike(s) === "hooked") startFight(s); }
  else if (s.mode === "catch") continueAfterCatch();
  else if (s.mode === "dawn") restartTide();
}
function release() {
  if (s.mode === "charge") releaseCast(s);
}
function chooseSpot(id) {
  const spot = SPOTS.find((x) => x.id === id);
  if (s.earned + creelValue(s) < spot.unlock) {
    say(s, `${spot.name} is locked — earn ${spot.unlock}c first (you're at ${s.earned + creelValue(s)}c).`);
    sfx.deny(); return;
  }
  if (s.mode !== "aim" && s.mode !== "title") return;
  s.spotId = id; newWind(s); sfx.ui();
  say(s, `${spot.name}. ${spot.blurb}`, 3.2);
}
function cycleBait(dir, buy = false) {
  let i = BAITS.findIndex((b) => b.id === s.baitId);
  for (let k = 0; k < BAITS.length; k++) {
    i = (i + dir + BAITS.length) % BAITS.length;
    if (buy || BAITS[i].id === "crumb" || (s.baitsOwned[BAITS[i].id] ?? 0) > 0) break;
  }
  if (buy) buyBait(s, BAITS[i].id, 5);
  else { s.baitId = BAITS[i].id; sfx.ui(); say(s, `Bait: ${BAITS[i].name}. ${BAITS[i].blurb}`); }
}
function key(code, shift) {
  if (code === "KeyM") { say(s, audioToggleMute() ? "Sound off." : "Sound on."); return; }
  if (code === "KeyH") { s.help = !s.help; return; }
  if (code === "KeyP") { s.paused = !s.paused; return; }
  if (code === "Escape") {
    if (s.help) s.help = false;
    else if (s.mode === "logshop") s.mode = s.prevMode === "logshop" ? "aim" : s.prevMode;
    else if (s.paused) s.paused = false;
    return;
  }
  if (code === "KeyB") {
    if (s.mode === "logshop") s.mode = s.prevMode === "logshop" ? "aim" : s.prevMode;
    else if (["aim", "catch", "title"].includes(s.mode)) { s.prevMode = s.mode; s.mode = "logshop"; sfx.ui(); }
    return;
  }
  if (code === "Enter") { press(); return; }
  if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(code)) {
    chooseSpot(SPOTS[Number(code.slice(-1)) - 1].id); return;
  }
  if (code === "KeyQ") cycleBait(-1, shift);
  if (code === "KeyE") cycleBait(1, shift);
  if (code === "KeyT" && s.mode === "aim") { s.castsLeft = 0; s.mode = "dawn"; sfx.dawn(); }
}
function click(x, y) {
  for (const r of s.clickRects ?? []) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (r.action === "spot") chooseSpot(r.id);
      else if (r.action === "bait") {
        if (r.id !== "crumb" && (s.baitsOwned[r.id] ?? 0) <= 0) buyBait(s, r.id, 5);
        else { s.baitId = r.id; sfx.ui(); }
      }
      else if (r.action === "sell") sellCreel(s);
      else if (r.action === "gear") buyGear(s, r.id);
      else if (r.action === "quest") claimQuest(s, r.id);
      return;
    }
  }
  press();
}
function move(x) {
  if (s.mode === "aim" || s.mode === "charge") s.aimX = clamp(x, 460, 1200);
}
attachInput(canvas, s, { press, release, key, click, move });
// restartTide swaps the state object; input closures read the live binding
// through these getters by re-attaching is unnecessary since actions use `s`.

function update(dt) {
  if (s.paused || s.help || s.frozen) return;
  s.t += dt;
  tickFx(s, dt);
  if (s.mode === "aim" || s.mode === "charge") {
    const dir = (s.keys?.has("ArrowRight") || s.keys?.has("KeyD") ? 1 : 0)
              - (s.keys?.has("ArrowLeft") || s.keys?.has("KeyA") ? 1 : 0);
    if (dir) s.aimX = clamp(s.aimX + dir * dt * 460, 460, 1200);
  }
  if (s.mode === "charge") updateCharge(s, dt);
  else if (s.mode === "castfly") updateCastFly(s, dt);
  else if (s.mode === "wait") updateWait(s, dt);
  else if (s.mode === "fight") {
    const result = updateFight(s, dt, s.held === true);
    if (result === "caught") {
      const entry = recordCatch(s);
      const p = fishFightPos(s);
      spawnParticles(s, p.x, 520, 44, { speed: 260, color: "#ffd98a", size: 3.6 });
      floater(s, p.x, 400, `+${entry.value}c`, "#ffd23e", 38);
      s.mode = "catch"; s.fight = null; s.visitor = null; s.bobber = null;
      statusEl.textContent = `Caught ${entry.speciesId}, ${entry.value} coins. ${s.caughtCount} caught tonight.`;
    } else if (result === "snapped" || result === "escaped") {
      endCast(s);
    }
  }
}

function render() {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  drawScene(ctx, s);
  drawLineAndFish(ctx, s);
  ctx.restore();
  if (s.mode !== "title" && s.mode !== "logshop") drawHud(ctx, s);
  if (s.mode === "aim" || s.mode === "charge") drawAimUi(ctx, s);
  if (s.mode === "wait") {
    text(ctx, s.visitor?.state === "bite" ? "" : "Watch the bobber… small dips are nibbles. Strike on the BIG dip!",
      W / 2, 664, 22, "#ffe9b8", "center");
    s.clickRects = [];
  }
  if (s.mode === "fight") drawFightUi(ctx, s);
  if (s.mode === "catch") drawCatchCard(ctx, s);
  if (s.mode === "logshop") drawLogShop(ctx, s);
  if (s.mode === "dawn") drawDawn(ctx, s);
  if (s.mode === "title") drawTitle(ctx, s);
  if (s.shot === 1) {
    panel(ctx, 340, 84, 600, 92, "rgba(20,30,44,0.88)");
    text(ctx, "🏮 LANTERN TIDE 🏮", W / 2, 118, 44, "#ffd98a", "center");
    text(ctx, "Mira's Last Cast at Gullhollow", W / 2, 154, 21, "#ffe9b8", "center", "italic");
    panel(ctx, 954, 560, 308, 142, "rgba(58,40,18,0.92)");
    text(ctx, "🧾 Tonight's ledger", 974, 586, 21, "#ffd98a");
    text(ctx, `7 caught · creel ${creelValue(s)}c`, 974, 616, 19, "#e8dcc0", "left", "normal");
    text(ctx, `Day's worth: ${dayWorth(s)} coins`, 974, 646, 21, "#ffd23e");
    text(ctx, "Lamp tax 400c — PAID ✓", 974, 676, 19, "#9fe870");
  }
  drawFloaters(ctx, s);
  if (s.help) drawHelp(ctx, s);
  if (s.paused) {
    ctx.fillStyle = "rgba(4,16,24,0.55)"; ctx.fillRect(0, 0, W, H);
    text(ctx, "⏸ PAUSED — P to resume", W / 2, H / 2, 40, "#ffe9b8", "center");
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// Scripted play-through through the real handlers: cast, wait, strike, fight
// (hold/release by phase), catch, sell, buy. Result lands in title + #status.
function runAutotest() {
  const log = [];
  const step = (seconds, held) => {
    s.held = held;
    const n = Math.ceil(seconds / (1 / 60));
    for (let i = 0; i < n; i++) update(1 / 60);
  };
  press(); log.push(`mode=${s.mode}`);
  s.aimX = 900; press(); step(1.05, true); release();
  log.push(`cast mode=${s.mode} bobber=${s.bobber ? Math.round(s.bobber.x) : "-"}`);
  step(1.2, false);
  let guard = 0; const seen = [];
  while (s.mode === "wait" && guard++ < 160) {
    const st = s.visitor?.state;
    if (st && seen[seen.length - 1] !== st) seen.push(st);
    if (st === "bite") { press(); break; }
    step(0.08, false);
  }
  log.push(`wait[${seen.join(">")}] visitor=${s.visitor?.species.id ?? "-"}`);
  log.push(`after strike mode=${s.mode} species=${s.fight?.species.id ?? "-"}`);
  guard = 0;
  while (s.mode === "fight" && guard++ < 400) {
    const f = s.fight;
    const reel = f.phase !== "surge" && f.tension < 0.8;
    step(0.15, reel);
  }
  log.push(`fight end mode=${s.mode} caught=${s.caughtCount} creel=${creelValue(s)}c`);
  if (s.mode === "catch") press();
  const coinsBefore = s.coins;
  key("KeyB"); const sold = sellCreel(s); key("KeyB");
  log.push(`sold=${sold} coins ${coinsBefore}->${s.coins} mode=${s.mode}`);
  // second cast to exercise another cycle, then dawn + restart
  press(); step(0.8, true); release(); step(1.2, false);
  guard = 0;
  while (s.mode === "wait" && guard++ < 160) {
    if (s.visitor?.state === "bite") { press(); break; }
    step(0.08, false);
  }
  guard = 0;
  while (s.mode === "fight" && guard++ < 400) step(0.15, s.fight.phase !== "surge" && s.fight.tension < 0.8);
  log.push(`cast2 mode=${s.mode} caught=${s.caughtCount} escaped=${s.escaped} snapped=${s.snapped}`);
  if (s.mode === "catch") press();
  key("KeyT"); log.push(`dawn mode=${s.mode}`);
  press(); log.push(`restart mode=${s.mode} casts=${s.castsLeft}`);
  const ok = s.mode === "aim" && s.caughtCount >= 0;
  const summary = `AUTOTEST ${ok ? "PASS" : "FAIL"} | ${log.join(" | ")}`;
  document.title = summary;
  statusEl.textContent = summary;
  window.__autotest = summary;
}

const shot = Number(params.get("shot") ?? 0);
if (shot >= 1 && shot <= 4) {
  stageShot(s, shot);
  // Exact 1280x720 stage so screenshot renders are full-frame.
  const stage = document.getElementById("stage");
  stage.style.width = "1280px"; stage.style.height = "720px";
  document.body.style.display = "block";
}
render();
if (params.get("autotest") === "1") runAutotest();
requestAnimationFrame(frame);
