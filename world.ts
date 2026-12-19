import * as T from "three";
import {
  cube,
  Batch,
  group,
  mesh,
  plane,
  lamps,
  foliage,
  person,
  sign,
  scene,
  pole,
  ball,
  material,
} from "./model";
import {
  km,
  mix,
  names,
  tamil,
  hindi,
  land,
  near,
  bridges,
  tunnels,
  noise,
  point,
  yaw,
  pose,
  station,
  rand as r,
  min,
  max,
  sin,
  cos,
  abs,
  PI,
  smooth,
} from "./route";
import { requestSurface, scans, textures, cloud, paint } from "./art";
export const stops: T.Group[] = [],
  cards: T.Mesh[] = [],
  chunks: T.Group[] = [],
  mist: T.Sprite[] = [],
  falls: T.Mesh[] = [];
const teaSteam: T.Sprite[] = [];
export function chai(t: number) {
  teaSteam.forEach((m, i) => {
    const a = (t * 0.67 + i / teaSteam.length) % 1;
    m.position.set(5.26, 1.8 + a * 0.34, 1.26 + 0.07 * Math.sin(a * 6 + i));
    m.scale.set(0.1 + a * 0.24, 0.39 + a * 0.67, 1);
    m.material.opacity = 0.43 * (1 - a);
  });
}
const stoneChip = new T.IcosahedronGeometry(0.55, 0),
  sleeper = new T.BoxGeometry();
const su = sleeper.getAttribute("uv");
for (let k = 0; k < su.count; k++)
  su.setXY(k, su.getY(k) * 0.098 + 0.12, su.getX(k));
const pier = new T.BoxGeometry();
const coords = pier.getAttribute("uv");
for (let i = 0; i < coords.count; i++) coords.setY(i, coords.getY(i) * 14);
const bush = new T.IcosahedronGeometry(0.59, 0),
  rock = new T.DodecahedronGeometry(0.59);
// Smooth leaf clumps and darken their underside.
const normals = bush.getAttribute("normal"),
  positions = bush.getAttribute("position"),
  tones = [];
