// art-scene.js — Gullhollow at night: gradient sky, moon and its road on the
// water, lighthouse, layered sea, the four spots' foregrounds, lantern glow,
// and Mira the lamplighter with her rod. Warm amber against deep teal.
import { W, H, HORIZON, DECK_Y, MIRA_X, timeOfNight } from "./state.js";
import { spotById, DAWN_SKY, MIDNIGHT_SKY } from "./data-spots.js";
import { clamp, lerp } from "./rng.js";

const starAt = (i) => {
  const x = ((i * 2654435761) >>> 0) % W;
  const y = ((i * 40503 + 12345) >>> 0) % 330;
  return [x, y, 0.4 + (((i * 97) % 10) / 10) * 0.6];
};

export function skyColors(s) {
  const time = timeOfNight(s).id;
  if (s.shot === 4 || time === "dawn") return DAWN_SKY;
  if (time === "midnight") return MIDNIGHT_SKY;
  return spotById(s.spotId).sky;
}

export function drawScene(ctx, s) {
  const spot = spotById(s.spotId);
  const [top, mid, low] = skyColors(s);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  sky.addColorStop(0, top); sky.addColorStop(0.62, mid); sky.addColorStop(1, low);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 30);

  const dawn = timeOfNight(s).id === "dawn" || s.shot === 4;
  // stars fade as dawn comes
  ctx.fillStyle = "#ffeecf";
  for (let i = 0; i < 130; i++) {
    const [x, y, a] = starAt(i);
    ctx.globalAlpha = a * (dawn ? 0.25 : 0.9) * (0.6 + 0.4 * Math.sin(s.t * 1.7 + i));
    ctx.fillRect(x, y, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;

  drawMoon(ctx, s, dawn);
  drawClouds(ctx, s);
  drawHeadland(ctx, s);
  drawSea(ctx, s, spot);
  drawSpotForeground(ctx, s, spot);
  drawLanterns(ctx, s);
  drawMira(ctx, s);
  drawFx(ctx, s);
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,10,16,0.42)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

function drawMoon(ctx, s, dawn) {
  const x = 1010, y = dawn ? 330 : 128, r = 46;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
  glow.addColorStop(0, dawn ? "rgba(255,190,120,0.5)" : "rgba(255,240,200,0.42)");
  glow.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dawn ? "#ffd9a0" : "#fdf3d8";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(190,170,140,0.35)";
  for (const [dx, dy, rr] of [[-14, -8, 9], [12, 14, 7], [18, -16, 5], [-4, 20, 6]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2); ctx.fill();
  }
}

function drawClouds(ctx, s) {
  ctx.fillStyle = "rgba(24,34,66,0.55)";
  const bands = [[180, 92, 340], [640, 64, 420], [1080, 150, 300], [420, 168, 260]];
  for (let i = 0; i < bands.length; i++) {
    const [bx, by, bw] = bands[i];
    const x = ((bx + s.t * (4 + i * 2)) % (W + bw)) - bw / 2;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(x + (k - 2) * bw * 0.18, by + Math.sin(k * 2.1 + i) * 9, bw * 0.2, 17 - k * 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,170,110,0.13)";
    ctx.beginPath(); ctx.ellipse(x, by + 15, bw * 0.42, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(24,34,66,0.55)";
  }
}

function drawHeadland(ctx, s) {
  // distant headland + lighthouse with a turning beam
  ctx.fillStyle = "#16283f";
  ctx.beginPath();
  ctx.moveTo(0, HORIZON); ctx.lineTo(0, 392);
  ctx.quadraticCurveTo(180, 348, 360, 388); ctx.quadraticCurveTo(520, 416, 700, HORIZON);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#101f33";
  ctx.beginPath();
  ctx.moveTo(W, HORIZON); ctx.lineTo(W, 402);
  ctx.quadraticCurveTo(1120, 372, 980, 406); ctx.quadraticCurveTo(900, 424, 860, HORIZON);
  ctx.closePath(); ctx.fill();
  const lx = 1188, ly = 402;
  ctx.fillStyle = "#e8ddc8"; ctx.fillRect(lx - 9, ly - 74, 18, 74);
  ctx.fillStyle = "#b4522e"; ctx.fillRect(lx - 9, ly - 58, 18, 13); ctx.fillRect(lx - 9, ly - 32, 18, 13);
  ctx.fillStyle = "#22303c"; ctx.fillRect(lx - 12, ly - 88, 24, 15);
  const beamA = 2.86 + Math.sin(s.t * 0.35) * 0.22;
  const beam = ctx.createLinearGradient(lx, ly - 80, lx + Math.cos(beamA) * 420, ly - 80 + Math.sin(beamA) * 420);
  beam.addColorStop(0, "rgba(255,230,170,0.34)"); beam.addColorStop(1, "rgba(255,230,170,0)");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(lx, ly - 80);
  ctx.lineTo(lx + Math.cos(beamA - 0.07) * 430, ly - 80 + Math.sin(beamA - 0.07) * 430);
  ctx.lineTo(lx + Math.cos(beamA + 0.07) * 430, ly - 80 + Math.sin(beamA + 0.07) * 430);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffe9b8"; ctx.beginPath(); ctx.arc(lx, ly - 80, 6, 0, Math.PI * 2); ctx.fill();
}

function drawSea(ctx, s, spot) {
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, spot.sea[0]); sea.addColorStop(0.35, spot.sea[1]); sea.addColorStop(1, "#03141f");
  ctx.fillStyle = sea; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // sunset/moon road: broken bright dashes under the moon
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 8 + i * 6.2;
    const spread = 26 + i * 4.6;
    const x = 1010 + Math.sin(i * 12.9898) * spread + Math.sin(s.t * 1.3 + i) * 7;
    ctx.fillStyle = `rgba(255,214,150,${0.2 - i * 0.003})`;
    ctx.fillRect(x - spread * 0.22, y, spread * 0.44, 2.4);
  }
  // layered wave strokes with foam flecks
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 26 + row * 32;
    ctx.strokeStyle = `rgba(190,230,230,${0.1 + row * 0.022})`;
    ctx.lineWidth = 2 + row * 0.35;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.012 + s.t * (0.9 + row * 0.14) + row * 1.7) * (3 + row);
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // underwater depth darkening at the bottom
  const deep = ctx.createLinearGradient(0, 560, 0, H);
  deep.addColorStop(0, "rgba(2,16,26,0)"); deep.addColorStop(1, "rgba(2,16,26,0.55)");
  ctx.fillStyle = deep; ctx.fillRect(0, 560, W, H - 560);
}

