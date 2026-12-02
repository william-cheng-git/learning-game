/**
 * KidsFX - Shared Sound Effects Module
 * Web Audio API synthesized sound effects per ux-guide.md §7
 * Zero external audio assets - works offline instantly.
 *
 * Usage:
 *   import { unlockAudio, pop, hint, wrong, correct } from './js/shared/kids-fx.js';
 *   unlockAudio(); // call on first user gesture
 *   pop(); // UI click / arrow navigation
 *   hint(); // hint reveal chime
 *   wrong(); // wrong answer boing
 *   correct(); // correct answer fanfare
 */

let ctx = null;

function unlockAudio() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone({ type = 'sine', startFreq, endFreq = null, delay = 0, duration = 0.25, peak = 0.2 }) {
  const audio = unlockAudio();
  if (!audio) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t0);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
  }

  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/**
 * Correct Answer - ascending major arpeggio fanfare
 * C5 (523Hz) → E5 (659Hz) → G5 (784Hz) → C6 (1047Hz)
 */
function correct() {
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
    tone({ type: 'triangle', startFreq: freq, delay: i * 0.09, duration: 0.35, peak: 0.28 });
  });
}

/**
 * Wrong Answer - gentle downward slide boing (never harsh)
 * 320Hz → 165Hz
 */
function wrong() {
  tone({ type: 'sine', startFreq: 320, endFreq: 165, duration: 0.30, peak: 0.24 });
}

/**
 * Hint Reveal - two-note sparkle chime
 * A5 (880Hz) → D6 (1175Hz)
 */
function hint() {
  tone({ type: 'sine', startFreq: 880, delay: 0, duration: 0.25, peak: 0.18 });
  tone({ type: 'sine', startFreq: 1174.66, delay: 0.08, duration: 0.25, peak: 0.18 });
}

/**
 * UI Click / Arrow Move - quick upward pop
 * 600Hz → 850Hz
 */
function pop() {
  tone({ type: 'sine', startFreq: 600, endFreq: 850, duration: 0.07, peak: 0.14 });
}

export { unlockAudio, pop, hint, wrong, correct };