for (let i = 0; i < positions.count; i++) {
  const n = new T.Vector3().fromBufferAttribute(positions, i).normalize();
  normals.setXYZ(i, n.x, n.y, n.z);
  const c = 0.51 + n.y * 0.49;
  tones.push(c, c, c * 0.73);
}
bush.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
const grassMat = new T.MeshStandardMaterial({
  map: null,
  vertexColors: true,
  side: T.DoubleSide,
});
const water = new T.MeshStandardMaterial({
  color: 0x294e47,
  roughness: 0.18,
  metalness: 0.24,
});
function platform(i) {
  let s = i * 400,
    o = group(),
    b = new Batch(o),
    a = b.add.bind(b);
  pose(o, s);
  stops.push(o);
  a("stone", 5.55, 0.03, 14, 8, 0.98, 54);
  a(0xe6c06c, 1.85, 0.53, 14, 0.21, 0.025, 54);
  for (let k = -12; k < 41; k += 2)
    a(k % 4 ? 0xededdd : 0xac3920, 1.53, 0.26, k, 0.08, 0.45, 2);
  for (let z of [-6, 33]) {
    sign(
      o,
      [tamil[i], hindi[i], names[i].toUpperCase()],
      6,
      2.92,
      z,
      5,
      1.75,
      z < 0 ? -0.48 : -2.65,
    );
    for (let x of [-2, 2])
      a(
        0x26241d,
        6 + x * 0.89,
        1.26,
        z + x * (z < 0 ? 0.46 : -0.46),
        0.095,
        1.9,
        0.095,
      );
  }
  a(0xefd498, 8, 2.22, 16, 3.5, 3.5, 22);
  for (let j of [-1, 1])
    a(
      i === 7 ? 0x284739 : 0xa53a21,
      6 + j * 2.1,
      4.27,
      16,
      4.62,
      0.19,
      24,
      0,
      0,
      -j * 0.32,
    );
  for (let z = 5; z < 28; z += 4) {
    a(0x30483e, 2.45, 2.1, z, 0.14, 3.3, 0.14);
    a(0x33554b, 6.18, 1.85, z + 1, 0.2, 2.66, 1.3);
    a(lamps, 6, 3.26, z, 0.22, 0.32, 0.22);
    a("wood", 5, 0.94, z + 0.4, 0.52, 0.18, 2);
    for (let j of [-0.4, 1.2]) a(0x35382e, 5, 0.72, z + j, 0.43, 0.5, 0.12);
  }
  sign(
    o,
    [names[i].toUpperCase()],
    2.25,
    3.18,
    15,
    4,
    0.78,
    -PI / 2,
    "#153333",
    "#fff5ce",
  );
  // Timber battens and a rolled-edge metal worktop at the Hillgrove counter.
  if (i === 3) {
    for (let h = 0; h < 24; h++)
      a("wood", 5.49, 1.037, -0.916 + h / 6, 0.98, 1.082, 0.162);
    for (let plank = 0; plank < 5; plank++)
      a(
        plank % 2 ? "wood" : "metal",
        5.1 + plank * 0.201,
        1.564,
        1,
        0.2,
        0.047,
        4,
      );
  } else a("wood", 6, 1.04, 1, 2, 1.1, 4);
  a(0x922514, 6, 3.21, 1, 2.65, 0.16, 4.6);
  if (i === 3) {
    // A timber back to the stall frames the tea maker against the forest.
    for (let k = 0; k < 12; k++)
      a("wood", 6.94, 1.49, -0.82 + k * 0.331, 0.14, 1.77, 0.323);
    a("wood", 6.79, 2.25, 1, 0.4, 0.063, 4);
    sign(
      o,
      ["HILLGROVE  •  CHAI"],
      6.83,
      2.657,
      1,
      1.61,
      0.282,
      -PI / 2,
      "#173936",
      "#ffeac2",
    );
    for (let k = 0; k < 14; k++) {
      a(
        k % 3 === 1 ? "brass" : "steel",
        6.7,
        2.349,
        -0.84 + k * 0.275,
        0.156,
        0.136,
        0.156,
        0,
        0,
        0,
        pole,
      );
      a(
        0x433326,
        6.7,
        2.429,
        -0.84 + k * 0.275,
        0.171,
        0.026,
        0.171,
        0,
        0,
        0,
        pole,
      );
    }
  }
  for (let z of [-0.83, 2.83]) a(0x49352b, 5.1, 2.28, z, 0.08, 1.7, 0.08);
  sign(
    o,
    ["CHAI   •   BAJJI"],
    i === 0 ? 5.07 : 4.77,
    i === 3 ? 3.25 : 2.88,
    1,
    i === 0 ? 2.98 : 3.8,
    0.71,
    -PI / 2,
    "#a0321e",
    "#fff2ce",
  );
  for (let j = 0; j < 8; j++) {
    a(
      0xde9a42,
      5.22,
      1.66,
      0.32 + r() * 0.64,
      0.148,
      0.093,
      0.11,
      0,
      0,
      0,
      ball,
    );
    const cupZ = 1.29 + j * 0.123;
    a(0xad562e, 5.19, 1.66, cupZ, 0.094, 0.137, 0.094, 0, 0, 0, pole);
    if (i === 3) {
      a(0xd5834b, 5.19, 1.725, cupZ, 0.104, 0.019, 0.104, 0, 0, 0, pole);
      a(0x522c1b, 5.19, 1.735, cupZ, 0.087, 0.003, 0.087, 0, 0, 0, pole);
    }
  }
  a("brass", 5.33, 1.84, -0.28, 0.39, 0.56, 0.39, 0, 0, 0, pole);
  person(b, 2.56, 0.522, -3.3, "master");
  person(b, 5.75, 0.604, 1, "vendor");
  // Stacked steel tumblers, a tray and warm glass jars along the counter.
  for (let k = 0; k < 4; k++) {
    a(
      "steel",
      5.15,
      1.708,
      -0.63 + k * 0.148,
      0.122,
      0.236,
      0.122,
      0,
      0,
      0,
      pole,
    );
    a(
      "metal",
      5.15,
      1.83,
      -0.63 + k * 0.148,
      0.105,
      0.007,
      0.105,
      0,
      0,
      0,
      pole,
    );
    a("brass", 5.14, 1.72, 2.16 + k * 0.167, 0.139, 0.26, 0.139, 0, 0, 0, pole);
    a(
      "steel",
      5.14,
      1.86,
      2.16 + k * 0.167,
      0.157,
      0.034,
      0.157,
      0,
      0,
      0,
      pole,
    );
  }
  a("steel", 5.23, 1.596, 0.66, 0.5, 0.024, 0.95);
  if (i === 3) {
    const wisp = paint(64, 128, (c) => {
      const g = c.createRadialGradient(32, 63, 1, 32, 63, 31);
      g.addColorStop(0, "#fff4dcb9");
      g.addColorStop(1, "#ffffff00");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 128);
    });
    for (let n = 0; n < 6; n++) {
      const m = new T.Sprite(
        new T.SpriteMaterial({
          map: wisp,
          transparent: true,
          opacity: 0.31,
          depthWrite: false,
        }),
      );
      o.add(m);
      teaSteam.push(m);
    }
  }
  for (let z of [-8, 9, 28, 36]) {
    a("metal", 8.65, 2.85, z, 0.09, 4.8, 0.09, 0, 0, 0, pole);
    a("metal", 8.17, 5.18, z, 1.1, 0.09, 0.09);
    a(lamps, 7.65, 5.02, z, 0.27, 0.29, 0.27, 0, 0, 0, ball);
  }
  if (i === 3)
    for (let j of [0, 1, 2]) {
      a(0x685345, 6, 5.28, 6 + j, 0.4, 0.63, 0.37, 0, 0, 0, ball);
      a(0x38291e, 5.89, 5.6, 6 + j, 0.33, 0.33, 0.3, 0, 0, 0, ball);
      a(0x695346, 5.7, 5.08, 6 + j, 0.7, 0.06, 0.06, 0, 0, 0.3);
      for (let side of [-1, 1]) {
        a(
          0x755d47,
          5.85,
          5.22,
          6 + j + side * 0.18,
          0.11,
          0.42,
          0.1,
          0,
          0,
          -0.5,
          pole,
        );
        a(
          0xc29b76,
          5.78,
          5.57,
          6 + j + side * 0.145,
          0.08,
          0.1,
          0.1,
          0,
          0,
          0,
          ball,
        );
      }
      a(0xa68a70, 5.73, 5.55, 6 + j, 0.12, 0.14, 0.19, 0, 0, 0, ball);
    }
  let map = paint(384, 256, (c) => {
    c.fillStyle = "#ffe4a6";
    c.fillRect(0, 0, 384, 256);
    c.fillStyle = "#94c8c9";
    c.fillRect(10, 10, 364, 180);
    c.fillStyle = "#fff5b9";
    c.beginPath();
    c.arc(252, 65, 34, 0, 2 * PI);
    c.fill();
    for (let k = 0; k < 3; k++) {
      c.fillStyle = ["#668a91", "#346463", "#163e42"][k];
      c.beginPath();
      c.moveTo(10, 190);
      for (let x = 10; x < 374; x++)
        c.lineTo(
          x,
          102 + k * 29 + 23 * sin(x / 40 + i + k * 4) + 8 * sin(x / 11 + k),
        );
      c.lineTo(374, 190);
      c.fill();
    }
    c.fillStyle = "#1a302a";
    c.font = "bold 27px serif";
    c.textAlign = "center";
    c.fillText(names[i].toUpperCase(), 192, 232, 350);
  });
  let card = mesh(
    o,
    new T.BoxGeometry(0.62, 0.42, 0.024),
    new T.MeshBasicMaterial({ map, color: new T.Color(1.8, 1.8, 1.8) }),
    3.9,
    1.62,
    1,
  );
  let halo = new T.Sprite(
    new T.SpriteMaterial({
      map: cloud,
      color: 0xffbe43,
      opacity: 0.35,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  halo.scale.set(1.4, 1.2, 1);
  card.add(halo);
  cards.push(card);
  let light = new T.PointLight(0xffb14f, 32, 14);
  light.position.set(4, 3, 4);
  o.add(light);
  b.finish();
}
function surface(
  verts: number[],
  uv: number[],
  indices: number[],
  mat,
  parent,
  colors?: number[],
) {
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  if (colors) g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return mesh(parent, g, mat);
}
function arch(o, s, len, tunnel = false) {
  let p = point(s),
    q = point(s + len),
    L = p.distanceTo(q),
    v = [],
    u = [],
    ind = [];
  function face(a, b, c, d) {
    let i = v.length / 3;
    for (let [x, y, z] of [a, b, c, d]) {
      let f = z / L;
      v.push(
        p.x + (q.x - p.x) * f + x * cos(A),
        p.y + (q.y - p.y) * f + y,
        p.z - len * f + x * sin(-A),
      );
      u.push((z + x) / 4, y / 4);
    }
    ind.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  let A = -Math.atan((q.x - p.x) / len);
  if (tunnel) {
    for (let j = 0; j < 24; j++) {
      let a = (PI * j) / 24,
        b = (PI * (j + 1)) / 24;
      function pt(t, r, z) {
        return [cos(t) * r, 2 + sin(t) * r, z];
      }
      face(pt(a, 2.6, 0), pt(b, 2.6, 0), pt(b, 2.6, L), pt(a, 2.6, L));
      for (let z of [0, L])
        face(pt(a, 2.6, z), pt(b, 2.6, z), pt(b, 6, z), pt(a, 6, z));
    }
    for (let x of [-2.6, 2.6]) {
      face([x, -1, 0], [x, 2, 0], [x, 2, L], [x, -1, L]);
      for (let z of [0, L])
        face([x, -1, z], [x, 2, z], [x * 2.3, 2, z], [x * 2.3, -1, z]);
    }
  } else {
    for (let j = 0; j < 20; j++) {
      function foot(t) {
        return -8 + 6 * Math.sqrt(max(0, 1 - ((t - 0.5) * 2) ** 2));
      }
      let a = j / 20,
        b = (j + 1) / 20;
      for (let x of [-1.83, 1.83])
        face(
          [x, -0.3, a * L],
          [x, -0.3, b * L],
          [x, foot(b), b * L],
          [x, foot(a), a * L],
        );
      face(
        [-1.83, foot(a), a * L],
        [1.83, foot(a), a * L],
        [1.83, foot(b), b * L],
        [-1.83, foot(b), b * L],
      );
    }
  }
  let m = material(tunnel ? "moss" : "masonry");
  m.side = T.DoubleSide;
  surface(v, u, ind, m, o);
  if (!tunnel) {
    const trim = new Batch(o);
    for (let k = 0; k < 14; k++) {
      let theta = ((k + 0.5) * PI) / 14;
      let f = 0.5 - 0.5 * cos(theta),
        Y = -8 + 6 * sin(theta);
      for (let side of [-1, 1])
        trim.add(
          "masonry",
          p.x + (q.x - p.x) * f + side * 1.84 * cos(A),
          p.y + (q.y - p.y) * f + Y,
          p.z - len * f - side * 1.84 * sin(A),
          0.13,
          0.43,
          L * 0.116,
          A,
          PI * 0.5 - theta,
          0,
          cube,
          0xe3dbbf,
        );
    }
    trim.finish();
  }
}
function sector(start) {
  let o = group(),
    b = new Batch(o),
    a = b.add.bind(b);
  chunks.push(o);
  o.userData.s = start + 40;
  let v = [],
    u = [],
    ind = [],
    colors = [],
    cols = [];
  for (let x = -120; x <= 120; x += abs(x) > 150 ? 15 : abs(x) > 42 ? 3 : 1)
    cols.push(x);
  let N = cols.length;
  for (let j = 0; j <= 80; j++) {
    let s = start + j,
      p = point(s),
      B = near(s, bridges),
      F = near(s, tunnels);
    cols.forEach((d, k) => {
      let x = p.x + d,
        y = land(s, x, p, B, F),
        i = v.length / 3,
        c =
          (0.78 + noise(x / 17, s / 17) * 0.36 + noise(x / 4, s / 4) * 0.22) *
          (0.49 + 0.51 * smooth((abs(d) - 1) / 2)) *
          (0.7 + 0.3 * sin(0.7 * x + 0.25 * s) ** 2);
      v.push(x, y, -s);
      u.push(x / 6, (s + y * 0.42) / 6);
      let shade = s >= 1520 && s < 3920 && abs(d) > 6 ? 0.44 : 0.88;
      colors.push(c * 0.61 * shade, c * 1.25 * shade, c * 0.45 * shade);
      if (j && k && !(F <= 26 && d > -3 && d <= 3))
        ind.push(i - N - 1, i - N, i, i, i - 1, i - N - 1);
    });
    if (j === 80) break;
    if (j % 36 === 0 && station(s) > 47 && F > 32 && B > 64) {
      let dx = p.x - 4.3;
      a("wood", dx, p.y + 2.76, -s, 0.151, 6.8, 0.151);
      a(0x442f1d, dx, p.y + 5.6, -s, 1.66, 0.13, 0.12);
      for (let e of [-0.6, 0, 0.6])
        a(0x848b7d, dx + e, p.y + 5.8, -s, 0.12, 0.25, 0.12, 0, 0, 0, pole);
    }
    let q = point(s + 1),
      L = p.distanceTo(q),
      A = -Math.atan(q.x - p.x),
      E = Math.asin((q.y - p.y) / L),
      x = (p.x + q.x) / 2,
      y = (p.y + q.y) / 2,
      z = -s - 0.5;
    function strip(k, d, h, w, H) {
      a(k, x + d * cos(A), y + h, z - d * sin(A), w, H, L + 0.055, A, E);
    }
    // Wide ballast shoulders, rusted web and flange, bright worn rail crown.
    strip("gravel", 0, -0.314, 3.25, 0.39);
    for (const d of [-0.535, 0.535]) {
      strip("rail", d, -0.012, 0.133, 0.027);
      strip("rail", d, 0.044, 0.027, 0.109);
      strip("steel", d, 0.103, 0.068, 0.039);
    }
    for (let j of [-0.25, 0.25]) {
      let xx = x - j * (q.x - p.x),
        zz = z + j;
      a(
        "wood",
        xx,
        y - 0.096,
        zz,
        2.07,
        0.14,
        0.19,
        A,
        E,
        0,
        sleeper,
        Math.sin(s * 53 + j) > 0.2 ? 0xcfbfab : 0x998a80,
      );
    }
    if (s >= 400 && s < 2400) {
      strip(0x5f4133, 0, 0.03, 0.19, 0.14);
      for (let k = 0; k < 5; k++)
        a(
          "metal",
          p.x + ((q.x - p.x) * k) / 5,
          p.y + 0.12,
          -s - k / 5,
          0.22,
          0.072,
          0.085,
          A,
          E,
        );
    }
    if (B <= 60) {
      strip("masonry", 0, -0.48, 4.16, 0.38);
      for (let j of [-1, 1]) {
        let R = j * 1.89;
        a(
          "stone",
          x + cos(A) * R,
          y - 0.24,
          z - sin(A) * R,
          0.31,
          0.15,
          L - 0.026,
          A,
          E,
        );
        if ((s * 179) % 7 < 4)
          a(
            foliage[8],
            x + cos(A) * 2.05 * j,
            y - 0.43,
            z - sin(A) * 2.05 * j,
            1.42,
            0.46,
            1,
            A + PI / 2,
            0,
            0,
            plane,
            0x81985a,
          );
      }
      for (let d of [-1.94, 1.94]) {
        for (let h of [0.45, 0.87]) strip("metal", d, h, 0.045, 0.045);
        a(
          "metal",
          x + d * cos(A),
          y + 0.28,
          z - d * sin(A),
          0.058,
          1.26,
          0.058,
        );
      }
    }
    if (bridges.some((n) => s >= n - 60 && s < n + 60 && (s - n) % 12 === 0)) {
      arch(o, s, 12);
      a("masonry", p.x, p.y - 32, -s, 3.78, 55, 2.45, A, 0, 0, pier, 0xad967e);
      a("moss", p.x, p.y - 7.3, -s, 4.07, 0.68, 3, A);
    }
    if (tunnels.some((n) => s >= n - 26 && s < n + 26 && (s - n) % 4 === 0))
      arch(o, s, 4, true);
    if (B > 42 && B < 59 && F > 35) {
      for (let side of [-1, 1]) {
        let X = p.x + side * (2.8 + r() * 3);
        a(
          foliage[0],
          X,
          land(s, X) + 0.54,
          -s,
          3.32,
          3.2,
          1,
          r() * PI,
          0,
          0,
          plane,
          0x779a53,
        );
      }
    }
    if (F < 28 || B < 50) continue;
    const inStation = station(s) < 42;
    if (!inStation && s > 400 && s < 3800 && sin(s / 30) > 0.1)
      strip("moss", -3.25, 0.68, 0.48, 2.44);
    if (!inStation && s > 380 && s < 1760 && j % 2 === 0 && cos(s / 41) > 0.1) {
      let X = p.x - 6.6;
      a(
        "rock",
        X,
        land(s, X) - 0.45,
        -s,
        5.9,
        5.5 + sin(s * 0.07) * 2.6,
        4.2,
        s,
        0.15,
        0.17,
        rock,
        0x839378,
      );
    }
    if (j % 2 === 0 && s < 1500) {
      let dx = p.x + (inStation || j % 4 ? -1 : 1) * (4 + r() * 8);
      let size = 0.8 + r() * 1.75;
      for (let k of [0, 1])
        a(
          foliage[0],
          dx,
          land(s, dx) + size * 0.18,
          -s,
          size * 1.7,
          size,
          1,
          (k * PI) / 2,
          0,
          0,
          plane,
          0x85995c,
        );
    }
    if (j % 3 === 0 && s < 1510 && !inStation) {
      const x = p.x + (j % 2 ? -1 : 1) * (3.1 + 1.4 * sin(j * 0.7) ** 2);
      a(
        foliage[9],
        x,
        land(s, x),
        -s,
        4.6,
        4.7,
        4.8,
        j,
        0,
        0,
        scans.fern,
        0x93ae59,
      );
    }
    if (j % 8 === 0 && inStation) {
      let xx = p.x - 8 - r() * 6;
      a(foliage[3], xx, land(s, xx) + 2, -s, 5, 5, 1, r() * PI, 0, 0, plane);
    }
    for (let k = 0; k < 7; k++) {
      const d = (inStation || k % 2 ? -1 : 1) * (2.1 + r() ** 2 * 6.2),
        x = p.x + d,
        Z = s + r(),
        h = land(Z, x);
      if (k === 0 && r() < 0.26)
        a(
          "boulder",
          x,
          h - 0.14,
          -Z,
          0.24 + r() * 0.43,
          0.74,
          0.78,
          r() * PI,
          0.16 * r(),
          0.24 * r(),
          scans.boulder,
        );
      if (k === 1 || k === 3) {
        let f = 0.95 + r() * 2;
        a(
          foliage[9],
          x,
          h - 0.035,
          -Z,
          f,
          f,
          f,
          r() * PI,
          0,
          0,
          scans.fern,
          r() < 0.4 ? 0xc3d574 : 0xffffff,
        );
      } else {
        let H = 1.4 + r() * 3.2;
        a(
          foliage[5],
          x,
          h - 0.05,
          -Z,
          5.7,
          H,
          5.7,
          r() * PI,
          0,
          0,
          scans.grass,
          r() < 0.38 ? 0xd2aa56 : 0x9aba5d,
        );
      }
    }
  }
  let tea = start >= 1520 && start < 3920;
  // Project shadows from near trees onto the terrain even on mobile.
  function shadeGround(s: number, d: number, size: number) {
    for (
      let y = max(0, Math.floor(s - start - size));
      y <= min(80, s - start + size);
      y++
    ) {
      let middle = cols.findIndex((x) => x >= d);
      for (
        let k = max(0, middle - Math.ceil(size));
        k < min(cols.length, middle + size);
        k++
      ) {
        let f =
          1 - 0.67 * smooth(1 - Math.hypot(cols[k] - d, y + start - s) / size);
        for (let l = 0; l < 3; l++) colors[(y * N + k) * 3 + l] *= f;
      }
    }
  }
  for (let j = 0; j < (tea ? 65 : 276); j++) {
    const s = start + r() * 80,
      p = point(s),
      d = (r() < 0.49 ? -1 : 1) * (5 + r() ** 1.4 * 105);
    if (
      (station(s) < 46 && abs(d) < 16) ||
      (near(s, tunnels) < 30 && abs(d) < 10) ||
      (near(s, bridges) < 49 && abs(d) < 13) ||
      (s > 4200 && d > 10)
    )
      continue;
    let x = p.x + d,
      h = land(s, x);
    let kind =
      s < 410
        ? r() < 0.38
          ? 1
          : r() < 0.56
            ? 3
            : 0
        : s > 3900
          ? s < 4230
            ? 2
            : 7
          : tea
            ? 4
            : r() < 0.73
              ? 0
              : 6;
    let H =
      (kind === 3
        ? 4
        : kind === 2
          ? 16
          : kind === 4
            ? 13
            : kind === 1
              ? 10
              : 9) *
      (0.65 + r() * 0.83);
    if (tea && r() < 0.54) continue;
    if (abs(d) < 9 && kind === 0) H *= 0.58;
    let ang = r() * PI,
      w = H * [1, 0.67, 0.42, 1.12, 0.65, 0, 1, 0.73][kind];
    if (abs(d) < 50) shadeGround(s, d - 2, H * 0.71);
    for (let l = 0; l < (abs(d) > 55 ? 1 : 2); l++) {
      a(
        foliage[kind],
        x,
        h + H * 0.465,
        -s,
        w,
        H,
        1,
        ang + l * PI * 0.5,
        0,
        0,
        plane,
        r() > 0.48 ? 0xcfdcaa : 0xa4b694,
      );
    }
    if (
      abs(d) < 17 &&
      kind !== 1 &&
      kind !== 3 &&
      !(s > 400 && s < 490 && d > 0)
    )
      a("bark", x, h + H * 0.14, -s, 0.14, H * 0.32, 0.14, 0, 0, 0, pole);
  }
  if (tea) {
    for (let j = 0; j < 200; j++) {
      const s = start + ((j * 13.31) % 80);
      const p = point(s),
        d = (j % 2 ? 1 : -1) * (13 + Math.pow(sin(j * 34.13), 2) * 65);
      if (near(s, bridges) > 70 || abs(d) < 15 || land(s, p.x + d) > p.y - 4)
        continue;
      const H = 7 + 7 * sin(j * 6.12) ** 2;
      for (let k of [0, 1])
        a(
          foliage[0],
          p.x + d,
          land(s, p.x + d) + H * 0.42,
          -s,
          H * 1.2,
          H,
          1,
          j + (k * PI) / 2,
          0,
          0,
          plane,
          0x98aa71,
        );
    }
  }
  surface(v, u, ind, grassMat, o, colors);
  if (start === 2240) {
    const base = point(2297);
    for (const [dx, dz, k] of [
      [9.7, -1.24, "tea1"],
      [9.5, 1.06, "tea2"],
    ] as const) {
      const x = base.x + dx,
        z = base.z + dz;
      person(b, x, land(-z, x) + 0.26, z, k);
    }
  }
  if (tea) {
    let bushRoot = group(o),
      batch = new Batch(bushRoot);
    o.userData.tea = bushRoot;
    for (let j = 0; j < 80; j++) {
      let s = start + (j % 40) * 2 + Math.floor(j / 40),
        p = point(s);
      for (let k = -37; k <= 37; k++) {
        let d =
          k * 2.14 +
          sin(s / 33 + k * 0.12) * 4.4 +
          sin(s / 14 + k * 0.14) * 1.2;
        if (
          abs(d) > 75 ||
          abs(d) < (station(s) < 46 ? 15 : 5) ||
          (near(s, bridges) < 60 && abs(d) < 12) ||
          (near(s, tunnels) < 30 && abs(d) < 9)
        )
          continue;
        let x = p.x + d,
          y = land(s, x, p);
        const slope = Math.atan(
          (land(s + 1, point(s + 1).x + d) - land(s - 1, point(s - 1).x + d)) /
            2,
        );
        const lean = Math.atan((land(s, x + 1, p) - land(s, x - 1, p)) / 2);
        // A clipped hedge cannot continue across a vertical rock cut.
        // Fill the steep shoulders with irregular shola crowns instead.
        if (
          abs(slope) > 0.56 ||
          abs(lean) > 0.61 ||
          (near(s, bridges) < 59 && p.y - y > 6)
        ) {
          if (abs(d) > 12 && (j * 5 + k) % 4 === 0) {
            const height = 5.6 + sin(s * 0.41 + k) * 2.4;
            for (const angle of [0, PI / 2]) {
              a(
                foliage[0],
                x,
                y + height * 0.39,
                -s,
                height * 1.31,
                height,
                1,
                angle + k,
                0,
                0,
                plane,
                0x91a46b,
              );
            }
          }
          continue;
        }
        const footpath =
          abs(s - 2297) < 4.5 && abs(x - point(2297).x - 11.69) < 3.12;
        batch.add(
          "tea",
          x,
          y + (footpath ? 0.09 : 0.47),
          -s,
          2.35 / cos(lean),
          footpath ? 0.56 : 1.6,
          3.09 / cos(slope),
          yaw(s),
          slope,
          lean,
          bush,
          r() < 0.5 ? 0x659240 : 0x72a745,
        );
        if (abs(d) < 68 && s % 2 === 0) {
          batch.add(
            foliage[8],
            x,
            y + (footpath ? 0.19 : 0.55),
            -s,
            4.37 / cos(slope),
            footpath ? 0.82 : 1.68,
            1,
            PI / 2 + yaw(s),
            0,
            slope,
            plane,
            r() < 0.5 ? 0xc3da86 : 0xa6c379,
          );
        }
        if (r() < 0.0006 && abs(s - 2297) > 11) {
          person(b, x, y + 0.07, -s, Math.floor(x * 7) % 2 ? "tea1" : "tea2");
        }
      }
    }
    batch.finish();
  }
  if ((start >= 2400 && start <= 2880) || start >= 4240)
    for (let j = 0; j < 32; j++) {
      let s = start + r() * 80,
        x = point(s).x - (s > 4239 && s < 4290 ? 41 : 24) - r() * 45,
        h = land(s, x);
      a(r() < 0.5 ? 0xe7cb9b : 0xe8ece0, x, h, -s, 9, 10, 7);
      let col =
        start >= 2640 && start < 2940
          ? 0x33513b
          : r() < 0.55
            ? 0xab3d23
            : 0x22659a;
      for (let j of [-1, 1]) {
        a(col, x + j * 2.4, h + 5.7, -s, 5.2, 0.32, 8, 0, 0, -j * 0.31);
        a(0x233439, x + 4.54, h + 3, -s + j * 1.7, 0.12, 1.4, 1.13);
      }
    }
  // Fastenings, loose shoulder stone, kilometre markers and line wires.
  let detail = group(o),
    hardware = new Batch(detail);
  o.userData.detail = detail;
  for (let j = 0; j < 80; j++) {
    const s = start + j,
      p = point(s),
      a = yaw(s),
      q = point(s + 1);
    for (let side of [-1, 1]) {
      for (let h of [0.25, 0.75]) {
        let xx = p.x + (q.x - p.x) * h + 0.535 * side * cos(a),
          zz = -s - h - 0.535 * side * sin(a);
        hardware.add("metal", xx, p.y - 0.017, zz, 0.29, 0.023, 0.159, a);
        for (let k of [-1, 1])
          hardware.add(
            "rail",
            xx + 0.106 * k * cos(a),
            p.y + 0.008,
            zz - 0.106 * k * sin(a),
            0.047,
            0.049,
            0.05,
            a,
          );
      }
      for (let i = 0; i < 11; i++) {
        let d = side * (0.82 + r() * 0.99),
          f = 0.025 + r() * 0.092,
          off = r();
        hardware.add(
          0x605952,
          p.x + (q.x - p.x) * off + d * cos(a),
          p.y - 0.12 - max(0, abs(d) - 1.46) * 0.6,
          -s - off - d * sin(a),
          f,
          f * 0.81,
          f * 1.15,
          r(),
          r(),
          r(),
          stoneChip,
        );
      }
    }
    if (
      s >= 0 &&
      s <= 4400 &&
      near(s, tunnels) > 30 &&
      near(s, bridges) > 61 &&
      station(s) > 42 &&
      Math.floor(mix(km, s + 1)) > Math.floor(mix(km, s))
    ) {
      b.add(0xebe8d6, p.x + 2.43, p.y + 0.13, -s, 0.52, 1.18, 0.27);
      b.add(0xe4aa1e, p.x + 2.43, p.y + 0.78, -s, 0.54, 0.16, 0.29);
      sign(
        o,
        [Math.floor(mix(km, s + 1)) + ""],
        p.x + 2.43,
        p.y + 0.51,
        -s + 0.15,
        0.43,
        0.34,
        0,
        "#eee8d6",
        "#0d1515",
      );
    }
    if (
      j % 36 === 0 &&
      station(s) > 47 &&
      near(s, tunnels) > 32 &&
      near(s, bridges) > 64
    ) {
      const end = point(s + 36);
      if (
        station(s + 36) > 47 &&
        near(s + 36, tunnels) > 32 &&
        near(s + 36, bridges) > 64 &&
        j === 0
      )
        for (let side of [-0.6, 0.6])
          for (let m = 0; m < 6; m++) {
            let dx = (end.x - p.x) / 6,
              dy =
                (end.y - p.y) / 6 -
                0.65 * (sin(((m + 1) * PI) / 6) - sin((m * PI) / 6));
            hardware.add(
              0x191714,
              p.x - 4.3 + side + dx * (m + 0.5),
              p.y +
                5.86 +
                ((end.y - p.y) * m) / 6 -
                0.65 * sin((m * PI) / 6) +
                dy * 0.5,
              -s - 6 * m - 3,
              0.022,
              0.022,
              Math.hypot(6, dx, dy),
              -Math.atan(dx / 6),
              Math.atan2(dy, Math.hypot(dx, 6)),
            );
          }
    }
  }
  hardware.finish();
  b.finish();
}
const ready = new Map<string, Promise<void>>();
export function terrainAssets(s: number) {
  const tasks = [];
  for (let k of ["tea", "rock"]) {
    if ((k === "tea" && s < 1200) || (k === "rock" && s < 205)) continue;
    if (!ready.has(k))
      ready.set(
        k,
        requestSurface(k).then(() => {
          const m = material(k);
          m.map = textures[k];
          m.normalMap = textures[k + "nor_gl"];
          m.aoMap = m.roughnessMap = textures[k + "arm"];
          m.needsUpdate = true;
        }),
      );
    tasks.push(ready.get(k));
  }
  return Promise.all(tasks);
}

export async function world(progress) {
  grassMat.map = textures.ground;
  grassMat.normalMap = textures.groundnor_gl;
  grassMat.aoMap = grassMat.roughnessMap = textures.groundarm;
  material("tea").vertexColors = true;
  material("tea").bumpScale = 0.56;
  for (let i = 0; i < 12; i++) platform(i);
  for (let i = -160; i < 4640; i += 80) {
    sector(i);
    if (i % 400 === 0) {
      progress(i / 4640);
      await new Promise((f) => setTimeout(f, 0));
    }
  }
  for (let n of bridges) {
    let o = group(),
      b = new Batch(o),
      p = point(n);
    let pool = mesh(
      o,
      new T.CircleGeometry(1, 56),
      water,
      p.x,
      p.y - 29 - (n > 400 ? 14 : 0),
      -n,
    );
    pool.scale.set(46, 10, 1);
    pool.rotation.x = -PI / 2;
    if (n > 400 && n < 2100)
      for (let j = 0; j < 15; j++) {
        let m = mesh(
          o,
          plane,
          new T.MeshBasicMaterial({
            map: cloud,
            transparent: true,
            depthWrite: false,
            opacity: 0.69,
          }),
          p.x - 32 + r() * 4,
          p.y - 18,
          -n + r() * 9,
        );
        m.scale.set(5, 69, 1);
        m.rotation.y = 1.35;
        falls.push(m);
      }
    b.finish();
  }
  let lake = mesh(
    scene,
    new T.CircleGeometry(230, 96),
    water,
    point(4400).x + 218,
    point(4400).y - 9,
    -4410,
  );
  lake.rotation.x = -PI / 2;
  lakeTown();
  for (let i = 0; i < 130; i++) {
    let m = new T.Sprite(
      new T.SpriteMaterial({
        map: cloud,
        transparent: true,
        opacity: 0.125,
        depthWrite: false,
      }),
    );
    scene.add(m);
    mist.push(m);
  }
}
export function view(s, t, low) {
  if (ready.size < 2) terrainAssets(s);
  chunks.forEach((o) => {
    let d = abs(o.userData.s - s);
    o.visible = d < (low ? 151 : 202);
    o.userData.detail.visible = d < 66;
    if (o.visible)
      for (let obj of o.children as any[]) {
        if (
          obj.isInstancedMesh &&
          [foliage[5], foliage[9], material("boulder")].includes(obj.material)
        ) {
          obj.visible = d < 70;
          continue;
        }
        if (obj.isInstancedMesh && foliage.includes(obj.material)) {
          const fraction = d > 122 ? 0.38 : d > 80 ? 0.7 : 1;
          obj.count = Math.ceil(obj.instanceMatrix.count * fraction);
        }
      }
    if (o.userData.tea) {
      let tea = o.userData.tea;
      tea.visible = d < (low ? 113 : 153);
      tea.children[0].count = Math.floor(
        tea.children[0].instanceMatrix.count * (d > (low ? 75 : 148) ? 0.5 : 1),
      );
    }
  });
  stops.forEach((o, i) => {
    o.visible = abs(s - i * 400) < 136;
    cards[i].rotation.y = t * 1.6;
    cards[i].position.y = 1.61 + 0.09 * sin(t * 3);
  });
  falls.forEach(
    (m, i) =>
      (m.position.y = point(-m.position.z).y - 14 - ((i + t * 14) % 12)),
  );
  mist.forEach((m, i) => {
    let z = Math.floor((s + 300 - i * 61) / 600) * 600 + i * 61,
      p = point(z),
      x = sin(i * 767) * 190 + 16 * sin(i + t * 0.071);
    m.position.set(p.x + x, p.y + sin(i * 76) * 13 + 4 - x * 0.16, -z);
    m.visible =
      abs(z - s) < 174 &&
      (abs(z - s) > 53 || x < -45 || abs(x) > 122) &&
      (!low || i % 3 === 0);
    m.scale.set(117, 19 + 10 * sin(i), 1);
    const valley = smooth((s - 430) / 480) * (1 - smooth((s - 2700) / 800));
    m.material.opacity = 0.046 + valley * 0.033;
    if (i % 8 === 0 && valley > 0.2) {
      m.position.x = p.x + 21 * sin(i * 932 + t * 0.1);
      m.position.y = p.y - 12 + sin(t * 0.13 + i) * 5;
      m.scale.set(100, 20, 1);
      m.visible = abs(z - s) < 105;
    }
  });
}
// Hillside across Ooty Lake. All shore and house heights use the same function.
function lakeTown() {
  const town = group(),
    b = new Batch(town),
    a = b.add.bind(b);
  const level = point(4400).y - 9;
  let seed = 247;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bank = (q: number) =>
    53 + 9 * sin(q * 0.035) + 6 * sin(q * 0.065) + 4 * noise(q * 0.044, 15);
  const ground = (d: number, q: number) =>
    level -
    1.7 +
    Math.max(0, d) * (0.31 + noise(q * 0.014, d * 0.017) * 0.22) +
    Math.min(1, Math.max(0, d / 16)) * noise(q * 0.055, d * 0.033) * 2;
  const vs = [],
    uv = [],
    indices = [],
    colors = [];
  for (let j = 0; j <= 158; j++)
    for (let i = 0; i <= 44; i++) {
      const q = 4200 + j * 3,
        d = (i - 1) * 3,
        x = bank(q) + d;
      const k = vs.length / 3;
      vs.push(x, ground(d, q), -q);
      uv.push(x * 0.19, q * 0.19);
      const c = 0.46 + random() * 0.24;
      colors.push(c * 0.66, c * 1.12, c * 0.55);
      if (i && j) indices.push(k - 46, k - 45, k, k, k - 1, k - 46);
    }
  surface(vs, uv, indices, grassMat, town, colors);
  const tree = (x: number, y: number, q: number, h: number) => {
    for (const angle of [0, 1.57])
      a(
        foliage[2],
        x,
        y + h * 0.45,
        -q,
        h * 0.77,
        h,
        1,
        angle + q,
        0,
        0,
        plane,
        0xa8b78d,
      );
  };
  for (let j = 0; j < 110; j++) {
    const q = 4220 + j * 3.6,
      d = 5 + random() * 6,
      x = bank(q) + d;
    tree(x, ground(d, q), q, 5 + random() * 7);
  }
  for (let j = 0; j < 45; j++)
    for (let i = 0; i < 9; i++) {
      const q = 4220 + j * 8.5 + random() * 2,
        d = i * 10 + 13 + random() * 3,
        x = bank(q) + d,
        y = ground(d, q);
      if (random() < 0.33) {
        tree(x, y, q, 7 + random() * 9);
        continue;
      }
      const tint = [0xe5d8ad, 0xbbd0bb, 0xe1cdbe, 0xe4e3d3, 0xd4bab1][
        Math.floor(random() * 5)
      ];
      const roof = [0xa4482c, 0x8e3722, 0x375d71, 0x556362][
        Math.floor(random() * 4)
      ];
      const h = 2.1 + Math.floor(random() * 2) * 2.4;
      a(tint, x, y + h * 0.5 - 1.3, -q, 6.8, h + 2.6, 5.15);
      for (const j of [-1, 1]) {
        a(roof, x, y + h + 0.39, -q + j * 1.48, 7.32, 0.21, 3.19, 0, j * 0.32);
        a(0x41352d, x - 3.46, y + h - 1.2, -q + j * 1.28, 0.11, 1.14, 1.01);
        a(0x364146, x + j * 1.72, y + h - 1.2, -q + 2.59, 1.05, 1.22, 0.08);
      }
    }
  for (let i = 0; i < 14; i++) {
    const q = 4334 + 7 * i + sin(7.92 * i) * 18,
      x = 22 + 14 * sin(i * 3.79);
    const s = 0.81 + random() * 0.43;
    a(
      i % 3 ? 0x286679 : 0xbb4127,
      x,
      level + 0.1,
      -q,
      s * 1.4,
      0.59,
      s * 3.55,
      0,
      0,
      0,
      ball,
    );
    a(0xe9c883, x, level + 0.31, -q, s * 1.27, 0.17, s * 3.1, 0, 0, 0, ball);
    a(0x474432, x, level + 0.38, -q, s * 0.98, 0.09, s * 2.31, 0, 0, 0, ball);
  }
  b.finish();
}
