// Main: Moonwheel's boot and heartbeat.
//
// It sizes the canvas to the window, runs the frame loop (step the
// puzzle, draw the night, follow the breath with the pad), and wires the
// hand and the sound together. It also stages the maker's screenshots:
// ?shot=opening, ?shot=dim and ?shot=breath set the session to a real
// moment of play — the young night, the night five stars deep, and the
// breathing at the end — and hold it still, so the pictures in
// screenshots/ are the game itself, exactly as a player would find it.

import { createMoonwheel, stepMoonwheel, breathAt } from './moonwheel.js';
import { drawNight } from './nightsky.js';
import { createLullaby } from './lullaby.js';
import { attachTurning } from './turning.js';

const canvas = document.getElementById('night');
const ctx = canvas.getContext('2d');
if (ctx === null) {
  document.getElementById('fallback').style.display = 'block';
  throw new Error('canvas 2d context unavailable');
}

const state = createMoonwheel();
const lullaby = createLullaby();
attachTurning(canvas, state, () => lullaby.wake());

function resize() {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * scale);
  canvas.height = Math.round(window.innerHeight * scale);
}
window.addEventListener('resize', resize);
resize();

/** Put the session at a named screenshot moment and hold it there. */
function stageShot(name) {
  if (name === 'dim') {
    for (let i = 0; i < 5; i += 1) state.settled[[0, 3, 6, 1, 4][i]] = true;
    state.settledCount = 5;
    state.awakeIndex = 7;
    state.dim = 5 / 8;
    state.dimTarget = 5 / 8;
    state.ringAngle = 0.1;
    state.ringTarget = 0.1;
  } else if (name === 'breath') {
    state.settled = state.settled.map(() => true);
    state.settledCount = 8;
    state.dim = 1;
    state.dimTarget = 1;
    state.phase = 'breathing';
    state.breathElapsed = 29.6; // three breaths in, mid in-breath of the fourth
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot !== null) {
  stageShot(shot);
  drawNight(ctx, state, canvas.width, canvas.height, 1.4);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let elapsed = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    const settledIndex = stepMoonwheel(state, dt);
    if (settledIndex >= 0) {
      lullaby.chime();
      lullaby.quieten();
    }
    if (state.phase === 'breathing') lullaby.breathe(breathAt(state.breathElapsed).level);
    drawNight(ctx, state, canvas.width, canvas.height, elapsed);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
