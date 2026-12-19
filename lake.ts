import * as T from "three";
import { lakeLevel, lakeContour, noise, smooth } from "./route";
import { paint } from "./art";
import { mesh, plane, foliage, Batch, ball } from "./model";

const ripple = paint(512, 512, (ctx) => {
  const pixels = ctx.createImageData(512, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * Math.PI * 2,
        v = (y / 512) * Math.PI * 2;
      const a =
        Math.sin(5 * u + 35 * v + 3 * Math.sin(4 * u + 2 * v)) * 0.4 +
        Math.sin(11 * u + 93 * v + Math.sin(9 * u) * 5) * 0.22 +
        Math.cos(3 * u - 58 * v) * 0.38;
      pixels.data.set(
        [130 + 22 * a, 128 + a * 58, 240, 255],
        4 * (x + y * 512),
      );
    }
  ctx.putImageData(pixels, 0, 0);
});
ripple.wrapS = ripple.wrapT = T.RepeatWrapping;
ripple.colorSpace = T.NoColorSpace;
const surfaceMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.235,
  metalness: 0.16,
  normalMap: ripple,
  normalScale: new T.Vector2(0.32, 0.32),
  side: T.DoubleSide,
});
surfaceMaterial.userData.film = 11;
export function waterTime(t: number) {
  ripple.offset.set(t * 0.011, t * 0.008);
}

type Vertex = { x: number; z: number; depth: number };
// Clip each triangle of the rendered terrain against the horizontal water
// datum. Both sides interpolate the exact same two endpoints at each crossing.
export function lakeSector(
  parent: T.Group,
  verts: number[],
  indices: number[],
  start: number,
) {
  const pos: number[] = [],
    shade: number[] = [],
    uv: number[] = [],
    tri: number[] = [];
  const vertex = (index: number): Vertex => ({
    x: verts[index * 3],
    z: verts[index * 3 + 2],
    depth: lakeLevel - verts[index * 3 + 1],
  });
  const water = new T.Color(0x477473),
    shallows = new T.Color(0x889065);
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertex(indices[i]);
    if (a.x < -12 || a.x > 110 || lakeContour(-a.z, a.x) > 8) continue;
    const face = [a, vertex(indices[i + 1]), vertex(indices[i + 2])];
    if (!face.some((v) => v.depth > 0)) continue;
    const clipped: Vertex[] = [];
    for (let j = 0; j < 3; j++) {
      const p = face[j],
        q = face[(j + 1) % 3];
      if (p.depth > 0) clipped.push(p);
      if (p.depth > 0 !== q.depth > 0) {
        const f = p.depth / (p.depth - q.depth);
        clipped.push({
          x: p.x + f * (q.x - p.x),
          z: p.z + f * (q.z - p.z),
          depth: 0,
        });
      }
    }
    const base = pos.length / 3;
    for (const p of clipped) {
      pos.push(p.x, lakeLevel, p.z);
      // Depth stored in a colour channel by the exporter for the CPU pass.
      const color = shallows.clone().lerp(water, smooth(p.depth / 1.85));
      shade.push(color.r, color.g, color.b);
      uv.push(p.x / 17, p.z / 23);
    }
    for (let j = 2; j < clipped.length; j++)
      tri.push(base, base + j - 1, base + j);
  }
  if (!tri.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  const m = mesh(parent, g, surfaceMaterial);
  m.castShadow = false;
}

// Place small boats in deep water, and a broken line of reed beds and willows
// on the dry side. The placement RNG does not change the rest of the line.
export function lakeLife(
  b: Batch,
  start: number,
  ground: (x: number, s: number) => number,
) {
  const a = b.add.bind(b);
  let seed = 491 + start;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 700; j++) {
    const q = start + random() * 80,
      x = -8 + random() * 113,
      edge = lakeContour(q, x);
    if (edge < 0.25 || edge > 13) continue;
    const y = ground(x, q);
    if (y < lakeLevel) continue;
    const thin = edge < 2.9 || random() < 0.51;
    const h = thin ? 0.45 + random() * 1.42 : 4.3 + random() * 6.4;
    const hue = random() < 0.42 ? 0x91ae62 : 0xb7bd86;
    for (const turn of [0, Math.PI / 2])
      a(
        foliage[thin ? 8 : 0],
        x,
        y + 0.437 * h,
        -q,
        h * (thin ? 2.14 : 0.93),
        h,
        1,
        j + turn,
        0,
        0,
        plane,
        hue,
      );
  }
  for (let i = 0; i < 5; i++) {
    const q = start + 9 + 14 * i + random() * 6,
      x = 20 + random() * 39;
    if (lakeContour(q, x) > -5) continue;
    const scale = 0.72 + random() * 0.34,
      turn = random() * Math.PI;
    for (const [c, dy, w, l] of [
      [i % 2 ? 0x34738e : 0xa53127, 0.06, 1.36, 3.6],
      [0xc69358, 0.24, 1.22, 3.5],
      [0x384343, 0.29, 0.87, 2.72],
    ]) {
      a(c, x, lakeLevel + dy, -q, w * scale, 0.35, l * scale, turn, 0, 0, ball);
    }
  }
}
