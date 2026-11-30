// Turning: the player's hand on the wheel.
//
// Dragging left or right turns the wheel under the hand; the arrow keys
// and A / D nudge it a little at a time. Nothing here moves the wheel
// itself — it only asks the puzzle to turn, and the puzzle eases there.
// The first touch also wakes the sound, which browsers keep asleep until
// a person reaches for the page.

import { nudgeWheel } from './moonwheel.js';

const DRAG_RADIANS_PER_PIXEL = 0.0032;
const KEY_NUDGE_RADIANS = 0.085;

export function attachTurning(canvas, state, onFirstTouch) {
  let dragging = false;
  let lastX = 0;
  let touched = false;

  const touch = () => {
    if (!touched) {
      touched = true;
      onFirstTouch();
    }
  };

  canvas.addEventListener('pointerdown', (event) => {
    touch();
    dragging = true;
    lastX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    nudgeWheel(state, dx * DRAG_RADIANS_PER_PIXEL);
  });

  const release = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      touch();
      nudgeWheel(state, -KEY_NUDGE_RADIANS);
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      touch();
      nudgeWheel(state, KEY_NUDGE_RADIANS);
    }
  });
}