function drawSpotForeground(ctx, s, spot) {
  if (spot.id === "pier" || spot.id === "wreck") drawPier(ctx, s, spot.id === "wreck");
  if (spot.id === "reedbed") { drawPier(ctx, s, false); drawReeds(ctx, s); }
  if (spot.id === "rocks") drawRocks(ctx, s);
  if (spot.id === "wreck") drawWreck(ctx, s);
}

function drawPier(ctx, s, broken) {
  // deck planks from the left, posts into the water, crates and a creel
  ctx.fillStyle = "#4a3421"; ctx.fillRect(0, DECK_Y, 392, 16);
  ctx.fillStyle = "#5d422a";
  for (let x = 4; x < 392; x += 34) ctx.fillRect(x, DECK_Y + 2, 29, 5);
  ctx.fillStyle = "rgba(255,196,110,0.16)"; ctx.fillRect(0, DECK_Y, 392, 3);
  ctx.fillStyle = "#33241a";
  for (const px of [36, 150, 264, 366]) {
    ctx.fillRect(px, DECK_Y + 14, 17, 190);
    ctx.fillStyle = "rgba(190,230,230,0.25)";
    ctx.fillRect(px - 6, DECK_Y + 96 + Math.sin(s.t * 1.4 + px) * 3, 29, 3);
    ctx.fillStyle = "#33241a";
  }
  if (broken) { ctx.fillStyle = "#3a2a1c"; ctx.fillRect(392, DECK_Y + 6, 46, 9); }
  // crates, barrel, creel basket beside Mira
  ctx.fillStyle = "#6b4c2e"; ctx.fillRect(58, DECK_Y - 46, 52, 46); ctx.fillRect(66, DECK_Y - 82, 40, 38);
  ctx.strokeStyle = "#3f2c1a"; ctx.lineWidth = 3;
  ctx.strokeRect(58, DECK_Y - 46, 52, 46); ctx.strokeRect(66, DECK_Y - 82, 40, 38);
  ctx.fillStyle = "#54402a"; ctx.beginPath(); ctx.ellipse(150, DECK_Y - 24, 24, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2e2013"; ctx.beginPath(); ctx.ellipse(150, DECK_Y - 24, 24, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#8a6a3d";
  ctx.beginPath(); ctx.moveTo(196, DECK_Y); ctx.lineTo(206, DECK_Y - 34); ctx.lineTo(244, DECK_Y - 34); ctx.lineTo(252, DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,40,18,0.7)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(200 + i * 3, DECK_Y - 8 - i * 8); ctx.lineTo(248 - i * 2, DECK_Y - 8 - i * 8); ctx.stroke(); }
}

