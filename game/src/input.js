// input.js — keyboard + mouse, scaled to the 1280x720 logical canvas.
// Press/release are the game's one verb: charge & cast, strike, reel & give.
import { W, H } from "./state.js";
import { audioInit } from "./audio-synth.js";

export function attachInput(canvas, s, actions) {
  s.keys = new Set();
  s.held = false;
  s.mouse = { x: 820, y: 400 };

  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  };

  window.addEventListener("keydown", (e) => {
    audioInit();
    if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    s.keys.add(e.code);
    if (e.code === "Space") { s.held = true; actions.press(); }
    else actions.key(e.code, e.shiftKey);
  });
  window.addEventListener("keyup", (e) => {
    s.keys.delete(e.code);
    if (e.code === "Space") { s.held = s.mouseDown === true; actions.release(); }
  });
  canvas.addEventListener("pointermove", (e) => {
    s.mouse = toLogical(e);
    actions.move(s.mouse.x, s.mouse.y);
  });
  canvas.addEventListener("pointerdown", (e) => {
    audioInit();
    s.mouse = toLogical(e);
    s.mouseDown = true; s.held = true;
    canvas.setPointerCapture?.(e.pointerId);
    actions.click(s.mouse.x, s.mouse.y);
  });
  window.addEventListener("pointerup", () => {
    if (!s.mouseDown) return;
    s.mouseDown = false;
    s.held = s.keys.has("Space");
    actions.release();
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
