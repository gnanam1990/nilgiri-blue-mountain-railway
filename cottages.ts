import * as T from "three";
import { paint } from "./art";
import { Batch, foliage, plane } from "./model";
import { point, noise, near, tunnels, lakeLevel, lakeContour } from "./route";

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const rand = seeded(958);
// Baked one-storey plaster facades. Render sills, shades and sunken glass on
// every wall so rear-facing houses have the same detail as the front row.
function facade(door: boolean) {
  const map = paint(768, 384, (c) => {
    const plaster = c.createLinearGradient(0, 0, 0, 384);
    for (const [x, tone] of [
      [0, "#8f8373"],
      [0.19, "#f5f2e9"],
      [0.78, "#dfded1"],
      [1, "#a9a18a"],
    ] as const)
      plaster.addColorStop(x, tone);
    c.fillStyle = plaster;
    c.fillRect(0, 0, 768, 384);
    for (let k = 0; k < 30000; k++) {
      const x = rand() * 768,
        y = rand() * 384;
      c.fillStyle = k % 3 ? "#452f1811" : "#fffee622";
      c.fillRect(x, y, 1 + rand() * 4, 2 + rand() * 4);
    }
    c.fillStyle = "#736854";
    c.fillRect(0, 349, 768, 35);
    c.fillStyle = "#fff3dc";
    c.fillRect(0, 342, 768, 7);
    for (let i = 0; i < 3; i++) {
      const x = 72 + i * 253;
      if (i === 1 && door) {
        c.fillStyle = "#4b3729";
        c.fillRect(x - 6, 75, 138, 309);
        c.fillStyle = "#263e3c";
        c.fillRect(x, 83, 126, 301);
        for (let j = 0; j < 6; j++) {
          c.fillStyle = "#415548";
          c.fillRect(x + 6 + 20 * j, 127, 17, 246);
        }
        c.fillStyle = "#debb80";
        c.fillRect(x + 17, 236, 9, 9);
        continue;
      }
      c.fillStyle = "#92826b";
      c.fillRect(x - 10, 106, 169, 175);
      c.fillStyle = "#faf6e9";
      c.fillRect(x - 11, 96, 149, 172);
      c.fillStyle = "#343c33";
      c.fillRect(x - 3, 103, 134, 159);
      for (let k = 0; k < 2; k++)
        for (let l = 0; l < 3; l++) {
          c.fillStyle = ["#59737a", "#263d3c", "#162629"][l];
          c.fillRect(x + 4 + k * 61, 111 + l * 49, 53, 43);
        }
      c.fillStyle = "#544631";
      c.fillRect(x - 22, 84, 172, 13);
      c.fillStyle = "#100b0c76";
      c.fillRect(x - 10, 97, 156, 36);
      c.fillStyle = "#f9efdc";
      c.fillRect(x - 19, 260, 167, 12);
    }
    c.fillStyle = "#201c1991";
    c.fillRect(0, 0, 768, 36);
  });
  const m = new T.MeshStandardMaterial({ map, roughness: 0.94 });
  m.userData.film = 14;
  return m;
}
const walls = [facade(false), facade(true)];
const roofing = paint(512, 512, (c) => {
  c.fillStyle = "#73554a";
  c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 32; i++) {
      const x = i * 16,
        y = j * 32;
      const shade = c.createLinearGradient(x, 0, x + 16, 0);
      shade.addColorStop(0, "#92877a");
      shade.addColorStop(0.3, "#fff4dc");
      shade.addColorStop(1, "#cfc7ba");
      c.fillStyle = shade;
      c.globalAlpha = 0.62 + rand() * 0.38;
      c.fillRect(x, y, 16, 30);
      c.fillStyle = "#fff2";
      c.fillRect(x, y, 16, 3);
    }
});
const roofMat = new T.MeshStandardMaterial({
  map: roofing,
  bumpMap: roofing,
  bumpScale: 0.022,
  roughness: 0.76,
  side: T.DoubleSide,
});
roofMat.userData.film = 14;
const roof = new T.BufferGeometry();
const vs: number[] = [],
  uv: number[] = [],
  idx: number[] = [];
