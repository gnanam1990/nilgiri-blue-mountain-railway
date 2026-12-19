// Node 24, FFmpeg with libflite. A single stereo bus is reused for the movie.
import { announcements, sampleRate, section } from "../score.ts";
import { mkdirSync, openSync, writeSync, closeSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("work", { recursive: true });
const out = openSync("work/nilgiri.f32", "w");
const spoken = [
  "Welcome to Mettoo pa lay um. The train for Ooh tea is ready to depart.",
  "Now arriving at Koonoor. The rack section ends here.",
  "Oo tha ga mun da lum, also known as Ooh tea. This is our final stop.",
];
const voices = announcements.map(({ at, end }, i) => {
  const samples = (fx) => {
    const output = execFileSync("ffmpeg", [
      "-nostdin",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "flite=voice=slt:text='" + spoken[i] + "'",
      "-af",
      fx,
      "-ar",
      String(sampleRate),
      "-f",
      "f32le",
      "-",
    ]);
    return new Float32Array(
      output.buffer,
      output.byteOffset,
      output.byteLength / 4,
    );
  };
  const length = samples("anull").length / sampleRate;
  const rate = Math.max(0.91, length / (end - at - 0.2));
  const dry = samples(
    "atempo=" +
      rate +
      ",highpass=f=210,lowpass=f=4100,acompressor=threshold=0.072:ratio=3.6:attack=3:release=110:makeup=2.3,aecho=0.9:0.98:57|114:0.16|0.06,alimiter=limit=.76:level=0",
  );
  console.log(
    "PA cue",
    at.toFixed(2),
    "through",
    (at + dry.length / sampleRate).toFixed(2),
    spoken[i],
  );
  return { at: Math.round(at * sampleRate), dry };
});
const limit = (x) => Math.tanh(x * 1.24);
for (let t = 0; t < 170; t += 2) {
  const pair = section(t, 2),
    data = new Float32Array(pair[0].length * 2);
  for (let j = 0; j < pair[0].length; j++) {
    let voice = 0;
    for (const item of voices)
      voice += item.dry[t * sampleRate + j - item.at] || 0;
    data[j * 2] = limit(pair[0][j] + voice * 0.82);
    data[j * 2 + 1] = limit(pair[1][j] + voice * 0.8);
  }
  writeSync(out, data);
}
closeSync(out);
execFileSync("ffmpeg", [
  "-nostdin",
  "-loglevel",
  "error",
  "-f",
  "f32le",
  "-ar",
  String(sampleRate),
  "-ac",
  "2",
  "-i",
  "work/nilgiri.f32",
  "-af",
  "volume=3dB",
  "-ar",
  "48000",
  "-c:a",
  "aac",
  "-b:a",
  "160k",
  "-y",
  "work/nilgiri.m4a",
]);
