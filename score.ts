// "Up the Ghat" — an original D pentatonic theme in five phrases.
// The game and the offline mixer use the same sample clock and score.
export const sampleRate = 32000;
export const announcements = [
  {
    at: 4.05,
    end: 7.92,
    station: 0,
    line: "Welcome to Mettupalayam. The train for Ooty is ready to depart.",
  },
  {
    at: 116.65,
    end: 120.96,
    station: 6,
    line: "Now arriving at Coonoor. The rack section ends here.",
  },
  {
    at: 161,
    end: 165.8,
    station: 11,
    line: "Udhagamandalam, also known as Ooty. This is our final stop.",
  },
];
// Retain the release audio clock independently of the picture edits.
const soundCues = [
  [0, 0, 0, 0],
  [8, 0, 162, 1],
  [24, 402, 518, 0],
  [39, 635, 737, 3],
  [60, 888, 1004, 0],
  [76, 2140, 2250, 3],
  [97, 2255, 2398, 1],
  [116, 2398, 2470, 2],
  [128, 3935, 4110, 1],
  [148, 4240, 4400, 3],
  [166, 4400, 4400, 3],
];
// Start second, initial route coordinate, final coordinate and base camera.
export const shots = [
  [0, 0, 0, 0],
  [8, 62, 124, 2],
  [15, 124, 207, 2],
  [24, 402, 444, 0],
  [30, 454, 493, 2],
  [39, 635, 737, 3],
  [60, 888, 958, 0],
  [70, 1200, 1200, 2],
  [76, 2140, 2250, 3],
  [97, 2286, 2344, 2],
  [107, 2344, 2398, 3],
  [116, 2398, 2470, 2],
  [128, 3947, 4026, 2],
  [138, 4030, 4110, 2],
  [148, 4240, 4400, 3],
  [166, 4400, 4400, 3],
];
const { sin, cos, exp, PI, min, max, pow } = Math,
  tau = 2 * PI;
