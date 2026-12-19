import * as T from "three";
import { Batch, mesh, plane, pole, ball, sign, material } from "./model";
import { paint, textures } from "./art";
import { PI, sin, cos } from "./route";
const needles: T.Mesh[] = [];
const ember = new T.PointLight(0xff660e, 1.4, 1.6);
const ring = new T.TorusGeometry(0.48, 0.027, 8, 48);
export function instruments(o: T.Group, b: Batch) {
  const a = b.add.bind(b),
    bronze = "brass",
    iron = "metal";
  let steel = new T.MeshStandardMaterial({
    color: 0x48403a,
    metalness: 0.54,
    roughness: 0.55,
    roughnessMap: textures.railarm,
    normalMap: textures.railnor_gl,
    normalScale: new T.Vector2(0.27, 0.27),
  });
  a(steel, 0, 1.365, -3.88, 2.31, 0.95, 0.29);
  a(steel, 0, 1.845, -3.88, 2.38, 0.041, 0.31);
  a(bronze, 0, 1.852, -3.728, 0.024, 2.36, 0.024, 0, 0, PI / 2, pole);
  for (let j = -12; j <= 12; j++)
    a(iron, j * 0.075, 1.868, -3.92, 0.023, 0.008, 0.023, 0, 0, 0, pole);
  for (let side of [-1, 1]) {
    a(iron, side * 0.837, 1.895, -3.9, 0.063, 0.09, 0.13);
    a(bronze, side * 0.85, 1.928, -3.862, 0.038, 0.18, 0.038, 0, 0, 0.45, pole);
    for (let z of [-3.74, -3.9]) a(iron, 0, 1.87, z, 0.51, 0.011, 0.013);
  }
  for (let k = 0; k < 31; k++)
    a(
      iron,
      -1.07 + k * 0.071,
      1.795,
      -3.733,
      0.023,
      0.023,
      0.02,
      0,
      0,
      0,
      ball,
    );
  for (let j of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      a(steel, j * (0.955 + k * 0.046), 2.41, -3.845, 0.046, 1.16, 0.1);
      for (let l = 0; l < 7; l++)
        a(
          k === 0 ? bronze : iron,
          j * (0.955 + k * 0.046),
          1.92 + l * 0.155,
          -3.787,
          0.021,
          0.021,
          0.018,
          0,
          0,
          0,
          ball,
        );
    }
    a(bronze, j * 0.903, 2.37, -3.89, 0.019, 1.2, 0.019, 0, 0, 0, pole);
    a(
      steel,
      j * 0.6,
      1.825,
      -3.75,
      0.39,
      0.119,
      0.39,
      0,
      PI / 2,
      0,
      new T.CylinderGeometry(0.5, 0.5, 1, 56),
    );
    a(bronze, j * 0.6, 1.825, -3.685, 0.342, 0.342, 0.48, 0, 0, 0, ring);
    const map = paint(512, 512, (c) => {
      const g = c.createRadialGradient(256, 235, 35, 256, 256, 255);
      g.addColorStop(0, "#fff7d8");
      g.addColorStop(0.8, "#e2d3a8");
      g.addColorStop(1, "#806343");
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
      c.textAlign = "center";
      c.fillStyle = "#27211d";
      c.strokeStyle = "#36221a";
      for (let k = 0; k <= 50; k++) {
        let az = (k / 50 - 0.5) * 4.7,
          l = k % 5 ? 212 : 194;
        c.lineWidth = k % 5 ? 2 : 5;
        c.beginPath();
        c.moveTo(256 + sin(az) * l, 256 - cos(az) * l);
        c.lineTo(256 + sin(az) * 232, 256 - cos(az) * 232);
        c.stroke();
        if (k % 5 === 0) {
          c.font = "bold 33px Georgia";
          c.fillText(
            String(k * (j === 1 ? 1 : 4)),
            256 + sin(az) * 159,
            267 - cos(az) * 159,
          );
        }
      }
      c.font = "bold 20px Georgia";
      c.fillText("N. M. R.", 256, 187);
      c.font = "bold 24px Georgia";
      c.fillText(j === 1 ? "KM/H" : "LB / IN²", 256, 348);
      c.fillStyle = "#a4311c";
      c.fillRect(402, 140, 34, 9);
    });
    let dial = mesh(
      o,
      new T.CircleGeometry(0.162, 56),
      new T.MeshBasicMaterial({ map, color: 0xe9dbbe }),
      j * 0.6,
      1.825,
      -3.678,
    );
    dial.castShadow = false;
    const hand = mesh(
      o,
      new T.BoxGeometry(0.006, 0.17, 0.007).translate(0, 0.049, 0),
      0x1b0e07,
      j * 0.6,
      1.825,
      -3.67,
    );
    needles.push(hand);
    a(bronze, j * 0.6, 1.825, -3.661, 0.036, 0.036, 0.026, 0, 0, 0, ball);
    for (let i of [0, 1]) {
      a(
        bronze,
        j * (0.294 + i * 0.06),
        1.625,
        -3.676,
        0.041,
        0.59,
        0.041,
        0,
        0,
        0,
        pole,
      );
      for (let y of [1.57, 1.76, 1.9])
        a(
          steel,
          j * (0.294 + i * 0.06),
          y,
          -3.676,
          0.063,
          0.036,
          0.063,
          0,
          0,
          0,
          pole,
        );
    }
    a(iron, j * 0.895, 1.71, -3.64, 0.032, 0.47, 0.032, 0, 0, -j * 0.39, pole);
    a(
      j > 0 ? 0x712419 : 0x2d1611,
      j * 0.984,
      1.94,
      -3.64,
      0.071,
      0.143,
      0.071,
      0,
      0,
      -j * 0.39,
      ball,
    );
    for (let i = 0; i < 2; i++)
      a(
        bronze,
        j * (0.24 + i * 0.3),
        1.49,
        -3.67,
        0.07,
        0.13,
        0.07,
        0,
        PI / 2,
        0,
        pole,
      );
  }
  sign(
    o,
    ["N M R   •   1899"],
    0,
    1.73,
    -3.721,
    0.31,
    0.077,
    0,
    "#956d35",
    "#150b04",
  );
  let h = mesh(
    o,
    plane,
    new T.MeshBasicMaterial({ color: 0xff6312 }),
    0,
    1.415,
    -3.72,
  );
  h.scale.set(0.32, 0.16, 1);
  for (let i = -4; i <= 4; i++)
    a(iron, i * 0.04, 1.415, -3.71, 0.014, 0.17, 0.03);
  ember.position.set(0, 1.52, -3.53);
  o.add(ember);
}
export function gauges(v: number, t: number, active: boolean) {
  needles.forEach(
    (h, i) =>
      (h.rotation.z =
        i === 0
          ? -0.93 + sin(t * 0.84) * 0.07
          : 2.35 - v * 0.146 + sin(t * 18) * 0.01),
  );
  ember.intensity = active ? 0.31 + sin(t * 9) * 0.044 : 0;
}
export function engine(o: T.Group, b: Batch) {
  const a = b.add.bind(b);
  for (let side of [-1, 1]) {
    for (let i = 0; i <= 20; i++)
      for (let y of [1.09, 1.94])
        a(
          "steel",
          side * 1.206,
          y,
          -1.38 + i * 0.18,
          0.035,
          0.035,
          0.035,
          0,
          0,
          0,
          ball,
        );
    for (let k = 0; k < 3; k++) {
      a(
        k === 1 ? "brass" : "metal",
        side * (0.66 + k * 0.073),
        2.29,
        1.17,
        0.037,
        4.32,
        0.037,
        0,
        PI / 2,
        0,
        pole,
      );
      a("metal", side * 1.245, 0.44 + k * 0.184, -3.12, 0.24, 0.055, 0.68);
      a("metal", side * 0.69, 0.38, 1.67, 0.13, 3.91, 0.13, 0, PI / 2, 0, pole);
    }
    a(0x8e3421, side * 0.84, 2.22, 3.05, 0.092, 0.87, 0.092, 0, 0, 0, pole);
    a("brass", side * 1.29, 1.65, -3.65, 0.05, 1.35, 0.05, 0, 0, 0, pole);
    a("metal", side * 0.54, 0.96, 3.91, 0.24, 0.37, 0.24, 0, PI / 2, 0, pole);
    a("steel", side * 0.54, 0.96, 4.11, 0.32, 0.057, 0.32, 0, PI / 2, 0, pole);
    a(0x133965, side * 1.1, 2.27, -3.32, 0.18, 0.58, 1.03);
  }
  a(0x10253b, 0, 2.14, -3.78, 2.28, 0.6, 0.19);
  const lump = new T.DodecahedronGeometry(0.13);
  for (let i = 0; i < 68; i++)
    a(
      i % 2 ? "metal" : 0x141414,
      Math.sin(i * 72) * 0.95,
      2.43 + sin(i * 32) * 0.1,
      -3.31 + cos(i * 87) * 0.31,
      1,
      1,
      1,
      i,
      i,
      0,
      lump,
    );
  a("metal", 0, 2.89, -0.67, 0.54, 0.72, 0.54, 0, 0, 0, ball);
  for (let z of [-0.98, 0.03, 1.7, 2.21]) {
    a(
      "metal",
      0,
      2,
      z,
      1.645,
      0.063,
      1.645,
      0,
      PI / 2,
      0,
      new T.CylinderGeometry(0.5, 0.5, 1, 40),
    );
  }
  for (let k of [-0.29, 0.29])
    a("steel", 0.34, 2 + k, 3.875, 0.57, 0.034, 0.05);
  a("metal", 0, 1.96, 3.888, 1.09, 1.09, 1, 0, 0, 0, ring);
  a("steel", 0, 1.75, 3.912, 0.29, 0.29, 0.5, 0, 0, 0, ring);
  for (let k = 0; k < 5; k++)
    a("steel", 0, 1.75, 3.91, 0.017, 0.27, 0.02, 0, 0, (k * PI) / 5);
  for (let x = -1; x <= 1; x += 0.15)
    a(0x962b18, x, 0.42, 4.04, 0.054, 0.49, 0.057, -0.1, -0.52, 0);
}
