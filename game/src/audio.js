// Original sounds, synthesised live with WebAudio — no audio files, no network.
// Each effect is a few oscillators or a short burst of filtered noise.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (context) return context;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  context = new AudioCtx();
  return context;
}

function tone(freq, duration, type, volume, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function noiseBurst(duration, volume, filterFreq) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sounds = {
  plant() {
    tone(220, 0.12, 'sine', 0.16, 0, 160);
    noiseBurst(0.08, 0.05, 900);
  },
  water() {
    noiseBurst(0.35, 0.14, 1400);
    tone(520, 0.2, 'sine', 0.05, 0.05, 300);
  },
  harvest() {
    tone(660, 0.12, 'triangle', 0.16);
    tone(880, 0.16, 'triangle', 0.16, 0.09);
    tone(1320, 0.2, 'sine', 0.1, 0.18);
  },
  squash() {
    tone(300, 0.08, 'square', 0.1, 0, 120);
  },
  clear() {
    noiseBurst(0.12, 0.1, 700);
  },
  buy() {
    tone(880, 0.1, 'triangle', 0.14);
    tone(1174, 0.14, 'triangle', 0.14, 0.08);
  },
  error() {
    tone(140, 0.16, 'sawtooth', 0.08, 0, 110);
  },
  endDay() {
    tone(523, 0.12, 'triangle', 0.14);
    tone(659, 0.12, 'triangle', 0.14, 0.1);
    tone(784, 0.2, 'triangle', 0.14, 0.2);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.12));
  },
  click() {
    tone(700, 0.05, 'sine', 0.08);
  },
};
