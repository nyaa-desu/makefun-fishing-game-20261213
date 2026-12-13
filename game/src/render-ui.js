// render-ui.js — HUD, selectors, meters, title, catch card, logbook & shop,
// dawn summary, and the line/bobber/fish drawn over the scene. Parchment and
// dark wood panels, big type, UI kept out of the water where it can be.
import { W, H, MIRA_X, DECK_Y, timeOfNight, creelValue, dayWorth, bestCatch } from "./state.js";
import { SPOTS, spotById } from "./data-spots.js";
import { BAITS, GEAR, QUESTS, baitById } from "./data-gear.js";
import { SPECIES, speciesById, rarityStars, rarityName } from "./data-species.js";
import { drawFish } from "./art-fish.js";
import { rodTip } from "./art-scene.js";
import { depthName, castLandingX } from "./cast-and-bite.js";
import { fishFightPos, tensionLoad } from "./fight-reel.js";
import { questProgress, dawnGrade } from "./shop-and-log.js";
import { clamp } from "./rng.js";
import { audioMuted } from "./audio-synth.js";

export const FONT = "Georgia, 'Times New Roman', serif";
export function text(ctx, str, x, y, size = 20, color = "#f6e8c8", align = "left", weight = "bold") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(8,18,24,0.55)";
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function panel(ctx, x, y, w, h, fill = "rgba(24,34,44,0.88)") {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = "rgba(255,196,110,0.55)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = "rgba(255,220,170,0.16)"; ctx.lineWidth = 1; ctx.stroke();
}
function chip(ctx, x, y, w, h, label, sub, active, locked) {
  panel(ctx, x, y, w, h, active ? "rgba(122,74,26,0.92)" : "rgba(18,30,40,0.85)");
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), 19, locked ? "#8a97a3" : "#ffe9b8", "center");
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 15, 14, locked ? "#6d7a85" : "#cfe0da", "center", "normal");
}