for (const j of [-1, 1]) {
  const n = vs.length / 3;
  vs.push(
    -0.5 * j,
    0,
    j * 0.5,
    0.5 * j,
    0,
    j * 0.5,
    0.245 * j,
    1,
    0,
    -0.245 * j,
    1,
    0,
    0.5 * j,
    0,
    j * 0.5,
    0.5 * j,
    0,
    -j * 0.5,
    0.245 * j,
    1,
    0,
  );
  uv.push(0, 0, 1, 0, 0.745, 1, 0.255, 1, 0, 0, 1, 0, 0.5, 1);
  idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n + 4, n + 5, n + 6);
}
roof.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
roof.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
roof.setIndex(idx);
roof.computeVertexNormals();
const palette = [
  0xd6b28d, 0xb1bdb3, 0x91adaf, 0xd5c58d, 0xdcaa93, 0xe5d6ba, 0x99b59d,
];
const rooftops = [
  0x813426, 0xb65636, 0x436782, 0xa33d25, 0x557571, 0x693531, 0x34608b,
];
export function settlement(
  start: number,
  b: Batch,
  ground: (x: number, s: number) => number,
) {
  const a = b.add.bind(b),
    random = seeded(start * 8483 + 353);
  const ooty = start >= 4160;
  const faced = (
    x: number,
    y: number,
    s: number,
    wide: number,
    count: number,
  ) => {
    const shade = palette[Math.floor(random() * palette.length)];
    const h = 2.83 + random() * 0.4;
    for (let i = 0; i < count; i++)
      a(
        walls[i === 0 ? 1 : 0],
        x,
        y + (i + 0.5) * h,
        -s,
        wide,
        h,
        4.96,
        0,
        0,
        0,
        undefined,
        shade,
      );
    const cap = y + count * h;
    a(0x463827, x, cap, -s, wide + 0.65, 0.164, 5.68);
    const tint =
      start >= 2640 && start < 2960
        ? 0x365644
        : rooftops[Math.floor(random() * rooftops.length)];
    a(roofMat, x, cap + 0.08, -s, wide + 0.67, 1.32, 5.72, 0, 0, 0, roof, tint);
    a(tint, x, cap + 1.42, -s, wide * 0.54, 0.16, 0.23);
    if (random() < 0.44)
      a(
        walls[0],
        x + 0.21 * wide,
        cap + 0.84,
        -s + 1.39,
        0.46,
        1.72,
        0.5,
        0,
        0,
        0,
        undefined,
        0xb59076,
      );
  };
  function trees(x: number, y: number, s: number) {
    const h = 5 + 6 * random();
    for (const angle of [0, Math.PI / 2])
      a(
        foliage[ooty ? 7 : 0],
        x,
        y + h * 0.41,
        -s,
        h * 0.8,
        h,
        1,
        angle + s,
        0,
        0,
        plane,
        0x9bb181,
      );
  }
  // Independent jittered lots with a setback from the rail and the waterfront.
  for (const east of ooty ? [false, true] : [false])
    for (let row = 0; row < 9; row++) {
      const q = start + 4.75 + row * 8.85 + random() * 1.8;
      for (let col = 0; col < (east ? 14 : 6); col++) {
        const d = (ooty ? 38 : 28) + col * 10.4 + random() * 2;
        const x = east ? 39 + col * 10.4 + random() * 2 : point(q).x - d;
        const y = ground(x, q);
        if (east && (lakeContour(q, x) < 14 || y < lakeLevel + 2)) continue;
        if (ooty && !east && q < 4290 && d < 54) continue;
        if (near(q, tunnels) < 37 || (!ooty && near(q, [2740]) < 64)) continue;
        if (
          random() < 0.29 ||
          noise(x / 30, q / 22) < -0.39 ||
          (east && x > 149)
        ) {
          trees(x, y, q);
          continue;
        }
        let low = Infinity,
          high = -Infinity;
        const width = 5.7 + random() * 1.75;
        // Sample both corners and the interior of the actual triangulated mesh.
        for (let i = 0; i <= 8; i++)
          for (let j = 0; j <= 6; j++) {
            const value = ground(
              x + (i / 8 - 0.5) * width,
              q + (j / 6 - 0.5) * 5.02,
            );
            low = Math.min(low, value);
            high = Math.max(high, value);
          }
        if (high - low > 3.3 || (east && low < lakeLevel + 1.5)) {
          trees(x, y, q);
          continue;
        }
        // A shallow cut on the uphill side limits the exposed plinth downhill.
        const base = high + 0.075 - Math.max(0, high - low - 0.52) * 0.42;
        const depth = base - low + 0.31;
        a(
          "stone",
          x,
          base - depth * 0.5,
          -q,
          width + 0.1,
          depth,
          5.1,
          0,
          0,
          0,
          undefined,
          0xd6c5af,
        );
        faced(x, base, q, width, random() < 0.39 ? 2 : 1);
      }
    }
}
// The station uses a longer wall with repeated windows under the eaves.
export const stationWall = walls[1];
export const stationRoof = roofMat;