function drawReeds(ctx, s) {
  for (let i = 0; i < 42; i++) {
    const x = 430 + ((i * 173) % 820);
    const hgt = 90 + ((i * 61) % 90);
    const sway = Math.sin(s.t * 1.1 + i * 1.3) * 7;
    ctx.strokeStyle = i % 3 ? "#2e5c46" : "#3f7a58"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, 640);
    ctx.quadraticCurveTo(x + sway * 0.4, 640 - hgt * 0.6, x + sway, 640 - hgt); ctx.stroke();
    if (i % 4 === 0) { ctx.fillStyle = "#7a5230"; ctx.fillRect(x + sway - 4, 640 - hgt - 26, 8, 30); }
  }
}

function drawWreck(ctx, s) {
  // the drowned brig's ribs and a tilted mast, right of frame
  ctx.strokeStyle = "#2e2117"; ctx.lineWidth = 19; ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const x = 880 + i * 62;
    ctx.beginPath(); ctx.moveTo(x, 640);
    ctx.quadraticCurveTo(x - 26, 520, x + 6 - i * 9, 452 + i * 16); ctx.stroke();
  }
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1010, 620); ctx.lineTo(1096, 330); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1052, 470); ctx.lineTo(1160, 430); ctx.stroke();
  ctx.fillStyle = "rgba(232,221,200,0.5)";
  ctx.beginPath(); ctx.moveTo(1052, 470); ctx.lineTo(1152, 434); ctx.lineTo(1108, 540); ctx.lineTo(1072, 520);
  ctx.closePath(); ctx.fill();
}

