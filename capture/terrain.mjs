// Check actual triangulated surfaces and instanced buildings from the export.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lakeLevel } from "../route.ts";

const file = readFileSync("work/film/scene");
const floats = new Float32Array(
  file.buffer,
  file.byteOffset,
  file.byteLength / 4,
);
const [, meshes, batches] = floats;
let offset = 4;
const geometry = Array.from({ length: meshes }, () => {
  const vertices = floats[offset++],
    elements = floats[offset++];
  const attrs = floats.subarray(offset, offset + 11 * vertices);
  offset += 11 * vertices;
  const indices = new Uint32Array(
    file.buffer,
    file.byteOffset + 4 * offset,
    elements,
  );
  offset += elements;
  return { attrs, indices, vertices };
});
const slopes = new Map(),
  walls = new Map(),
  bases = new Map(),
  pools = [];
const lot = (m) => [m[12], m[14]].join(",");
for (let i = 0; i < batches; i++) {
  const [gid, , type, , sector, , , , , , count] = floats.subarray(
    offset,
    offset + 11,
  );
  offset += 11;
  const g = geometry[gid];
  if (
    ((sector >= 2320 && sector <= 2960) || sector >= 4160) &&
    g.vertices > 8000 &&
    [0, 13].includes(type)
  )
    slopes.set(sector, g);
  if (type === 11 && sector >= 4160) pools.push([sector, g]);
  for (let j = 0; j < count; j++, offset += 19) {
    if (type !== 10 && type !== 14) continue;
    const m = floats.subarray(offset, offset + 16);
    if (type === 10 && Math.abs(m[10] - 5.1) < 0.001 && m[0] > 5.7)
      bases.set(lot(m), { sector, m });
    if (type === 14 && Math.abs(m[10] - 4.96) < 0.001 && m[0] > 5.6) {
      const floor = m[13] - m[5] / 2;
      walls.set(lot(m), Math.min(floor, walls.get(lot(m)) ?? Infinity));
    }
  }
}
assert.equal(offset, floats.length);
function surface(sector, x, z) {
  const { vertices, attrs: v } = slopes.get(sector);
  const cols = vertices / 81;
  assert.ok(Number.isInteger(cols));
  const f = -z - sector + 40;
  assert.ok(f >= -0.001 && f <= 80.001);
  const j = Math.min(79, Math.max(0, Math.floor(f))),
    w = f - j;
  const row = cols * j;
  const axis = (i) =>
    v[11 * (row + i)] * (1 - w) + v[11 * (row + cols + i)] * w;
  let l = 0,
    r = cols - 1;
  while (r - l > 1) {
    const m = (l + r) >> 1;
    if (axis(m) < x) l = m;
    else r = m;
  }
  const u = (x - axis(l)) / (axis(r) - axis(l));
  assert.ok(u >= -0.001 && u <= 1.001);
  const h = (i) => v[11 * (row + i) + 1];
  return (
    h(l) * (1 - Math.max(u, w)) +
    h(r + cols) * Math.min(u, w) +
    (u > w ? h(r) * (u - w) : h(l + cols) * (w - u))
  );
}
assert.ok(bases.size > 0 && bases.size === walls.size);
let embed = Infinity;
for (const [key, { m, sector }] of bases) {
  assert.ok(
    Math.abs(m[13] + m[5] * 0.5 - walls.get(key)) < 0.001,
    "plinth–wall gap at " + key,
  );
  // Check bottom against terrain around the whole perimeter at 20 cm intervals.
  for (let i = 0; i <= 40; i++)
    for (const side of [-0.5, 0.5])
      for (const [dx, dz] of [
        [i / 40 - 0.5, side],
        [side, i / 40 - 0.5],
      ]) {
        const y = surface(sector, m[12] + dx * m[0], m[14] + dz * m[10]);
        const buried = y - m[13] + m[5] * 0.5;
        assert.ok(buried > 0, "exposed footing at " + key + " by " + -buried);
        embed = Math.min(embed, buried);
      }
}
console.log(
  bases.size,
  "houses with joined walls and buried footings. Minimum sampled depth (m)",
  embed.toFixed(3),
);

const edges = new Map();
let faces = 0;
for (const [sector, { indices, attrs: v }] of pools) {
  for (let i = 0; i < indices.length; i += 3) {
    const corners = [];
    for (const k of indices.subarray(i, i + 3)) {
      const [x, y, z] = v.subarray(11 * k, 11 * k + 3);
      assert.ok(Math.abs(y - lakeLevel) < 0.0001);
      const depth = y - surface(sector, x, z);
      assert.ok(depth > -0.001, "water penetrates dry ground");
      corners.push({ id: [x, z].join(","), depth });
    }
    faces++;
    for (let j = 0; j < 3; j++) {
      const a = corners[j],
        b = corners[(j + 1) % 3];
      if (a.id === b.id) continue;
      const key = [a.id, b.id].sort().join("/");
      if (edges.has(key)) edges.delete(key);
      else edges.set(key, Math.max(Math.abs(a.depth), Math.abs(b.depth)));
    }
  }
}
assert.ok(faces > 0 && edges.size > 0);
const edgeError = Math.max(...edges.values());
console.log(
  faces,
  "water triangles,",
  edges.size,
  "shoreline edges. Maximum edge height mismatch (m)",
  edgeError.toFixed(6),
);
assert.ok(edgeError < 0.001, "open water edge away from the shore");
