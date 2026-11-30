// Moonwheel: the puzzle itself, with no drawing and no sound in it.
//
// Eight stars ride a slow wheel around the moon. One star at a time is
// awake; the player turns the wheel until the awake star rests in the
// moon's lit notch at the top. When it has rested there a little while it
// settles: it goes warm and quiet, the night deepens by one step, and the
// next star wakes. When the last star settles, the puzzle is done and the
// session moves on to breathing. There is no way to lose and nothing to
// hurry: the wheel only ever turns as fast as a tired hand asks it to.

/** Where the moon's lit notch sits: straight up. */
export const NOTCH_ANGLE = -Math.PI / 2;

/** How close, in radians, the awake star must be to count as resting. */
const REST_TOLERANCE = 0.07;

/** Seconds the star must rest in the notch before it settles. */
const REST_SECONDS = 0.9;

/** Within this distance the wheel is gently drawn the last way in. */
const MAGNET_RANGE = 0.22;

/** The stars' places on the wheel, unevenly spaced so each turn differs. */
const STAR_ANGLES = [0.35, 1.2, 1.95, 2.75, 3.65, 4.35, 5.15, 5.95];

/** The order the stars wake in: a slow walk around the wheel. */
const WAKE_ORDER = [0, 3, 6, 1, 4, 7, 2, 5];

export const STAR_COUNT = STAR_ANGLES.length;

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(angle) {
  let wrapped = angle % (Math.PI * 2);
  if (wrapped > Math.PI) wrapped -= Math.PI * 2;
  if (wrapped < -Math.PI) wrapped += Math.PI * 2;
  return wrapped;
}

/** A fresh session: wheel at rest, first star awake, night still young. */
export function createMoonwheel() {
  return {
    ringAngle: 0.55,
    ringTarget: 0.55,
    settled: STAR_ANGLES.map(() => false),
    settledCount: 0,
    awakeIndex: WAKE_ORDER[0],
    restTime: 0,
    dim: 0,
    dimTarget: 0,
    phase: 'turning',
    breathElapsed: 0,
    justSettled: -1,
  };
}

/** The world angle of a star: its place on the wheel plus the wheel's turn. */
export function starWorldAngle(state, index) {
  return STAR_ANGLES[index] + state.ringAngle;
}

/** How far the awake star sits from the notch, signed, in radians. */
export function awakeStarOffset(state) {
  return wrapAngle(starWorldAngle(state, state.awakeIndex) - NOTCH_ANGLE);
}

/** Ask the wheel to turn by `delta` radians; it eases there on its own. */
export function nudgeWheel(state, delta) {
  if (state.phase !== 'turning') return;
  state.ringTarget += delta;
}

/**
 * Advance the puzzle by `dt` seconds. Returns the index of a star that
 * settled in this step, or -1. The caller plays the chime for it.
 */
export function stepMoonwheel(state, dt) {
  state.justSettled = -1;

  // The wheel eases toward where the hand left it; it never snaps.
  const turnGap = state.ringTarget - state.ringAngle;
  state.ringAngle += turnGap * Math.min(1, dt * 2.4);

  // The night deepens as smoothly as it can toward its next step.
  const dimGap = state.dimTarget - state.dim;
  state.dim += dimGap * Math.min(1, dt * 1.1);

  if (state.phase === 'breathing') {
    state.breathElapsed += dt;
    return -1;
  }

  const offset = awakeStarOffset(state);

  // Close to the notch, the wheel is drawn the last little way in, the
  // way a key finds the last of its lock. Slowly, though: no grabbing.
  if (Math.abs(offset) < MAGNET_RANGE && Math.abs(turnGap) < 0.01) {
    state.ringTarget -= offset * Math.min(1, dt * 0.9);
    state.ringAngle -= offset * Math.min(1, dt * 0.9);
  }

  if (Math.abs(awakeStarOffset(state)) <= REST_TOLERANCE) {
    state.restTime += dt;
  } else {
    state.restTime = Math.max(0, state.restTime - dt * 2);
  }

  if (state.restTime >= REST_SECONDS) {
    const settledIndex = state.awakeIndex;
    state.settled[settledIndex] = true;
    state.settledCount += 1;
    state.restTime = 0;
    state.dimTarget = state.settledCount / STAR_COUNT;
    state.justSettled = settledIndex;
    if (state.settledCount >= STAR_COUNT) {
      state.phase = 'breathing';
      state.breathElapsed = 0;
    } else {
      state.awakeIndex = WAKE_ORDER[state.settledCount];
    }
    return settledIndex;
  }
  return -1;
}

/** One full breath: in, a pause, out, a pause. Nine seconds in all. */
export const BREATH_CYCLE_SECONDS = 9;

/**
 * Where the breath is: { level } is 0 at rest and 1 at the top of the
 * in-breath; { word } is 'in', 'out' or '' during the pauses between.
 */
export function breathAt(elapsed) {
  const t = elapsed % BREATH_CYCLE_SECONDS;
  if (t < 3.8) {
    const x = t / 3.8;
    return { level: 0.5 - 0.5 * Math.cos(x * Math.PI), word: 'in' };
  }
  if (t < 4.5) return { level: 1, word: '' };
  if (t < 8.3) {
    const x = (t - 4.5) / 3.8;
    return { level: 0.5 + 0.5 * Math.cos(x * Math.PI), word: 'out' };
  }
  return { level: 0, word: '' };
}

/** Whole breaths completed since the breathing began. */
export function breathsCompleted(elapsed) {
  return Math.floor(elapsed / BREATH_CYCLE_SECONDS);
}
