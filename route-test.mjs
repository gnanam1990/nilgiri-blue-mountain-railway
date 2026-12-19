// Run with Node 24, which can load erasable TypeScript directly.
import assert from "node:assert/strict";
import { Object3D, Vector3 } from "three";
import {
  alt,
  km,
  point,
  pose,
  railDistance,
  names,
  trailing,
  tunnels,
  bridges,
  facts,
  yaw,
} from "./route.ts";
assert.equal(names.length, 12);
assert.equal(new Set(facts).size, 12);
assert.equal(alt[0], 326);
assert.equal(alt.at(-1), 2203);
assert.equal(km.at(-1), 46);
assert.ok(tunnels.length >= 8);
assert.ok(bridges.length >= 2);
for (let i = 0; i < names.length; i++) {
  const s = i * 400;
  const a = point(s),
    b = point(s - 35);
  assert.ok(Math.abs(a.y - b.y) < 0.0001, names[i]);
  assert.ok(Math.abs(yaw(s) - yaw(s - 32)) < 0.0001, names[i]);
}
const loco = new Object3D(),
  coach = new Object3D();
let gap = 0;
for (let s = 0; s <= 4400; s += 0.5) {
  // Test the entire live route, including gradients omitted by the film.
  const e = trailing(s, 33.8);
  assert.ok(Math.abs(railDistance(s) - railDistance(e) - 33.8) < 1e-6);
  pose(loco, e, true);
  pose(coach, e);
  const tangent = point(e + 0.5)
    .sub(point(e - 0.5))
    .normalize();
  assert.ok(loco.getWorldDirection(new Vector3()).dot(tangent) > 0.999999);
  assert.ok(coach.getWorldDirection(new Vector3()).dot(tangent) < -0.999999);
  assert.ok(loco.localToWorld(new Vector3(0, 1, 0)).sub(loco.position).y > 0.9);
  const p = point(s);
  assert.ok(Number.isFinite(p.x + p.y + p.z));
  const d = p.distanceTo(point(trailing(s, 8.45)));
  gap = Math.max(gap, Math.abs(d - 8.45));
  assert.ok(d > 7.9 && d < 8.5);
}
console.log(
  "All stations checked. Largest difference between chord and rail length over a coach",
  gap.toFixed(3),
  "m",
);

import { tamil, hindi } from "./route.ts";
import { shots } from "./score.ts";
for (const language of [names, tamil, hindi]) assert.equal(language.length, 12);
assert.equal(tamil[0], "மேட்டுப்பாளையம்");
assert.equal(hindi[0], "मेट्टुपालयम");
assert.equal(names[0].toUpperCase(), "METTUPALAYAM");
assert.equal(shots[0][0], 0);
assert.equal(shots.at(-1)[0], 166);
for (const [index, [at, , , camera]] of shots.entries()) {
  if (index) assert.ok(at > shots[index - 1][0]);
  assert.notEqual(
    camera,
    1,
    "Keep the interior coach post out of the cinematic edit",
  );
}
for (let i = 0; i < 10200; i++) {
  const t = i / 60,
    idx = shots.findLastIndex((row) => row[0] <= t),
    [a, x, y] = shots[idx],
    end = shots[idx + 1]?.[0] || 170,
    s = x + ((y - x) * (t - a)) / (end - a);
  assert.ok(Number.isFinite(s) && s >= 0 && s <= 4400);
  if (s < 400 || s > 2400) continue;
  for (let k = 0; k < 4; k++) {
    const p = point(trailing(s, k * 8.45)),
      q = point(trailing(s, (k + 1) * 8.45));
    assert.ok(
      -q.z < -p.z && p.y >= q.y,
      "Trailing car must be behind its coach on the downhill side",
    );
  }
}
console.log(
  "Station strings, 10,200 timeline steps and rack consist order passed",
);
