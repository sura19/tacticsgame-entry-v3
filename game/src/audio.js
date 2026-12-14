// audio.js — tiny synthesized cues, no audio files. A soft pluck for
// selecting, a thock for hits, a sad cog-whirr for misses. Mutable.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.06, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle'),
  move: () => tone(440, 0.08, 'sine', 0.04, 120),
  hit: () => tone(180, 0.12, 'square', 0.05, -80),
  crit: () => { tone(880, 0.1, 'square', 0.05); tone(1320, 0.14, 'square', 0.04); },
  miss: () => tone(300, 0.16, 'sawtooth', 0.03, -160),
  heal: () => tone(780, 0.18, 'sine', 0.05, 240),
  ability: () => tone(990, 0.12, 'triangle', 0.05, 300),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.06), i * 120)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 160)),
};
