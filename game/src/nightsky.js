// Nightsky: every brushstroke of Moonwheel, and nothing else.
//
// The scene is drawn on one canvas: a sky that deepens as the puzzle
// settles, a field of small far stars, low hills, the moon with its lit
// notch, and the wheel of stars turning around it. The dimming follows a
// smoothstep ease between the young night's colours and the deep night's,
// taken at the puzzle's dim level, so the light leaves the scene the way
// light leaves a room at bedtime: gently at first, gently at last, and
// without a single jump.

import { NOTCH_ANGLE, STAR_COUNT, breathAt, breathsCompleted, starWorldAngle } from './moonwheel.js';

/** The two ends of the night: young dusk and deep dark, per colour stop. */
const SKY_YOUNG = ['#33406e', '#5a6694', '#93839f'];
const SKY_DEEP = ['#05081a', '#0d1330', '#1a2142'];
const HILL_YOUNG = ['#2c3557', '#1f2745'];
const HILL_DEEP = ['#0a0f28', '#060a1e'];

/** Far stars, placed once from a fixed seed so the sky never changes. */
const FAR_STARS = (() => {
  let seed = 20261129;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  return Array.from({ length: 130 }, () => ({
    x: next(),
    y: next() * 0.72,
    r: 0.6 + next() * 1.3,
    tw: next() * Math.PI * 2,
  }));
})();

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function mixStops(young, deep, t) {
  return young.map((hex, i) => mixHex(hex, deep[i], t));
}

