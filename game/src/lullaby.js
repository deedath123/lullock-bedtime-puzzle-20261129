// Lullaby: the sound of Moonwheel, made of nothing but oscillators.
//
// A low pad — two soft tones a fifth apart under a low-pass filter — is
// the room tone of the night. It starts only when the player first
// touches the wheel (browsers insist on that, and it is polite anyway).
// Each settled star quiets it by one step: the gain eases down and the
// filter closes a little, so by the last star the pad is barely there.
// A settled star also rings one small chime, high and brief, like a
// glass tapped in another room. In the breathing phase the pad swells
// and falls with the breath, very slightly, the way a house settles.

const PAD_START_GAIN = 0.14;
const PAD_START_CUTOFF = 620;

export function createLullaby() {
  let ctx = null;
  let padGain = null;
  let padFilter = null;
  let breathGain = null;
  let quietStep = 0;

  /** Start the pad. Safe to call often; only the first call builds it. */
  function wake() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();

    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = PAD_START_CUTOFF;
    padFilter.Q.value = 0.4;

    padGain = ctx.createGain();
    padGain.gain.value = 0;
    padGain.gain.setTargetAtTime(PAD_START_GAIN, ctx.currentTime, 2.5);

    // The breath layer: a single warm tone whose gain follows the breath.
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;

    const tones = [
      { type: 'sine', freq: 130.81, gain: 0.6 },
      { type: 'triangle', freq: 196.0, gain: 0.28 },
      { type: 'sine', freq: 261.63, gain: 0.14 },
    ];
    for (const tone of tones) {
      const osc = ctx.createOscillator();
      osc.type = tone.type;
      osc.frequency.value = tone.freq;
      const g = ctx.createGain();
      g.gain.value = tone.gain;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
    }
    const breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 98.0;
    breathOsc.connect(breathGain);
    breathGain.connect(padFilter);
    breathOsc.start();

    padFilter.connect(padGain);
    padGain.connect(ctx.destination);
  }

  /** One step quieter, eased over seconds so nothing ever drops. */
  function quieten() {
    if (ctx === null) return;
    quietStep += 1;
    const now = ctx.currentTime;
    const gain = PAD_START_GAIN * (1 - 0.1 * quietStep);
    const cutoff = PAD_START_CUTOFF * (1 - 0.09 * quietStep);
    padGain.gain.setTargetAtTime(Math.max(0.03, gain), now, 1.8);
    padFilter.frequency.setTargetAtTime(Math.max(180, cutoff), now, 1.8);
  }

  /** The small chime of a star settling. */
  function chime() {
    if (ctx === null) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 783.99;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 2.6);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.8);
  }

  /** Follow the breath once the session is breathing: level is 0..1. */
  function breathe(level) {
    if (ctx === null || breathGain === null) return;
    breathGain.gain.setTargetAtTime(0.028 * level, ctx.currentTime, 0.5);
  }

  return { wake, quieten, chime, breathe };
}
