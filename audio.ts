import { names, tamil } from "./route";
let ctx: AudioContext,
  master: GainNode,
  buffer: AudioBuffer,
  breeze: GainNode,
  rainfall: GainNode,
  last = 0,
  bird = 0;
function noise(freq, gain) {
  let n = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  n.buffer = buffer;
  n.loop = true;
  f.type = "bandpass";
  f.frequency.value = freq;
  g.gain.value = gain;
  n.connect(f).connect(g).connect(master);
  n.start();
  return g;
}
export function start() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.45;
  master.connect(ctx.destination);
  buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  let data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  breeze = noise(240, 0.02);
  rainfall = noise(3200, 0);
}
function tone(f, d, v, bend = 1, delay = 0) {
  let n = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay;
  n.frequency.value = f;
  n.frequency.exponentialRampToValueAtTime(f * bend, t + d);
  g.gain.value = 0;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + d * 0.14);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  n.connect(g).connect(master);
  n.start(t);
  n.stop(t + d + 0.01);
}
export function whistle() {
  start();
  [395, 495, 593, 797].forEach((f) => tone(f, 2.1, 0.12, 1.06));
}
let puff: GainNode;
export function ambience(v: number, s: number, rain: boolean, on: boolean) {
  if (!ctx) return;
  let t = ctx.currentTime;
  master.gain.setTargetAtTime(on ? 0.5 : 0, t, 0.05);
  breeze.gain.value = 0.09 + v * 0.019;
  rainfall.gain.value = rain ? 0.32 : 0;
  if (v && t - last > 0.64 / Math.max(1, v * 0.6)) {
    puff ??= noise(680, 0);
    puff.gain.cancelScheduledValues(t);
    puff.gain.setValueAtTime(0.38, t);
    puff.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    tone(110, 0.15, 0.18, 0.45);
    if (s > 400 && s < 2400) tone(1160, 0.062, 0.061, 0.61);
    last = t;
  }
  if (t > bird) {
    bird = t + 2 + Math.random() * 6;
    for (let i = 0; i < 4; i++)
      tone(2050 + i * 100, 0.17, 0.032, 1.42, i * 0.17);
  }
}
export function announce(i, caption = "") {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  for (let lang of ["ta-IN", "en-IN"]) {
    let a = new SpeechSynthesisUtterance(
      lang === "ta-IN"
        ? tamil[i] + " ரயில் நிலையம்"
        : caption || "Now arriving at " + names[i],
    );
    a.lang = lang;
    a.rate = 0.94;
    let voice = speechSynthesis.getVoices().find((v) => v.lang === lang);
    if (voice) a.voice = voice;
    if (lang === "en-IN" || voice) speechSynthesis.speak(a);
  }
}

import { sampleRate } from "./score";
const sources = new Set<AudioBufferSourceNode>();
let epoch = 0,
  next = 0;
let worker: Worker | undefined;
export function silenceTour() {
  worker?.terminate();
  worker = undefined;
  for (const node of sources) node.stop();
  sources.clear();
  next = 0;
}
export function playTour(t: number, enabled: boolean) {
  if (!ctx || !enabled) {
    silenceTour();
    return;
  }
  breeze.gain.value = 0;
  rainfall.gain.value = 0;
  master.gain.setTargetAtTime(0.84, ctx.currentTime, 0.08);
  if (!worker || Math.abs(ctx.currentTime - epoch - t) > 0.85) {
    silenceTour();
    next = Math.floor(t);
    epoch = ctx.currentTime - t + 0.13;
    worker = new Worker(new URL("./score-worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data: { at, len, pair } }) => {
      const start = epoch + at,
        offset = Math.max(0, ctx.currentTime - start);
      if (offset >= len) return;
      const src = ctx.createBufferSource(),
        wave = ctx.createBuffer(2, len * sampleRate, sampleRate);
      wave.getChannelData(0).set(pair[0]);
      wave.getChannelData(1).set(pair[1]);
      src.buffer = wave;
      src.connect(master);
      sources.add(src);
      src.onended = () => sources.delete(src);
      src.start(Math.max(ctx.currentTime, start), offset);
    };
  }
  while (next < 170 && next < t + 4.1) {
    const len = Math.min(2, 170 - next);
    worker.postMessage({ at: next, len });
    next += len;
  }
}
