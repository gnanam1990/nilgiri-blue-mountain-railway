// Native-render visibility report. Each row is the largest depth-tested
// foreground instance in one frame. See README for inclusions and sampling.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { shots } from "../score.ts";
const file = readFileSync("work/coverage.csv", "utf8").trim().split("\n");
assert.equal(file.shift(), "frame,percent,material,x,y,z,depth");
assert.equal(
  file.length,
  10200,
  "Run the native film encode to completion first",
);
const peaks = shots.map(() => ({ percent: -1, frame: -1 }));
for (let frame = 0; frame < file.length; frame++) {
  const [n, percent] = file[frame].split(",").map(Number);
  assert.equal(n, frame);
  assert.ok(Number.isFinite(percent) && percent >= 0 && percent <= 100);
  const shot = shots.findLastIndex(([at]) => frame >= at * 60);
  if (percent > peaks[shot].percent) peaks[shot] = { frame, percent };
}
const rows = peaks.map(({ frame, percent }, i) => {
  assert.ok(frame >= 0);
  return [
    shots[i][0],
    shots[i + 1]?.[0] ?? 170,
    frame,
    percent.toFixed(4),
  ].join(",");
});
const report =
  "start_second,end_second,peak_frame,largest_measured_instance_percent\n" +
  rows.join("\n") +
  "\n";
console.log(report);
assert.ok(
  peaks.every((p) => p.percent <= 10),
  "Check the frames above 10 percent",
);
writeFileSync("screenshots/visibility.csv", report);