type Voice = "air" | "string" | "bell" | "bird" | "whistle";
type Note = [Voice, number, number, number, number, number, number];
const notes: Note[] = [];
const hz = (n: number) => 440 * pow(2, (n - 69) / 12);
const note = (...n: Note) => notes.push(n);
const scale = [62, 64, 66, 69, 71, 74, 76, 78];
const changes = [
  [38, 45, 54, 57],
  [35, 42, 50, 57],
  [31, 38, 47, 50],
  [33, 40, 50, 52],
  [38, 45, 54, 57],
  [30, 37, 45, 52],
  [31, 38, 47, 50],
  [33, 40, 47, 52],
];
const motifs = [
  [0, 1, 2, 4, 3, 2, 1],
  [2, 3, 5, 4, 3, 1, 0],
  [4, 3, 2, 1, 2, 3, 4],
  [3, 4, 5, 6, 5, 4, 3],
  [5, 4, 3, 2, 1, 2, 0],
];
for (let bar = 0; bar < 42; bar++) {
  const t = bar * 4,
    chord = changes[bar >= 40 ? 0 : bar % 8];
  chord.forEach((n, i) => {
    note(
      "string",
      t + 0.04 * i,
      6.1,
      hz(n),
      i === 0 ? 0.058 : 0.032,
      (i - 1.5) * 0.35,
      bar + i,
    );
  });
  if (bar === 41) break;
  const motif = motifs[Math.min(4, Math.floor(bar / 8))];
  for (let j = 0; j < 4; j++) {
    const pitch = scale[motif[(j + bar * 2) % 7]] + (j === 2 ? 12 : 0);
    const beat = t + [0, 0.76, 1.54, 2.96][j];
    note(
      "bell",
      beat,
      3.4,
      hz(pitch),
      [0.065, 0.039, 0.023, 0.046][j],
      j % 2 ? 0.37 : -0.41,
      j,
    );
    note("bell", beat + 0.38, 2.8, hz(pitch), 0.009, j % 2 ? -0.66 : 0.71, j);
  }
  if (bar % 2 === 0 && bar !== 0 && bar !== 28 && bar !== 16) {
    const starts = [0.27, 1.88, 2.37, 3.55, 5, 5.73, 6.4];
    starts.forEach((start, i) => {
      const f = hz(scale[motif[i]]);
      note(
        "air",
        t + start,
        [1.46, 0.5, 1.03, 1.32, 0.67, 0.71, 1.5][i],
        f,
        0.061,
        0.14 * sin(t),
        i,
      );
      note("air", t + start + 0.29, 0.91, f, 0.011, -0.47, i);
    });
  }
}
for (const at of [7.6, 37.4, 73.1, 146.5, 157.3]) {
  for (const f of [354, 447, 532, 716])
    note("whistle", at, 1.84, f, 0.029, -0.22, 0);
}
let seed = 329;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const start of [0, 8, 128, 149]) {
  for (let i = 0; i < 12; i++) {
    const at = start + random() * 6.4;
    const pitch = 1470 + random() * 1850,
      pan = random() * 1.6 - 0.8;
    const inflection = random() - 0.28;
    for (let j = 0; j < 2 + (i % 4); j++)
      note(
        "bird",
        at + j * 0.211,
        0.108 + random() * 0.092,
        pitch * (1 + 0.08 * sin(j * 2)),
        0.016 + random() * 0.019,
        pan,
        inflection,
      );
  }
}
// Each block can be rendered independently. All phase offsets use absolute time.
export function section(start: number, duration: number) {
  const n = Math.round(duration * sampleRate),
    l = new Float32Array(n),
    r = new Float32Array(n);
  for (const [voice, on, len, pitch, level, pan, arg] of notes) {
    const first = Math.max(0, Math.round((on - start) * sampleRate));
    const last = Math.min(n, Math.round((on + len - start) * sampleRate));
    if (last <= first) continue;
    const gl = level * Math.sqrt(1 - pan),
      gr = level * Math.sqrt(1 + pan);
    for (let i = first; i < last; i++) {
      let t = start - on + i / sampleRate,
        p = t * tau * pitch,
        u = t / len;
      let a = 0;
      if (voice === "bird") {
        a =
          sin(PI * u) ** 2 *
          sin(p * (1 + arg * u * 0.46) + 4 * sin(t * 79) + 0.44 * sin(155 * t));
      } else if (voice === "air") {
        p += 0.34 * sin(31 * t) * min(t * 4, 1) + 2.61 * exp(-t * 23);
        a =
          (sin(p) + 0.19 * sin(p * 2) + 0.091 * sin(p * 3)) *
          min(1, t * 8, (len - t) * 4) *
          (0.89 + 0.11 * sin(t * 7));
      } else if (voice === "bell") {
        a =
          (sin(p) +
            0.28 * sin(2.001 * p) +
            0.18 * exp(-t * 5) * sin(p * 4.02)) *
          exp(-t * 1.72) *
          min(1, t * 92);
      } else if (voice === "whistle") {
        p += 0.84 * sin(29 * t) + 15 * exp(-12 * t);
        a = sin(p) * min(1, t * 5) * exp(-u * 2) * min(1, (len - t) * 2.3);
      } else {
        a =
          (sin(p) +
            0.41 * sin(p * 1.0037 + arg) +
            0.26 * sin(2 * p + 0.16 * sin(t * 3))) *
          sin(PI * u) ** 2;
      }
      l[i] += a * gl;
      r[i] += a * gr;
    }
  }
  let a = 0,
    b = 0,
    rumble = 0;
  let state = soundCues.findLastIndex((s) => s[0] <= start);
  for (let i = 0; i < n; i++) {
    let t = start + i / sampleRate;
    while (soundCues[state + 1] && t >= soundCues[state + 1][0]) state++;
    const [at, from, to, cam] = soundCues[state];
    let end = soundCues[state + 1]?.[0] || 170;
    const v = (to - from) / (end - at),
      s = from + v * (t - at);
    const hash = Math.imul((t * sampleRate + 0.5) | 0, 0x343fd);
    const noise = (Math.imul(hash ^ (hash >>> 7), 0x3d395cdf) >> 8) / 8388608;
    a += (noise - a) * 0.158;
    b += (noise - b) * 0.039;
    rumble += (noise - rumble) * 0.009;
    const wheel = (s / 1.06) % 1;
    const quiet = cam === 3 ? 0.69 : 1;
    const movement = v > 0 ? quiet * min(1, (t - at) * 2, (end - t) * 1.9) : 0;
    const chuff =
      exp(-wheel * 5.4) *
      (0.45 * (a - b) + 0.058 * sin(wheel * 64 - wheel * wheel * 15));
    const rack =
      s > 400 && s < 2400 ? 0.026 * exp(-wheel * 14) * sin(wheel * 871) : 0;
    const roll =
      0.12 * b +
      rumble * 0.53 +
      chuff +
      rack +
      0.023 * exp(-18 * ((s / 3) % 1)) * sin(660 * t);
    const air = 0.037 * b + 0.048 * rumble;
    const gain =
      min(1, t * 1.6, (170 - t) / 2.58) *
      (announcements.some((q) => t > q.at - 0.13 && t < q.end) ? 0.62 : 1);
    l[i] = gain * (l[i] + movement * roll + air);
    r[i] = gain * (r[i] + movement * roll * 0.92 + air);
  }
  return [l, r];
}
