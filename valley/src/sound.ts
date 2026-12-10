// Music and sound effects are synthesised with Web Audio rather than loaded from
// files: nothing to license, nothing extra to download, and the tune can be tweaked in code.

const MUTE_KEY = 'luluValley:muted';
const BPM = 84;
const STEP = 60 / BPM / 2;

// Four bars of eighth notes in C major pentatonic, MIDI numbers, 0 for a rest.
const MELODY = [
  76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 0, 72, 0, 0, 0,
  69, 0, 72, 0, 74, 72, 69, 0, 67, 0, 69, 0, 72, 0, 0, 0,
  77, 0, 76, 0, 74, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 0,
  79, 0, 76, 0, 74, 0, 76, 74, 72, 0, 0, 0, 0, 0, 0, 0,
];
// C, A minor, F, G: one chord a bar, as root then fifth and octave.
const CHORDS = [48, 45, 41, 43];

let ctx: AudioContext | undefined;
let master: GainNode;
let music: GainNode;
let effects: GainNode;
let muted = readMuted();
let step = 0;
let nextAt = 0;
let lastStep = 0;
let raining = false;
let rain: GainNode | undefined;

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// Browsers only allow audio after the player has clicked or pressed a key.
export function startSoundOnFirstInput(): void {
  const start = () => {
    window.removeEventListener('pointerdown', start);
    window.removeEventListener('keydown', start);
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = 0.09;
    music.connect(master);
    effects = ctx.createGain();
    effects.gain.value = 0.3;
    effects.connect(master);
    nextAt = ctx.currentTime + 0.1;
    rain = rainLoop();
    window.setInterval(schedule, 100);
  };
  window.addEventListener('pointerdown', start);
  window.addEventListener('keydown', start);
}

export const isMuted = () => muted;

export function setRain(on: boolean): void {
  raining = on;
  if (ctx && rain) rain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.8);
}

// Two seconds of soft noise, looped and low-passed, sounds like steady rain on grass.
function rainLoop(): GainNode {
  const c = ctx!;
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const low = c.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 1400;
  const gain = c.createGain();
  gain.gain.value = raining ? 0.16 : 0;
  src.connect(low).connect(gain).connect(master);
  src.start();
  return gain;
}

export function toggleMute(): boolean {
  muted = !muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Not remembering the choice is fine; the toggle still works for this visit.
  }
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  return muted;
}

function schedule() {
  if (!ctx) return;
  while (nextAt < ctx.currentTime + 0.3) {
    const bar = Math.floor(step / 16) % CHORDS.length;
    const note = MELODY[step % MELODY.length];
    if (note) tone(music, hz(note), nextAt, STEP * 1.6, 'triangle', 0.5);
    if (step % 8 === 0) tone(music, hz(CHORDS[bar]), nextAt, STEP * 7, 'sine', 0.7);
    if (step % 4 === 2) tone(music, hz(CHORDS[bar] + 19), nextAt, STEP * 1.2, 'sine', 0.18);
    nextAt += STEP;
    step++;
  }
}

function tone(out: GainNode, freq: number, at: number, length: number, type: OscillatorType, volume: number, slideTo?: number) {
  const c = ctx!;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

function hiss(at: number, length: number, filter: number, volume: number) {
  const c = ctx!;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = filter;
  const env = c.createGain();
  env.gain.value = volume;
  src.connect(band).connect(env).connect(effects);
  src.start(at);
}

export type Sfx = 'step' | 'stepWood' | 'plant' | 'harvest' | 'door' | 'tap' | 'pick' | 'no';

export function play(sfx: Sfx): void {
  if (!ctx) return;
  const at = ctx.currentTime;
  if (sfx === 'step' || sfx === 'stepWood') {
    // Footsteps come from every movement frame; a short gap keeps them a gentle patter.
    if (at - lastStep < 0.24) return;
    lastStep = at;
    if (sfx === 'step') hiss(at, 0.05, 1800, 0.35);
    else tone(effects, 140, at, 0.06, 'sine', 0.35, 90);
    return;
  }
  if (sfx === 'tap') tone(effects, hz(84), at, 0.08, 'sine', 0.25);
  if (sfx === 'pick') tone(effects, 520, at, 0.12, 'sine', 0.4, 900);
  if (sfx === 'plant') [76, 81].forEach((n, i) => tone(effects, hz(n), at + i * 0.09, 0.25, 'triangle', 0.4));
  if (sfx === 'harvest') [72, 76, 79, 84].forEach((n, i) => tone(effects, hz(n), at + i * 0.08, 0.35, 'triangle', 0.4));
  if (sfx === 'no') [67, 64].forEach((n, i) => tone(effects, hz(n), at + i * 0.1, 0.18, 'sine', 0.3));
  if (sfx === 'door') {
    tone(effects, 330, at, 0.3, 'sine', 0.3, 160);
    hiss(at, 0.25, 700, 0.25);
  }
}