/** A four-pointed star sparkle centred on (x, y). */
function drawStar(ctx, x, y, size, colour, glow) {
  ctx.save();
  if (glow > 0) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 3.2);
    halo.addColorStop(0, `rgba(255, 226, 160, ${0.35 * glow})`);
    halo.addColorStop(1, 'rgba(255, 226, 160, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, size * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, w, h, dim) {
  const stops = mixStops(SKY_YOUNG, SKY_DEEP, dim);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, stops[0]);
  sky.addColorStop(0.55, stops[1]);
  sky.addColorStop(1, stops[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
}

function drawFarStars(ctx, w, h, dim, t) {
  ctx.save();
  for (const star of FAR_STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(t * 0.4 + star.tw);
    ctx.globalAlpha = (0.25 + 0.55 * dim) * twinkle;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHills(ctx, w, h, dim) {
  const stops = mixStops(HILL_YOUNG, HILL_DEEP, dim);
  const ridge = (base, amp, phase, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const y = base + Math.sin(x * 0.004 + phase) * amp + Math.sin(x * 0.011 + phase * 2) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(h * 0.86, 14, 1.2, stops[0]);
  ridge(h * 0.92, 10, 4.1, stops[1]);
}

function drawMoon(ctx, cx, cy, r, dim, t) {
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 2.6);
  glow.addColorStop(0, `rgba(240, 230, 200, ${0.20 - 0.08 * dim})`);
  glow.addColorStop(1, 'rgba(240, 230, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  const light = Math.round(246 - 46 * dim);
  face.addColorStop(0, `rgb(${light}, ${Math.round(light * 0.94)}, ${Math.round(light * 0.78)})`);
  face.addColorStop(1, `rgb(${Math.round(light * 0.82)}, ${Math.round(light * 0.76)}, ${Math.round(light * 0.6)})`);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Soft craters, kept faint so the face stays restful.
  ctx.fillStyle = 'rgba(160, 140, 105, 0.16)';
  for (const [dx, dy, cr] of [[-0.34, -0.12, 0.16], [0.22, 0.3, 0.12], [0.38, -0.34, 0.09], [-0.1, 0.42, 0.08]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * r, cy + dy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The phase shadow: a dusk that rests over the lower right of the face,
  // clipped to the face so it never spills past the moon's edge.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(70, 76, 120, 0.18)';
  ctx.beginPath();
  ctx.arc(cx + r * 0.42, cy + r * 0.3, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawNotch(ctx, cx, cy, r, t) {
  const x = cx + Math.cos(NOTCH_ANGLE) * r;
  const y = cy + Math.sin(NOTCH_ANGLE) * r;
  const pulse = 0.75 + 0.25 * Math.sin(t * 1.1);
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 26);
  halo.addColorStop(0, `rgba(255, 216, 130, ${0.5 * pulse})`);
  halo.addColorStop(1, 'rgba(255, 216, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd882';
  ctx.beginPath();
  ctx.moveTo(x, y - 11);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x, y + 11);
  ctx.lineTo(x - 7, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWheel(ctx, state, cx, cy, ringR, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(190, 200, 235, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < STAR_COUNT; i += 1) {
    const angle = starWorldAngle(state, i);
    const x = cx + Math.cos(angle) * ringR;
    const y = cy + Math.sin(angle) * ringR;
    if (state.settled[i]) {
      drawStar(ctx, x, y, 9, '#e8c98a', 0.55);
    } else if (i === state.awakeIndex && state.phase === 'turning') {
      const pulse = 1 + 0.18 * Math.sin(t * 1.6);
      drawStar(ctx, x, y, 12 * pulse, '#fff3d6', 1);
    } else {
      drawStar(ctx, x, y, 8, 'rgba(214, 222, 248, 0.75)', 0);
    }
  }
  ctx.restore();
}

function drawWords(ctx, state, w, h, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226, 231, 250, 0.85)';
  if (state.phase === 'breathing') {
    const breath = breathAt(state.breathElapsed);
    ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
    if (breath.word === 'in') ctx.fillText('breathe in…', w / 2, h * 0.82);
    if (breath.word === 'out') ctx.fillText('breathe out…', w / 2, h * 0.82);
    if (breathsCompleted(state.breathElapsed) >= 3) {
      ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
      ctx.fillStyle = 'rgba(226, 231, 250, 0.55)';
      ctx.fillText('goodnight', w / 2, h * 0.885);
    }
  } else if (state.settledCount === 0) {
    const fade = Math.max(0, 0.75 - t * 0.03);
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillStyle = `rgba(226, 231, 250, ${fade})`;
    ctx.fillText('drag to turn the wheel — settle each star in the moon’s light', w / 2, h * 0.9);
  }
  ctx.restore();
}

function drawBreathHalo(ctx, state, cx, cy, r) {
  if (state.phase !== 'breathing') return;
  const breath = breathAt(state.breathElapsed);
  const haloR = r * (1.7 + 0.85 * breath.level);
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, haloR);
  halo.addColorStop(0, 'rgba(214, 224, 255, 0)');
  halo.addColorStop(0.75, `rgba(214, 224, 255, ${0.05 + 0.1 * breath.level})`);
  halo.addColorStop(1, 'rgba(214, 224, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawVignette(ctx, w, h, dim) {
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  v.addColorStop(0, 'rgba(3, 5, 14, 0)');
  v.addColorStop(1, `rgba(3, 5, 14, ${0.3 + 0.3 * dim})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

/** Draw the whole scene for this frame. `t` is seconds since the start. */
export function drawNight(ctx, state, w, h, t) {
  const dim = state.dim;
  // Smoothstep: the deepening starts and ends slowly, so no single
  // settled star ever makes a visible step in the light.
  const easedDim = dim * dim * (3 - 2 * dim);
  const cx = w / 2;
  const cy = h * 0.44;
  const moonR = Math.min(w, h) * 0.205;
  drawSky(ctx, w, h, easedDim);
  drawFarStars(ctx, w, h, easedDim, t);
  drawHills(ctx, w, h, easedDim);
  drawBreathHalo(ctx, state, cx, cy, moonR);
  drawMoon(ctx, cx, cy, moonR, dim, t);
  drawWheel(ctx, state, cx, cy, moonR * 1.5, t);
  drawNotch(ctx, cx, cy, moonR, t);
  drawWords(ctx, state, w, h, t);
  drawVignette(ctx, w, h, easedDim);
}