// ---------- line, bobber, visitor, fighting fish ----------
export function drawLineAndFish(ctx, s) {
  const tip = rodTip(s);
  ctx.lineCap = "round";
  if (s.mode === "castfly" && s.castAnim) {
    const c = s.castAnim, p = clamp(c.t / c.dur, 0, 1);
    const x = c.fromX + (c.toX - c.fromX) * p;
    const y = c.fromY + (c.toY - c.fromY) * p - Math.sin(p * Math.PI) * 190;
    drawLine(ctx, tip, x, y, 0.25);
    drawBobber(ctx, x, y, 0);
  } else if ((s.mode === "wait") && s.bobber) {
    const v = s.visitor;
    const dip = v ? v.dip : 0;
    const by = s.bobber.y + Math.sin(s.t * 2.2) * 3 + dip * 17;
    drawLine(ctx, tip, s.bobber.x, by, 0.18 + dip * 0.4);
    drawBobber(ctx, s.bobber.x, by, dip);
    if (v && v.state !== "gone") {
      const fx = s.bobber.x + Math.cos(v.angle) * v.radius;
      const fy = s.bobber.y + 46 + Math.sin(v.angle) * 20;
      const dir = Math.cos(v.angle + Math.PI / 2) >= 0 ? 1 : -1;
      drawFish(ctx, v.species, fx, fy, 92 + v.kg * 7, dir, s.t, { alpha: 0.5 });
      if (v.state === "bite") {
        text(ctx, "!", s.bobber.x, by - 74 + Math.sin(s.t * 18) * 5, 64, "#ffd23e", "center");
        text(ctx, "STRIKE!  [SPACE]", s.bobber.x, by - 128, 30, "#ffe9b8", "center");
      } else if (v.state === "nibble") {
        text(ctx, "…nibble…", s.bobber.x, by - 62, 22, "#cfe0da", "center", "italic");
      }
    }
  } else if (s.mode === "fight" && s.fight) {
    const p = fishFightPos(s);
    const load = tensionLoad(s);
    const f = s.fight;
    const len = clamp(120 + f.kg * 13, 130, 330);
    // taut line, colour shifting with load, vibrating near the limit
    const vib = load > 0.8 ? Math.sin(s.t * 60) * 2.2 : 0;
    ctx.strokeStyle = load > 0.85 ? "#ff7a5c" : load > 0.62 ? "#ffd23e" : "rgba(240,248,240,0.92)";
    ctx.lineWidth = 2.6;
    const tilt = p.leaping ? -0.55 : Math.sin(s.t * 7) * 0.16;
    const mouthX = p.x - Math.cos(tilt) * len * 0.48;
    const mouthY = p.y + Math.sin(tilt) * len * 0.48;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, Math.min(tip.y, mouthY) - 26 + load * 40 + vib, mouthX, mouthY);
    ctx.stroke();
    drawFish(ctx, f.species, p.x, p.y, len, -1, s.t * 1.7, {
      tilt, bend: Math.sin(s.t * 11) * 0.3,
    });
    if (!p.leaping && Math.sin(s.t * 9) > 0.86) {
      ctx.fillStyle = "rgba(230,248,244,0.8)";
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(p.x - 60 + i * 30, 504 - Math.abs(Math.sin(i * 2 + s.t)) * 22, 4, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if ((s.mode === "charge" || s.mode === "aim") && s.visitor && s.bobber) {
    // a shadow already circling the sweet spot (dawn screenshot staging)
    const v = s.visitor;
    const fx = s.bobber.x + Math.cos(v.angle) * v.radius;
    const fy = s.bobber.y + 52 + Math.sin(v.angle) * 18;
    drawFish(ctx, v.species, fx, fy, 118, -1, s.t, { alpha: 0.55 });
  } else if (s.mode === "catch" && s.lastCatch) {
    const sp = speciesById(s.lastCatch.speciesId);
    drawLine(ctx, tip, 700, 392, 0.5);
    drawFish(ctx, sp, 760, 408, clamp(150 + s.lastCatch.kg * 12, 170, 340), -1, s.t, { tilt: -0.35 });
  }
}
function drawLine(ctx, tip, x, y, sag) {
  ctx.strokeStyle = "rgba(240,248,240,0.9)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag * 130, x, y);
  ctx.stroke();
}
function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = "#c93d2e"; ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#fdf3d8"; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "#7a2a1e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.lineTo(x, y - 24 - dip * 4); ctx.stroke();
  ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.arc(x, y - 26 - dip * 4, 4.5, 0, Math.PI * 2); ctx.fill();
}

// ---------- HUD ----------
export function drawHud(ctx, s) {
  panel(ctx, 18, 14, 1244, 58);
  text(ctx, "🏮 LANTERN TIDE", 38, 43, 25, "#ffd98a");
  const time = timeOfNight(s);
  text(ctx, `${spotById(s.spotId).name} · ${time.label} ${time.clock}`, 300, 43, 20, "#cfe0da", "left", "normal");
  text(ctx, `🎣 Caught ${s.caughtCount}`, 700, 43, 23, "#ffe9b8");
  text(ctx, `🧺 Creel ${creelValue(s)}c`, 862, 43, 23, "#ffe9b8");
  text(ctx, `🪙 ${s.coins}c`, 1032, 43, 23, "#ffd23e");
  text(ctx, `Casts ${s.castsLeft}`, 1136, 43, 20, "#cfe0da");
  // lamp-tax progress
  const frac = clamp((s.earned + creelValue(s)) / s.tax, 0, 1);
  ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.roundRect(38, 58, 420, 7, 4); ctx.fill();
  ctx.fillStyle = frac >= 1 ? "#9fe870" : "#ffc46e";
  ctx.beginPath(); ctx.roundRect(38, 58, 420 * frac, 7, 4); ctx.fill();
  text(ctx, `Lamp tax ${Math.min(s.earned + creelValue(s), s.tax)}/${s.tax}c`, 468, 62, 13, "#cfe0da", "left", "normal");
  if (audioMuted()) text(ctx, "🔇 M", 1228, 92, 17, "#8a97a3", "right");
  if (s.messageT > 0 && s.message) {
    const w = Math.min(920, 30 + s.message.length * 11.5);
    panel(ctx, (W - w) / 2, 84, w, 46, "rgba(58,40,18,0.92)");
    text(ctx, s.message, W / 2, 108, 21, "#ffe9b8", "center");
  }
}

export function drawAimUi(ctx, s) {
  s.clickRects = [];
  // aim marker + predicted landing while charging
  const ax = s.aimX;
  ctx.strokeStyle = "rgba(255,217,138,0.85)"; ctx.lineWidth = 2.5; ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.ellipse(ax, 514, 52, 13, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, `▼ ${depthName(s.mode === "charge" ? depthOf(s, castLandingX(s)) : depthOf(s, ax))}`, ax, 478, 19, "#ffd98a", "center");
  if (s.mode === "charge") {
    const lx = castLandingX(s);
    ctx.strokeStyle = Math.abs(lx - ax) < 46 ? "#9fe870" : "#ff9a7a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(lx, 514, 34, 10, 0, 0, Math.PI * 2); ctx.stroke();
    // trajectory dots
    ctx.fillStyle = "rgba(255,233,184,0.8)";
    for (let i = 1; i < 14; i++) {
      const p = i / 14;
      const x = (MIRA_X + 180) + (lx - MIRA_X - 180) * p;
      const y = 300 + (514 - 300) * p - Math.sin(p * Math.PI) * (90 + s.power * 1.1);
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    // power meter
    panel(ctx, 440, 584, 400, 52);
    text(ctx, "POWER", 462, 610, 19, "#ffd98a");
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.beginPath(); ctx.roundRect(548, 598, 268, 24, 8); ctx.fill();
    const g = ctx.createLinearGradient(548, 0, 816, 0);
    g.addColorStop(0, "#7ac74f"); g.addColorStop(0.7, "#ffd23e"); g.addColorStop(1, "#e05252");
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(548, 598, 268 * s.power / 100, 24, 8); ctx.fill();
    text(ctx, "release to cast!", 640, 652, 18, "#ffe9b8", "center", "italic");
  } else {
    text(ctx, "Aim ◀ ▶ / mouse · HOLD SPACE to charge · release to cast · B log & shop · H help",
      W / 2, 664, 21, "#ffe9b8", "center");
  }
  // spot chips (top-left under HUD) and bait chips (bottom-left)
  SPOTS.forEach((sp, i) => {
    const x = 18 + i * 196, y = 140, locked = s.earned + creelValue(s) < sp.unlock;
    chip(ctx, x, y, 186, 54, `${i + 1} ${sp.short}`, locked ? `🔒 earn ${sp.unlock}c` : sp.name, s.spotId === sp.id, locked);
    s.clickRects.push({ x, y, w: 186, h: 54, action: "spot", id: sp.id });
  });
  const windTxt = s.wind === 0 ? "Wind: calm" : `Wind: ${s.wind > 0 ? "→" : "←"} ${Math.abs(s.wind)}`;
  chip(ctx, 18, 204, 186, 44, windTxt, null, false, false);
  BAITS.forEach((b, i) => {
    const x = 18 + i * 158, y = H - 58;
    const n = b.id === "crumb" ? "∞" : (s.baitsOwned[b.id] ?? 0);
    chip(ctx, x, y, 148, 46, `${b.name.split(" ").slice(-1)[0]} ×${n}`, null, s.baitId === b.id, n === 0);
    s.clickRects.push({ x, y, w: 148, h: 46, action: "bait", id: b.id });
  });
  text(ctx, "Q/E bait", 982, H - 34, 17, "#cfe0da");
  // quest reminder
  const q = QUESTS.find((x) => !s.questsDone[x.id]);
  if (q) {
    const p = questProgress(s, q);
    panel(ctx, 902, 140, 360, 64, "rgba(58,40,18,0.88)");
    text(ctx, `📜 ${q.title}`, 922, 160, 19, "#ffd98a");
    text(ctx, `${q.giver} · ${p.have}/${p.need} · reward ${q.reward}c`, 922, 186, 17, "#e8dcc0", "left", "normal");
  }
}
const depthOf = (s, x) => { const d = (x - 430) / 780 + spotById(s.spotId).depthBias * 0.35; return d < 0.34 ? 0 : d < 0.68 ? 1 : 2; };

export function drawFightUi(ctx, s) {
  const f = s.fight, load = tensionLoad(s);
  if (s.shot !== 1) {
    panel(ctx, 330, 96, 620, 62);
    text(ctx, `${f.species.name}  ${rarityStars(f.species.rarity)}`, W / 2, 118, 27, "#ffe9b8", "center");
    text(ctx, `${f.kg.toFixed(2)} kg · ${f.dist.toFixed(1)} m out · stamina ${"▰".repeat(Math.ceil(clamp(f.stamina, 0, 1.6) * 5))}`,
      W / 2, 146, 19, "#cfe0da", "center", "normal");
  }
  // tension meter: safe / strain / snap zones
  panel(ctx, 340, 596, 600, 84);
  text(ctx, "LINE TENSION", 366, 620, 19, "#ffd98a");
  const bx = 366, bw = 548;
  ctx.fillStyle = "#3f7a4a"; ctx.fillRect(bx, 636, bw * 0.62, 24);
  ctx.fillStyle = "#c9a24d"; ctx.fillRect(bx + bw * 0.62, 636, bw * 0.23, 24);
  ctx.fillStyle = "#c93d2e"; ctx.fillRect(bx + bw * 0.85, 636, bw * 0.15, 24);
  const nx = bx + bw * clamp(load, 0, 1);
  ctx.fillStyle = "#fff8ea"; ctx.beginPath();
  ctx.moveTo(nx, 630); ctx.lineTo(nx - 9, 614); ctx.lineTo(nx + 9, 614); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, 632, 5, 32);
  text(ctx, "safe", bx + bw * 0.3, 648, 15, "#eaffea", "center");
  text(ctx, "SNAP!", bx + bw * 0.925, 648, 16, "#ffe9e0", "center");
  const prompt = f.phase === "surge" ? "⚠ SURGE — RELEASE! ⚠"
    : f.phase === "telegraph" ? "⚠ It's about to surge…"
    : f.tension < 0.13 ? "Too slack — REEL! (hook slipping)" : "HOLD SPACE to reel";
  text(ctx, prompt, W / 2, s.shot === 1 ? 574 : 186, 27, f.phase === "calm" && f.tension >= 0.13 ? "#ffe9b8" : "#ffb37a", "center");
  if (f.slack > 0.15) text(ctx, `slack ${"▰".repeat(Math.ceil(f.slack * 4))}`, W / 2, 700, 17, "#ff9a7a", "center");
}

export function drawTitle(ctx, s) {
  ctx.fillStyle = "rgba(4,16,24,0.34)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 92, 700, 150, "rgba(20,30,44,0.9)");
  text(ctx, "🏮 LANTERN TIDE 🏮", W / 2, 148, 62, "#ffd98a", "center");
  text(ctx, "Mira's Last Cast at Gullhollow", W / 2, 202, 29, "#ffe9b8", "center", "italic");
  panel(ctx, 330, 262, 620, 196);
  const lines = [
    "Mira lights Gullhollow's harbour lamps — and tonight",
    "the lamp tax is due: 400 coins by dawn, or the pier goes dark.",
    "",
    "16 species · 4 spots · 3 times of night · 6 baits",
    "9 tackle upgrades · 3 orders from Old Tam & Wren",
    "24 casts, dusk to dawn. Read the bite. Mind the surge.",
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 296 + i * 27, 20, i === 3 || i === 4 ? "#ffd98a" : "#e8dcc0", "center", i < 2 ? "normal" : "bold"));
  panel(ctx, 390, 478, 500, 118);
  text(ctx, "HOW TO PLAY", W / 2, 502, 21, "#ffd98a", "center");
  text(ctx, "Aim ◀▶/mouse · hold & release SPACE to cast", W / 2, 532, 19, "#e8dcc0", "center", "normal");
  text(ctx, "Press SPACE on the big dip · hold to reel, release on surges", W / 2, 558, 19, "#e8dcc0", "center", "normal");
  text(ctx, "1–4 spots · Q/E bait · B log & shop · M mute · H help", W / 2, 584, 19, "#e8dcc0", "center", "normal");
  const pulse = 0.75 + Math.sin(s.t * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, "▶  PRESS ENTER / CLICK TO FISH  ◀", W / 2, 648, 30, "#ffd23e", "center");
  ctx.globalAlpha = 1;
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch, sp = speciesById(c.speciesId);
  panel(ctx, 760, 120, 450, 330, "rgba(246,232,200,0.96)");
  text(ctx, c.isNew ? "✦ NEW SPECIES! ✦" : "CAUGHT!", 985, 158, 30, c.isNew ? "#b4522e" : "#5d422a", "center");
  text(ctx, sp.name, 985, 202, 34, "#2c2016", "center");
  text(ctx, `${rarityStars(sp.rarity)}  ${rarityName(sp.rarity)}`, 985, 238, 22, "#a8761e", "center");
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm · worth ${c.value} coins`, 985, 278, 23, "#3a2c1c", "center");
  text(ctx, sp.note, 985, 322, 17, "#5d4c36", "center", "italic");
  text(ctx, `Creel: ${s.caughtCount} caught tonight · ${creelValue(s)}c unsold`, 985, 366, 20, "#3a2c1c", "center");
  text(ctx, "ENTER / click — cast again · B — sell & shop", 985, 408, 18, "#7a5c2e", "center", "normal");
  if (c.isNew) {
    ctx.save(); ctx.translate(1120, 150); ctx.rotate(0.32);
    ctx.strokeStyle = "#c93d2e"; ctx.lineWidth = 4;
    ctx.strokeRect(-78, -24, 156, 48);
    text(ctx, "NEW!", 0, 0, 34, "#c93d2e", "center");
    ctx.restore();
  }
}

// ---------- logbook + shop ----------
export function drawLogShop(ctx, s) {
  ctx.fillStyle = "rgba(4,16,24,0.62)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 36, 84, 1208, 612, "rgba(22,32,42,0.97)");
  s.clickRects = [];
  text(ctx, "📖 Mira's Logbook", 64, 118, 30, "#ffd98a");
  const found = Object.keys(s.logbook).length;
  text(ctx, `${found}/16 species found`, 64, 150, 18, "#cfe0da", "left", "normal");
  // species grid 4x4
  SPECIES.forEach((sp, i) => {
    const gx = 64 + (i % 4) * 148, gy = 172 + Math.floor(i / 4) * 104;
    const log = s.logbook[sp.id];
    panel(ctx, gx, gy, 140, 96, log ? "rgba(58,48,28,0.92)" : "rgba(14,24,34,0.9)");
    ctx.save(); ctx.beginPath(); ctx.roundRect(gx + 3, gy + 3, 134, 58, 10); ctx.clip();
    drawFish(ctx, sp, gx + 70, gy + 34, 86, 1, s.t, { silhouette: !log, alpha: log ? 1 : 0.85 });
    ctx.restore();
    text(ctx, log ? sp.name.replace("The Gullhollow ", "") : "???", gx + 70, gy + 70, 14.5, log ? "#ffe9b8" : "#5d6d7a", "center");
    text(ctx, log ? `×${log.count} · best ${log.bestKg.toFixed(1)}kg` : rarityStars(sp.rarity),
      gx + 70, gy + 87, 13, "#cfe0da", "center", "normal");
  });
  // ledger (what the day was worth)
  const lx = 680;
  text(ctx, "🧾 Tonight's Ledger — what the day was worth", lx, 118, 24, "#ffd98a");
  const rows = s.ledger.slice(-7);
  if (!rows.length) text(ctx, "Nothing caught yet. The lamps wait.", lx, 156, 18, "#8a97a3", "left", "normal");
  rows.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    text(ctx, `${sp.name}`, lx, 152 + i * 25, 18, "#e8dcc0", "left", "normal");
    text(ctx, `${c.kg.toFixed(2)}kg`, lx + 300, 152 + i * 25, 18, "#cfe0da", "right", "normal");
    text(ctx, `${c.value}c`, lx + 380, 152 + i * 25, 18, "#ffd23e", "right");
  });
  const ly = 152 + Math.max(rows.length, 1) * 25 + 6;
  ctx.strokeStyle = "rgba(255,196,110,0.6)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 400, ly); ctx.stroke();
  text(ctx, `Day's worth so far: ${dayWorth(s)} coins`, lx, ly + 26, 23, "#ffd98a");
  text(ctx, `Caught ${s.caughtCount} · sold ${s.soldCount} · creel ${creelValue(s)}c · purse ${s.coins}c`,
    lx, ly + 56, 18, "#cfe0da", "left", "normal");
  chip(ctx, lx, ly + 76, 400, 48, `Sell creel to Old Tam  (+${creelValue(s)}c)`, null, creelValue(s) > 0, creelValue(s) === 0);
  s.clickRects.push({ x: lx, y: ly + 76, w: 400, h: 48, action: "sell" });
  // quests, below the sell button
  const qy = ly + 148;
  text(ctx, "📜 Orders — click to claim", lx, qy, 21, "#ffd98a");
  QUESTS.forEach((q, i) => {
    const p = questProgress(s, q), done = s.questsDone[q.id];
    const y = qy + 20 + i * 40;
    chip(ctx, lx, y, 400, 38, done ? `✓ ${q.title}` : `${q.title}  ${p.have}/${p.need}`,
      null, p.done && !done, done);
    text(ctx, `${q.reward}c`, lx + 384, y + 19, 17, "#ffd23e", "right");
    s.clickRects.push({ x: lx, y, w: 400, h: 38, action: "quest", id: q.id });
  });
  // Wren's tackle shelf along the bottom
  text(ctx, "🪝 Wren's Tackle — click to buy (rod / line / lantern, in order)", 64, 606, 20, "#ffd98a");
  const SHORT = { rod1:"Ashwood Rod", rod2:"Split-Cane", rod3:"Lamp Rod", line1:"Waxed Line",
    line2:"Silk Line", line3:"Bell-Wire", lamp1:"Trimmed Wick", lamp2:"Storm Lamp", lamp3:"Beacon" };
  GEAR.forEach((g, i) => {
    const x = 64 + i * 132, y = 624;
    const owned = s.gearOwned[g.id];
    panel(ctx, x, y, 124, 50, owned ? "rgba(122,74,26,0.92)" : "rgba(18,30,40,0.85)");
    text(ctx, owned ? `✓ ${SHORT[g.id]}` : SHORT[g.id], x + 62, y + 17, 15.5,
      owned ? "#ffe9b8" : s.coins < g.price ? "#8a97a3" : "#ffe9b8", "center");
    text(ctx, owned ? "owned" : `${g.price} coins`, x + 62, y + 36, 14, "#cfe0da", "center", "normal");
    s.clickRects.push({ x, y, w: 124, h: 50, action: "gear", id: g.id });
  });
  text(ctx, "B / ESC — back to fishing · buy bait: Shift+Q/E (5 at a time) or click an empty bait chip",
    64, 684, 15, "#8a97a3", "left", "normal");
}

