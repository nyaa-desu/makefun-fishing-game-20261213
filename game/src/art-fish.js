// art-fish.js — every species drawn from its own shape, colours and pattern:
// body, tail, fins, eye, gill, and markings (bars, spots, plates, glow-line).
// One painterly direction: warm rim light from the lanterns, teal shadow.

export function drawFish(ctx, sp, x, y, len, dir = 1, t = 0, opts = {}) {
  const h = len * sp.shape.h;
  const bend = opts.bend ?? Math.sin(t * 6 + x * 0.01) * 0.14;
  const [back, belly, fin, accent] = opts.silhouette
    ? ["#0a2e3a", "#0a2e3a", "#0a2e3a", "#0a2e3a"] : sp.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt ?? 0);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const noseX = len * 0.5, tailX = -len * 0.5;
  const snout = sp.shape.snout;
  // body outline: pointed nose by snout factor, deep belly, narrow peduncle
  const body = new Path2D();
  body.moveTo(noseX, 0);
  body.bezierCurveTo(len * (0.28 + snout * 0.1), -h * 0.62, -len * 0.12, -h * 0.58, tailX + len * 0.1, -h * 0.14 + bend * h * 0.4);
  body.lineTo(tailX + len * 0.1, h * 0.14 + bend * h * 0.4);
  body.bezierCurveTo(-len * 0.12, h * 0.6, len * 0.3, h * 0.58, noseX, 0);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, back); grad.addColorStop(0.42, back); grad.addColorStop(0.78, belly); grad.addColorStop(1, belly);
  ctx.fillStyle = grad; ctx.fill(body);

  ctx.save(); ctx.clip(body);
  drawPattern(ctx, sp, len, h, accent, fin, opts.silhouette);
  // lantern rim light along the back
  ctx.strokeStyle = opts.silhouette ? "rgba(0,0,0,0)" : "rgba(255,205,130,0.75)";
  ctx.lineWidth = Math.max(2, len * 0.018);
  ctx.beginPath();
  ctx.moveTo(noseX - len * 0.04, -h * 0.1);
  ctx.bezierCurveTo(len * 0.3, -h * 0.6, -len * 0.1, -h * 0.56, tailX + len * 0.12, -h * 0.16);
  ctx.stroke();
  ctx.restore();

  // tail fin, forked by species
  const tw = len * sp.shape.tail * 0.74, wag = bend * h * 1.1;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailX + len * 0.12, -h * 0.12);
  ctx.quadraticCurveTo(tailX - tw * 0.4, -h * 0.42 + wag, tailX - tw, -h * 0.52 + wag);
  ctx.quadraticCurveTo(tailX - tw * 0.55, wag * 0.6, tailX - tw, h * 0.52 + wag);
  ctx.quadraticCurveTo(tailX - tw * 0.4, h * 0.42 + wag, tailX + len * 0.12, h * 0.12);
  ctx.closePath(); ctx.globalAlpha *= 0.92; ctx.fill(); ctx.globalAlpha = opts.alpha ?? 1;

  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.02, -h * (0.66 + sp.rarity * 0.02), -len * 0.22, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.5, len * 0.16, -h * 0.44);
  ctx.fill();
  ctx.save(); ctx.translate(len * 0.18, h * 0.18); ctx.rotate(0.7 + bend);
  ctx.beginPath(); ctx.ellipse(0, h * 0.13, len * 0.04, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (!opts.silhouette) {
    // gill curve + eye + mouth
    ctx.strokeStyle = "rgba(20,40,50,0.45)"; ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1); ctx.stroke();
    const eyeR = Math.max(2.5, len * 0.032);
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#14232b";
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, eyeR * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe9b8";
    ctx.beginPath(); ctx.arc(len * 0.39, -h * 0.19, eyeR * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,40,50,0.6)"; ctx.lineWidth = Math.max(1.5, len * 0.014);
    ctx.beginPath(); ctx.moveTo(noseX - len * 0.015, h * 0.05);
    ctx.quadraticCurveTo(len * 0.42, h * 0.14, len * 0.36, h * 0.1); ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h, accent, fin, silhouette) {
  if (silhouette) return;
  ctx.fillStyle = accent; ctx.strokeStyle = accent;
  const P = sp.pattern;
  if (P === "bars") {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.3 - i * 0.16);
      ctx.beginPath(); ctx.ellipse(bx, 0, len * 0.035, h * 0.52, 0.15, 0, Math.PI * 2); ctx.fill();
    }
  } else if (P === "stripe") {
    ctx.globalAlpha = 0.6; ctx.fillRect(-len * 0.5, -h * 0.09, len, h * 0.18);
    ctx.globalAlpha = 0.35; ctx.fillRect(-len * 0.5, h * 0.16, len, h * 0.08);
  } else if (P === "spots") {
    ctx.globalAlpha = 0.65;
    const pts = [[0.28,-0.2],[0.12,0.05],[-0.02,-0.28],[-0.16,0.12],[-0.3,-0.1],[0.2,0.28],[-0.08,0.32],[0.38,0.08]];
    for (const [px, py] of pts) { ctx.beginPath(); ctx.arc(px * len, py * h, len * 0.028, 0, Math.PI * 2); ctx.fill(); }
  } else if (P === "waves") {
    ctx.globalAlpha = 0.7; ctx.lineWidth = Math.max(2, len * 0.02);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const bx = len * (0.34 - i * 0.13);
      ctx.moveTo(bx, -h * 0.5);
      ctx.quadraticCurveTo(bx - len * 0.05, -h * 0.15, bx, h * 0.05);
      ctx.stroke();
    }
  } else if (P === "mottle") {
    ctx.globalAlpha = 0.4;
    const pts = [[0.3,-0.25],[0.05,0.2],[-0.2,-0.15],[-0.36,0.18],[0.16,-0.02],[-0.08,0.36]];
    for (const [px, py] of pts) { ctx.beginPath(); ctx.ellipse(px * len, py * h, len * 0.09, h * 0.2, 0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (P === "scales") {
    ctx.globalAlpha = 0.35; ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (let row = -2; row <= 2; row++) for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.36 - i * 0.12) + (row % 2) * len * 0.05, row * h * 0.2, len * 0.055, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (P === "plates") {
    ctx.globalAlpha = 0.85; ctx.fillStyle = fin;
    for (let i = 0; i < 6; i++) {
      const bx = len * (0.3 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.34); ctx.lineTo(bx + len * 0.05, 0); ctx.lineTo(bx, h * 0.34); ctx.lineTo(bx - len * 0.05, 0);
      ctx.closePath(); ctx.fill();
    }
  } else if (P === "patches") {
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.ellipse(len * 0.08, -h * 0.12, len * 0.17, h * 0.34, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.3, h * 0.1, len * 0.1, h * 0.24, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (P === "glowline") {
    ctx.globalAlpha = 0.95; ctx.strokeStyle = "#ffd98a";
    ctx.lineWidth = Math.max(3, len * 0.026); ctx.shadowColor = "#ffc46e"; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(len * 0.46, -h * 0.05);
    ctx.quadraticCurveTo(0, h * 0.16, -len * 0.46, -h * 0.02); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = "#ffe9b8";
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(len * (0.36 - i * 0.12), h * 0.02 + Math.sin(i) * h * 0.05, len * 0.02, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// A leaping fish with spray at its tail — the cover-shot pose.
export function drawLeapingFish(ctx, sp, x, y, len, t, dir = -1) {
  drawFish(ctx, sp, x, y, len, dir, t, { tilt: dir * -0.5, bend: Math.sin(t * 9) * 0.22 });
}