function drawRocks(ctx, s) {
  ctx.fillStyle = "#2c3542";
  const rocks = [[0, 720, 300, 250], [210, 720, 260, 190], [1050, 720, 330, 150], [1180, 720, 220, 210]];
  for (const [x, y, w, h] of rocks) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.28, y - h * 0.72);
    ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.34, y - h * 0.6); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,196,110,0.14)";
    ctx.beginPath(); ctx.moveTo(x - w * 0.28, y - h * 0.72); ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.1, y - h * 0.55);
    ctx.closePath(); ctx.fill(); ctx.fillStyle = "#2c3542";
  }
  // foam collars
  ctx.strokeStyle = "rgba(220,245,240,0.5)"; ctx.lineWidth = 3;
  for (const [x, , w] of rocks) {
    ctx.beginPath(); ctx.ellipse(x, 668 + Math.sin(s.t * 1.6 + x) * 4, w * 0.42, 12, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  // a flat standing rock for Mira (deck level)
  ctx.fillStyle = "#39434f";
  ctx.beginPath(); ctx.moveTo(150, 720); ctx.lineTo(196, DECK_Y + 6); ctx.lineTo(392, DECK_Y + 6); ctx.lineTo(452, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,196,110,0.18)"; ctx.fillRect(196, DECK_Y + 2, 196, 5);
}

export function lanternPositions(s) {
  return s.spotId === "rocks" ? [[240, 392], [1120, 470]] : [[96, 356], [352, 372], [640, 0]];
}

function drawLanterns(ctx, s) {
  const posts = s.spotId === "rocks" ? [[240, DECK_Y]] : [[96, DECK_Y], [352, DECK_Y]];
  for (const [x, base] of posts) {
    ctx.fillStyle = "#2c2016"; ctx.fillRect(x - 4, base - 128, 8, 128);
    ctx.fillRect(x - 4, base - 128, 34, 7);
    drawLantern(ctx, x + 30, base - 108, s.t);
  }
  if (s.spotId === "rocks") {
    ctx.fillStyle = "#2c2016"; ctx.fillRect(1116, 470, 8, 118);
    drawLantern(ctx, 1120, 452, s.t + 2);
  }
  // fireflies / drifting sparks
  ctx.fillStyle = "#ffd98a";
  for (let i = 0; i < 16; i++) {
    const x = 120 + ((i * 211 + Math.sin(s.t * 0.6 + i * 2.4) * 60) % 1040);
    const y = 330 + ((i * 67) % 150) + Math.cos(s.t * 0.9 + i) * 14;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(s.t * 1.8 + i * 1.7));
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawLantern(ctx, x, y, t) {
  const flick = 0.9 + Math.sin(t * 11 + x) * 0.06 + Math.sin(t * 23 + y) * 0.04;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 120 * flick);
  glow.addColorStop(0, "rgba(255,205,120,0.55)"); glow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 120 * flick, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1e1610"; ctx.fillRect(x - 13, y - 20, 26, 40);
  const flame = ctx.createRadialGradient(x, y, 1, x, y, 15);
  flame.addColorStop(0, "#fff3cf"); flame.addColorStop(0.55, "#ffc46e"); flame.addColorStop(1, "#e07b2e");
  ctx.fillStyle = flame; ctx.fillRect(x - 9, y - 15, 18, 30);
  ctx.fillStyle = "#1e1610"; ctx.fillRect(x - 15, y - 25, 30, 6); ctx.fillRect(x - 15, y + 19, 30, 5);
}

// Rod angle by mode: raised to cast, lowered waiting, bent hard in a fight.
export function rodAngle(s) {
  if (s.mode === "charge") return lerp(-0.5, -1.95, s.power / 100);
  if (s.mode === "castfly") return -0.55;
  if (s.mode === "fight" && s.fight) return -0.85 - clamp(s.fight.tension, 0, 1.2) * 0.55;
  if (s.mode === "catch") return -1.5;
  return -0.78 + Math.sin(s.t * 0.8) * 0.03;
}
export function rodTip(s) {
  const handX = MIRA_X + 34, handY = DECK_Y - 92;
  const a = rodAngle(s), len = 238;
  const bend = s.mode === "fight" && s.fight ? clamp(s.fight.tension, 0, 1.2) * 46 : 0;
  return { x: handX + Math.cos(a) * len, y: handY + Math.sin(a) * len + bend, handX, handY, angle: a, len };
}

function drawMira(ctx, s) {
  const x = MIRA_X, feet = DECK_Y;
  const lean = s.mode === "fight" ? -7 : s.mode === "charge" ? -4 : 0;
  ctx.save(); ctx.translate(x + lean, feet);
  // shadow + boots + legs
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(4, 4, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#26313d";
  ctx.fillRect(-16, -58, 13, 56); ctx.fillRect(8, -58, 13, 56);
  ctx.fillStyle = "#17110c"; ctx.fillRect(-20, -8, 22, 9); ctx.fillRect(6, -8, 24, 9);
  // long lamplighter's coat, amber-trimmed
  const coat = ctx.createLinearGradient(0, -150, 0, -40);
  coat.addColorStop(0, "#31536b"); coat.addColorStop(1, "#1c3448");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24, -146); ctx.quadraticCurveTo(2, -158, 26, -146);
  ctx.lineTo(34, -46); ctx.quadraticCurveTo(4, -34, -30, -46); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffc46e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(2, -146); ctx.lineTo(4, -44); ctx.stroke();
  ctx.fillStyle = "#ffc46e";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(10, -128 + i * 22, 3, 0, Math.PI * 2); ctx.fill(); }
  // scarf streaming in the wind
  ctx.strokeStyle = "#c9532e"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-6, -142);
  ctx.quadraticCurveTo(-26, -128 + Math.sin(s.t * 3) * 4, -40 - s.wind * 1.4, -118 + Math.cos(s.t * 2.4) * 6);
  ctx.quadraticCurveTo(-52 - s.wind * 1.6, -108 + Math.sin(s.t * 3.6) * 5, -58 - s.wind * 1.8, -96 + Math.cos(s.t * 2.9) * 6);
  ctx.stroke();
  ctx.fillStyle = "#c9532e"; ctx.beginPath(); ctx.ellipse(2, -144, 15, 8, 0.2, 0, Math.PI * 2); ctx.fill();
  // head, hair bun, wide hat
  ctx.fillStyle = "#e8b48c"; ctx.beginPath(); ctx.arc(4, -164, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2418"; ctx.beginPath(); ctx.arc(-10, -176, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -182, 34, 12);
  ctx.fillStyle = "#22303c";
  ctx.beginPath(); ctx.ellipse(4, -178, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -202, 36, 26);
  ctx.fillStyle = "#ffc46e"; ctx.fillRect(-14, -184, 36, 6);
  ctx.fillStyle = "#14232b"; ctx.beginPath(); ctx.arc(14, -164, 2.6, 0, Math.PI * 2); ctx.fill();
  // arms to the rod grip
  const tip = rodTip(s);
  const gx = tip.handX - (x + lean), gy = tip.handY - feet;
  ctx.strokeStyle = "#31536b"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(14, -136); ctx.quadraticCurveTo(30, -118, gx, gy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -130); ctx.quadraticCurveTo(18, -106, gx - 14, gy + 10); ctx.stroke();
  ctx.fillStyle = "#e8b48c"; ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // the rod itself, bending under load
  const bend = s.mode === "fight" && s.fight ? clamp(s.fight.tension, 0, 1.2) * 52 : s.mode === "charge" ? s.power * 0.22 : 6;
  ctx.strokeStyle = "#6b4c2e"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(tip.handX - 26, tip.handY + 16);
  ctx.quadraticCurveTo(
    tip.handX + Math.cos(tip.angle) * tip.len * 0.55,
    tip.handY + Math.sin(tip.angle) * tip.len * 0.55 + bend * 0.4,
    tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,170,0.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tip.handX - 26, tip.handY + 14);
  ctx.quadraticCurveTo(tip.handX + Math.cos(tip.angle) * tip.len * 0.55,
    tip.handY + Math.sin(tip.angle) * tip.len * 0.55 + bend * 0.4 - 2, tip.x, tip.y - 2);
  ctx.stroke();
  // reel
  ctx.fillStyle = "#c9a24d"; ctx.beginPath(); ctx.arc(tip.handX + 8, tip.handY + 14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a5c1e"; ctx.beginPath(); ctx.arc(tip.handX + 8, tip.handY + 14, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawFx(ctx, s) {
  for (const r of s.rings) {
    ctx.strokeStyle = `rgba(220,245,240,${0.55 * (1 - r.r / r.max)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of s.particles) {
    ctx.globalAlpha = 1 - p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
