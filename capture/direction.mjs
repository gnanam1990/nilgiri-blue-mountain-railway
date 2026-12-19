// Validate the exported world matrices used to draw the movie, not a replay
// of roll(). The prefix of the animation table is fixed by capture/export.ts.
import { Matrix4, Vector3 } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { point, railDistance, trailing } from "../route.ts";
import { shots } from "../score.ts";

const totals = shots.map(() => ({
  frames: 0,
  facing: 1,
  lamp: Infinity,
  lead: Infinity,
  ahead: -Infinity,
  wake: Infinity,
  slip: 0,
  rod: 0,
}));
const origin = railDistance(0);
const dot = (a, b) => a.dot(b);
const position = (m) => new Vector3().setFromMatrixPosition(m);
const projected = (a, b, f) => dot(a.clone().sub(b), f);
let previous;
for (let n = 0; n < 10200; n += 60) {
  const file = readFileSync("work/film/frame" + n);
  const data = new Float32Array(file.buffer, file.byteOffset, file.length / 4);
  const stride = data.length / 60;
  assert.ok(Number.isInteger((stride - 32) / 17) && (stride - 32) / 17 >= 81);
  for (let j = 0; j < 60; j++) {
    const k = n + j,
      t = k / 60,
      base = j * stride;
    function check(ok, message) {
      assert.ok(ok, "Frame " + k + " " + message);
    }
    const shot = shots.findLastIndex(([at]) => at <= t);
    const [at, from, to] = shots[shot],
      end = shots[shot + 1]?.[0] ?? 170;
    const s = from + ((to - from) * (t - at)) / (end - at);
    check(
      Math.abs(data[base] - s) < 0.0003 &&
        Math.abs(data[base + 2] - t) < 0.00002,
      "timeline",
    );
    const result = totals[shot];
    const frame = (id) => new Matrix4().fromArray(data, base + 32 + 17 * id);
    const car = Array.from({ length: 5 }, (_, i) => frame(i));
    const parent = car.map((m) => m.clone().invert());
    const engine = car[4],
      center = position(engine);
    // Use the increasing-s tangent independent of any model's yaw or pitch.
    const e = trailing(s, 4 * 8.45);
    const tangent = point(e + 0.5)
      .sub(point(e - 0.5))
      .normalize();
    const level = tangent.clone().setY(0).normalize();
    check(center.distanceTo(point(e)) < 0.0005, "engine offset");
    check(
      position(car[3]).distanceTo(point(trailing(s, 3 * 8.45))) < 0.0005 &&
        projected(position(car[3]), center, tangent) > 0,
      "engine no longer pushing",
    );
    if (result.frames && to > from)
      check(projected(center, previous, tangent) > 0, "reversed movement");
    previous = center;
    const facing = dot(
      new Vector3(0, 0, 1).transformDirection(engine),
      tangent,
    );
    const stack = new Vector3(0, 3.8, 2.87).applyMatrix4(engine);
    const cab = new Vector3(0, 2.65, -2.64).applyMatrix4(engine);
    const lead = projected(stack, cab, tangent);
    const lamp = position(frame(79));
    const aim = projected(position(frame(80)), lamp, tangent);
    check(
      facing > 0.99999 &&
        lead > 5.5 &&
        projected(lamp, stack, tangent) > 1 &&
        aim > 4.27,
      "stack, cab or lamp reversed",
    );
    result.frames++;
    result.facing = Math.min(result.facing, facing);
    result.lead = Math.min(result.lead, lead);
    result.lamp = Math.min(result.lamp, aim);
    let farthest = 0;
    for (let i = 0; i < 32; i++) {
      const delta = position(frame(47 + i)).sub(stack);
      // Float32 matrices on a 4.4 km course have ~0.5 mm resolution.
      const along = Math.max(dot(delta, tangent), dot(delta, level));
      check(
        along < 0.001 && delta.y > -0.001,
        "steam " + i + " is ahead of or below the stack by " + along,
      );
      result.ahead = Math.max(result.ahead, along);
      farthest = Math.max(farthest, -dot(delta, level));
    }
    check(farthest > 2.6, "plume missing");
    result.wake = Math.min(result.wake, farthest);
    // Rolling without slip. Local X reverses with the engine. Each side
    // has its own crank angle, with the second pin a quarter turn ahead.
    const radians = (railDistance(s) - origin) / 0.37;
    for (let i = 0; i < 40; i++) {
      const model = Math.floor(i / 8);
      const wheel = frame(5 + i).premultiply(parent[model]);
      const theta =
        model === 4 ? radians + (i % 8 >= 4 ? Math.PI / 2 : 0) : -radians;
      const err = Math.hypot(
        wheel.elements[5] - Math.cos(theta),
        wheel.elements[6] - Math.sin(theta),
      );
      check(err < 1e-5, "wheel " + i + " phase " + err);
      result.slip = Math.max(result.slip, err);
      if (i >= 32) {
        const pin = new Vector3(0, 0, 0.18).applyMatrix4(wheel);
        const bar = position(frame(i >= 36 ? 46 : 45).premultiply(parent[4]));
        const offset = Math.hypot(
          bar.y - pin.y,
          bar.z + [-2.9, -1.75, 1.75, 2.9][i % 4] - pin.z,
        );
        check(offset < 0.001, "crankpin " + i + " missed the rod");
        result.rod = Math.max(result.rod, offset);
      }
    }
  }
}
const csv = [
  "start_second,end_second,frames,min_heading_dot,min_stack_lead_m,min_lamp_aim_m,max_puff_forward_m,min_trail_length_m,max_wheel_phase_error,max_rod_error_m",
];
for (const [i, r] of totals.entries()) {
  const end = shots[i + 1]?.[0] ?? 170;
  assert.equal(r.frames, (end - shots[i][0]) * 60);
  csv.push(
    [
      shots[i][0],
      end,
      r.frames,
      r.facing.toFixed(7),
      r.lead.toFixed(4),
      r.lamp.toFixed(4),
      r.ahead.toFixed(6),
      r.wake.toFixed(3),
      r.slip.toExponential(3),
      r.rod.toFixed(6),
    ].join(","),
  );
}
writeFileSync("screenshots/direction.csv", csv.join("\n") + "\n");
console.log(
  "Checked 10,200 frames, 326,400 puff positions, 408,000 wheel rotations and 81,600 crankpin positions. Furthest forward puff (m)",
  Math.max(...totals.map((r) => r.ahead)),
);
