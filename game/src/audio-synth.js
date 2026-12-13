// audio-synth.js — every sound is synthesized with WebAudio: cast whoosh,
// plips, nibble ticks, reel clicks, tension creak, catch jingle, coin,
// and a looping wash of waves. Starts on first interaction; M mutes.
let ctx = null, master = null, muted = false, waveNodes = null;

export function audioInit() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaves();
}
export function audioToggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const audioMuted = () => muted;

function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, vol, filterFreq, type = "bandpass", delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, (dur * ctx.sampleRate) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t0);
}
function startWaves() {
  const len = 4 * ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.028;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
  waveNodes = { src, g };
}

export const sfx = {
  cast()    { noise(0.45, 0.16, 900, "bandpass", 0, 2400); },
  plip()    { tone(620, 0.16, "sine", 0.22, 190); noise(0.12, 0.08, 1400); },
  nibble()  { tone(880, 0.07, "triangle", 0.12, 660); },
  bite()    { noise(0.35, 0.3, 700, "bandpass", 0, 180); tone(240, 0.3, "sine", 0.28, 90); },
  perfect() { tone(990, 0.14, "triangle", 0.2); tone(1480, 0.22, "triangle", 0.2, null, 0.09); },
  reel()    { noise(0.05, 0.07, 2600, "highpass"); },
  creak()   { tone(140 + Math.random() * 60, 0.18, "sawtooth", 0.045, 90); },
  surge()   { tone(520, 0.4, "sine", 0.14, 980); },
  snap()    { noise(0.2, 0.3, 3000, "highpass"); tone(180, 0.4, "triangle", 0.2, 60, 0.03); },
  splash()  { noise(0.5, 0.26, 600, "bandpass", 0, 200); },
  catchJingle(rarity = 1) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.34, "triangle", 0.2, null, i * 0.1));
    if (rarity >= 4) [16, 19, 24].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.5, "sine", 0.16, null, 0.42 + i * 0.12));
  },
  coin()    { tone(1320, 0.1, "square", 0.08); tone(1760, 0.22, "square", 0.08, null, 0.07); },
  buy()     { sfx.coin(); tone(880, 0.2, "triangle", 0.14, null, 0.16); },
  deny()    { tone(196, 0.22, "triangle", 0.16, 147); },
  quest()   { [659, 784, 988].forEach((f, i) => tone(f, 0.3, "triangle", 0.18, null, i * 0.11)); },
  dawn()    { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, "sine", 0.14, null, i * 0.22)); },
  ui()      { tone(740, 0.06, "triangle", 0.09); },
};
