// Tiny WebAudio chimes, synthesized in code: no audio files, no network.

let context = null;

export function ensureAudio() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
  return context;
}

function tone(frequency, seconds, type = 'sine', gainValue = 0.08, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(gainValue, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + seconds);
}

export function playStep() { tone(220, 0.05, 'triangle', 0.02); }
export function playKey() { tone(880, 0.16, 'sine', 0.09); tone(1318, 0.22, 'sine', 0.08, 0.09); }
export function playFlare() { tone(1560, 0.3, 'sawtooth', 0.04); tone(2093, 0.34, 'sine', 0.07, 0.05); }
export function playPortal() { tone(523, 0.2, 'sine', 0.07); tone(784, 0.24, 'sine', 0.07, 0.08); tone(1046, 0.3, 'sine', 0.07, 0.16); }
export function playHurt() { tone(164, 0.3, 'square', 0.06); }
export function playClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'sine', 0.09, i * 0.12));
}