export function drawDawn(ctx, s) {
  ctx.fillStyle = "rgba(20,16,30,0.45)"; ctx.fillRect(0, 0, W, H);
  const { worth, paid, grade } = dawnGrade(s);
  const best = bestCatch(s);
  panel(ctx, 340, 96, 600, 470, "rgba(24,32,46,0.95)");
  text(ctx, "🌅 DAWN OVER GULLHOLLOW", W / 2, 142, 34, "#ffd98a", "center");
  text(ctx, paid ? "The lamp tax is PAID. The pier stays lit! 🏮" : "Short of the tax… the lamps dim, but Mira will fish again.",
    W / 2, 190, 21, paid ? "#9fe870" : "#ffb37a", "center");
  const rows = [
    ["Fish caught", `${s.caughtCount}  (${Object.keys(s.logbook).length}/16 species)`],
    ["What the day was worth", `${dayWorth(s)} coins`],
    ["Coins earned & sold", `${s.earned}c  ·  creel ${creelValue(s)}c`],
    ["Best catch", best ? `${speciesById(best.speciesId).name} — ${best.value}c` : "—"],
    ["Escaped / snapped", `${s.escaped} / ${s.snapped}`],
    ["Orders filled", `${Object.keys(s.questsDone).length}/3`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 410, 242 + i * 40, 21, "#cfe0da", "left", "normal");
    text(ctx, v, 870, 242 + i * 40, 21, "#ffe9b8", "right");
  });
  ctx.save(); ctx.translate(830, 150); ctx.rotate(0.2);
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
  text(ctx, grade, 0, 2, 54, "#ffd23e", "center");
  ctx.restore();
  text(ctx, "ENTER — fish another tide", W / 2, 522, 24, "#ffd23e", "center");
}

