import { execFileSync } from "node:child_process";
import { statSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const probe = (file) =>
  JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
const p = probe("video/nilgiri-walkthrough.mp4");
const [vid, sound] = p.streams;
assert.equal(vid.codec_name, "h264");
assert.equal(sound.codec_name, "aac");
assert.deepEqual(
  [vid.width, vid.height, vid.avg_frame_rate, +vid.nb_frames],
  [1920, 1080, "60/1", 10200],
);
assert.ok(Math.abs(+p.format.duration - 170) < 0.03);
assert.ok(Math.abs(+sound.duration - 170) < 0.03);
for (const [name, w, h] of [
  ["thumbnail", 1280, 720],
  ["thumbnail-square", 1080, 1080],
]) {
  const pic = probe("video/" + name + ".png").streams[0];
  assert.deepEqual([pic.codec_name, pic.width, pic.height], ["png", w, h]);
}
const post = readFileSync("video/post.txt", "utf8").trim().split("\n\n");
assert.ok(Array.from(post[1]).length < 260);
assert.equal(post[3].match(/\./g).length, 2);
const bytes = readdirSync("dist", { recursive: true }).reduce((acc, item) => {
  const file = statSync("dist/" + item);
  return acc + (file.isFile() ? file.size : 0);
}, 0);
assert.ok(bytes < 40e6);
console.log(
  "Validated",
  vid.nb_frames,
  "frames,",
  sound.sample_rate,
  "Hz audio,",
  p.format.duration,
  "seconds,",
  bytes,
  "bytes in dist,",
  Array.from(post[1]).length,
  "characters in X post.",
);
// Decode every frame, including the frames on either side of every camera cut.
// The smallest luminance deviation catches solid grey and blank transitions.
import { spawn } from "node:child_process";
const decoder = spawn("ffmpeg", [
  "-v",
  "error",
  "-threads",
  "3",
  "-i",
  "video/nilgiri-walkthrough.mp4",
  "-vf",
  "scale=96:54:flags=area,format=gray",
  "-f",
  "rawvideo",
  "-",
]);
let pending = Buffer.alloc(0),
  frame = 0,
  minimum = Infinity,
  at = -1;
decoder.stderr.pipe(process.stderr);
const size = 96 * 54;
for await (const buffer of decoder.stdout) {
  pending = Buffer.concat([pending, buffer]);
  while (pending.length >= size) {
    let sum = 0,
      sum2 = 0;
    for (let i = 0; i < size; i++) {
      const v = pending[i];
      sum += v;
      sum2 += v * v;
    }
    const deviation = Math.sqrt(sum2 / size - (sum / size) ** 2);
    if (deviation < minimum) {
      minimum = deviation;
      at = frame;
    }
    pending = pending.subarray(size);
    frame++;
  }
}
assert.equal(frame, 10200);
assert.ok(minimum > 3);
console.log(
  "Minimum frame luminance standard deviation",
  minimum.toFixed(2),
  "at frame",
  at,
);
