// Sunset Strikers — tiny synthesized sounds, no audio files.
// One job: whistle, kick and crowd-cheer sounds from the Web Audio API.

let audioCtx = null;
let crowdGain = null;

function ensureContext() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  }
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    crowdGain = audioCtx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(audioCtx.destination);
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** Call from any user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  ensureContext();
}

function tone(freq, seconds, type, volume, when = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst(seconds, volume, filterFreq) {
  const ctx = ensureContext();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** Short boot thump when a foot meets the ball. */
export function playKick() {
  noiseBurst(0.09, 0.5, 300);
  tone(140, 0.08, 'sine', 0.35);
}

/** A pass is a softer kick. */
export function playPass() {
  noiseBurst(0.06, 0.3, 500);
}

/** Referee's whistle: one blast, or three short blasts for full time. */
export function playWhistle(blasts = 1) {
  for (let i = 0; i < blasts; i++) {
    tone(2350, 0.28, 'square', 0.12, i * 0.38);
    tone(2480, 0.28, 'square', 0.08, i * 0.38);
  }
}

/** Crowd roar that swells, then fades over a few seconds. */
export function playCheer() {
  const ctx = ensureContext();
  if (!ctx || !crowdGain) return;
  noiseBurst(2.2, 0.55, 900);
  const now = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(0.0001, now);
  crowdGain.gain.exponentialRampToValueAtTime(0.16, now + 0.25);
  crowdGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
}

/** UI click for menus and kick-off. */
export function playClick() {
  tone(660, 0.06, 'triangle', 0.2);
}