export function drawHelp(ctx, s) {
  ctx.fillStyle = "rgba(4,16,24,0.66)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 110, 600, 480);
  text(ctx, "How to fish Lantern Tide", W / 2, 150, 30, "#ffd98a", "center");
  const lines = [
    "🎯 AIM — ◀ ▶ / A D / mouse. Farther = deeper water.",
    "🎣 CAST — hold SPACE (or mouse), release in the sweet spot.",
    "     Wind pushes the cast; watch the arrow by the spots.",
    "👀 BITE — a shadow circles, nibbles dip the bobber…",
    "     press SPACE only on the BIG dip and the “!”.",
    "     Early scares it; late loses it; perfect hooks hold fast.",
    "💪 FIGHT — hold SPACE to reel. When it telegraphs a surge,",
    "     RELEASE or the line snaps. Too slack and the hook falls out.",
    "🧺 SELL & BUY — B opens logbook/shop: sell to Old Tam,",
    "     buy Wren's rods, lines and lanterns, fill orders.",
    "🏮 GOAL — earn the 400c lamp tax in 24 casts, dusk to dawn.",
    "     Spots unlock as you earn; species change with spot,",
    "     time of night, depth and bait. M mute · P pause.",
  ];
  lines.forEach((l, i) => text(ctx, l, 386, 196 + i * 29, 19, "#e8dcc0", "left", "normal"));
  text(ctx, "H / ESC — close", W / 2, 562, 19, "#ffd98a", "center");
}

export function drawFloaters(ctx, s) {
  for (const f of s.floaters) {
    ctx.globalAlpha = clamp(1.6 - f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, f.size, f.color, "center");
  }
  ctx.globalAlpha = 1;
}
export { DECK_Y };
