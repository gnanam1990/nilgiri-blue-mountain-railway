import * as T from "three";
import {
  Batch,
  ball,
  pole,
  group,
  mesh,
  plane,
  sign,
  person,
  lamps,
  scene,
} from "./model";
import {
  trailing,
  pose,
  PI,
  rand as r,
  sin,
  cos,
  noise,
  point,
  railDistance,
} from "./route";
import { engine, instruments } from "./cockpit";
import { paint, textures } from "./art";
const blue = new T.MeshStandardMaterial({
    color: 0x074583,
    roughness: 0.38,
    metalness: 0.27,
  }),
  cream = new T.MeshStandardMaterial({
    color: 0xf5d8a1,
    roughness: 0.42,
    metalness: 0.16,
  }),
  red = 0xad2418,
  dark = "metal",
  gold = "brass";
export const cars: T.Group[] = [],
  wheels: T.Object3D[] = [],
  rod: T.Object3D[] = [],
  engineLamp = new T.SpotLight(0xffe3b0, 0, 8, 0.62, 0.7, 1.6),
  lamp = new T.SpotLight(0xffdd9a, 0, 85, 0.42, 0.6, 1.35);
export function train() {
  for (let m of [blue, cream]) {
    m.roughnessMap = textures.railarm;
    m.normalMap = textures.railnor_gl;
    m.normalScale.setScalar(0.14);
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec2 uv=vNormalMapUv;
    float wash=texture2D(roughnessMap,uv*vec2(7.,.31)).g;
    float soot=texture2D(roughnessMap,uv*vec2(2.,1.2)).r;
    float grime=(1.-smoothstep(.0,.38,uv.y))*(.36+.35*wash)+.08*(1.-soot);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.035-.12*wash),vec3(.053,.032,.019),grime);`,
      );
    };
  }

  for (let i = 0; i < 5; i++) {
    let o = group(),
      b = new Batch(o, false),
      a = b.add.bind(b);
    cars.push(o);
    a(dark, 0, 0.76, 0, 2.23, 0.15, 8.18);
    for (let j of [-1, 1]) {
      a(0x26272a, j * 1.076, 0.678, 0, 0.095, 0.16, 8.14);
      // Pivot beams, equaliser frames, axle boxes and nested suspension springs
      for (let z of [-2.325, 2.325]) {
        a(dark, j * 0.759, 0.51, z, 0.155, 0.17, 1.64);
        a(0x393737, j * 0.79, 0.32, z, 0.09, 0.063, 1.24);
        a(dark, 0, 0.62, z, 1.59, 0.15, 0.3);
        for (let k of [-1, 1]) {
          a(0x332f29, j * 0.79, 0.396, z + 0.575 * k, 0.19, 0.238, 0.24);
          a(
            "steel",
            j * 0.89,
            0.388,
            z + 0.575 * k,
            0.124,
            0.028,
            0.124,
            0,
            0,
            PI / 2,
            pole,
          );
          for (let n = 0; n < 5; n++)
            a(
              0x686356,
              j * 0.837,
              0.35 + n * 0.036,
              z + k * 0.105,
              0.144,
              0.017,
              0.144,
              0,
              0,
              0,
              pole,
            );
        }
      }
      a(dark, 0, 0.682, j * 4.147, 0.15, 0.14, 0.34);
      a(0x59483a, 0, 0.64, j * 4.244, 0.277, 0.163, 0.162);
      for (let k of [-1, 1]) {
        a(
          dark,
          k * 0.31,
          0.514,
          j * 4.15,
          0.05,
          0.33,
          0.05,
          0,
          j * 0.4,
          0,
          pole,
        );
        a(
          "brass",
          k * 0.31,
          0.42,
          j * 4.2,
          0.076,
          0.05,
          0.076,
          0,
          j * 0.4,
          0,
          pole,
        );
      }
    }
    for (let j of [-1, 1]) {
      a(red, 0, 0.74, j * 4.06, 2.35, 0.26, 0.16);
      for (let k of [-1, 1])
        a(dark, k * 0.72, 0.74, j * 4.2, 0.25, 0.27, 0.25, 0, PI / 2, 0, pole);
      for (let z of [-2.9, -1.75, 1.75, 2.9]) {
        a(dark, j * 0.54, 0.37, z, 0.74, 0.18, 0.74, 0, 0, PI / 2, pole);
        a(0x68645b, j * 0.64, 0.37, z, 0.6, 0.04, 0.6, 0, 0, PI / 2, pole);
        let w = group(o);
        w.position.set(j * 0.675, 0.37, z);
        wheels.push(w);
        let spokes = new Batch(w, false);
        for (let k = 0; k < 5; k++)
          spokes.add(
            i === 4 ? red : 0x242426,
            0,
            0,
            0,
            0.045,
            0.05,
            0.56,
            0,
            (k * PI) / 5,
          );
        if (i === 4) {
          // Fixed on the wheel. The crankpin and the coupling rod share a throw.
          spokes.add(
            "brass",
            j * 0.067,
            0,
            0.18,
            0.093,
            0.14,
            0.093,
            0,
            0,
            PI / 2,
            pole,
          );
          spokes.add(
            "steel",
            j * 0.128,
            0,
            0.18,
            0.071,
            0.04,
            0.071,
            0,
            0,
            PI / 2,
            pole,
          );
        }
        spokes.finish();
      }
    }
    if (i !== 4) {
      a("wood", 0, 0.88, 0, 2.38, 0.13, 8);
      const profile = new T.Shape();
      profile.moveTo(-1.31, 3.22);
      profile.quadraticCurveTo(0, 3.975, 1.31, 3.22);
      profile.lineTo(1.31, 3.15);
      profile.quadraticCurveTo(0, 3.84, -1.31, 3.15);
      profile.closePath();
      const roof = new T.ExtrudeGeometry(profile, {
        depth: 8.26,
        bevelEnabled: false,
        curveSegments: 24,
      });
      const canopy = new T.MeshStandardMaterial({
        color: 0x4d4a44,
        metalness: 0.38,
        roughness: 0.73,
        normalMap: textures.railnor_gl,
        roughnessMap: textures.railarm,
      });
      canopy.normalScale.setScalar(0.12);
      a(canopy, 0, 0, -4.13, 1, 1, 1, 0, 0, 0, roof);
      for (let z = -3.59; z <= 3.66; z += 0.9)
        a(dark, 0, 0.012, z, 1, 1, 0.003, 0, 0, 0, roof);
      for (let z of [-3, -1, 1, 3]) {
        a(dark, 0, 3.62, z, 0.46, 0.115, 0.46);
        for (let h of [0.03, 0.085, 0.14])
          a("metal", 0, 3.62 + h, z, 0.54, 0.02, 0.54);
      }
      for (let j of [-1, 1]) {
        for (let z of [-3.51, 3.51]) {
          a(0x063773, j * 1.224, 1.39, z, 0.021, 0.86, 0.86);
          a(gold, j * 1.25, 1.61, z + 0.24, 0.036, 0.19, 0.038);
          a(dark, j * 1.18, 0.54, z, 0.42, 0.067, 0.88);
        }
        a(blue, j * 1.16, 1.35, 0, 0.11, 0.93, 8);
        a(cream, j * 1.16, 1.81, 0, 0.13, 0.19, 8);
        a(cream, j * 1.16, 3, 0, 0.14, 0.47, 8);
        a(blue, j * 1.17, 3.18, 0, 0.16, 0.08, 8);
        a(gold, j * 1.22, 1.06, 0, 0.025, 0.035, 8);
        if (i || j !== -1) a(blue, 0, 1.37, j * 3.96, 2.35, 0.94, 0.08);
        a(cream, 0, 3, j * 3.96, 2.35, 0.51, 0.08);
        for (let k of [-1, 1])
          a("metal", k * 0.99, 2.28, j * 3.96, 0.16, 1, 0.09);
        for (let k = -4; k <= 4; k++)
          a(
            i === 1 ? "wood" : cream,
            j * 1.16,
            2.35,
            k * 0.975,
            0.12,
            1,
            0.099,
          );
        a("wood", j * 1.095, 1.91, 0, 0.22, 0.064, 8);
        a("brass", j * 1.097, 2.754, 0, 0.14, 0.028, 8);
        for (let k = -3; k <= 3; k++)
          a("brass", j * 1.108, 2.03, k * 0.975, 0.064, 0.123, 0.032);
        for (let k = 0; k < 27; k++)
          a(
            "steel",
            j * 1.218,
            1.123,
            k * 0.285 - 3.71,
            0.018,
            0.018,
            0.018,
            0,
            0,
            0,
            ball,
          );
        for (let k = 0; k < 2; k++)
          a(dark, j * 1.215, 1.98 + 0.084 * k, 0, 0.012, 0.012, 8);
        for (let k = -3; k <= 3; k += 2) {
          a("wood", j * 0.69, 1.18, k, 1, 0.13, 0.65);
          a("wood", j * 0.69, 1.47, k + 0.28, 1, 0.64, 0.09);
          if (i !== 0 && !(i === 1 && j === 1 && k === 1)) {
            const normal = r() > 0.48 ? "woman" : "man";
            const key =
              i === 2 && j === 1 && k === -1
                ? "wave"
                : i === 2 && j === 1 && k === 1
                  ? "hello"
                  : normal;
            if (!(i === 2 && j === -1 && Math.abs(k) === 1))
              person(
                b,
                j * (i === 2 ? 1.018 : 0.934),
                1.927,
                k + 0.475,
                key,
                j,
              );
          }
        }
        sign(
          o,
          ["N M R   •   " + (101 + i)],
          j * 1.22,
          1.45,
          0,
          1.34,
          0.36,
          (j * PI) / 2,
          "#104791",
          "#ffdf92",
        );
      }
      if (!i) {
        a(lamps, 0, 3, -4.1, 0.32, 0.14, 0.32, 0, PI / 2, 0, pole);
        instruments(o, b);
      }
    } else {
      engine(o, b);
      // The engine leads the train, so the tunnel headlamp rides on its smokebox.
      o.add(lamp, lamp.target);
      lamp.position.set(0, 2.6, 4.25);
      lamp.target.position.set(0, 0.6, 16);
      o.add(engineLamp, engineLamp.target);
      engineLamp.position.set(0, 2.91, 3.92);
      engineLamp.target.position.set(0, 2.48, 8.2);
      // Rear cab window, rain hood and bunker strapping, visible downhill.
      a(blue, 0, 2.82, -3.8, 2.34, 0.99, 0.08);
      for (const side of [-1, 1]) {
        a(gold, 0.59 * side, 2.89, -3.86, 0.72, 0.09, 0.72, 0, PI / 2, 0, pole);
        a(
          0x142629,
          0.59 * side,
          2.89,
          -3.924,
          0.615,
          0.046,
          0.615,
          0,
          PI / 2,
          0,
          pole,
        );
        a("steel", 0.98 * side, 1.49, -3.91, 0.065, 1.03, 0.045);
        for (let k = 0; k < 5; k++)
          a(
            "brass",
            0.98 * side,
            1.07 + k * 0.211,
            -3.95,
            0.041,
            0.041,
            0.041,
            0,
            0,
            0,
            ball,
          );
        a(
          0xb51e13,
          0.95 * side,
          2.04,
          -3.99,
          0.135,
          0.13,
          0.135,
          0,
          PI / 2,
          0,
          pole,
        );
      }
      a(gold, 0, 1.995, -3.898, 2.32, 0.04, 0.04);
      sign(
        o,
        ["X 37384"],
        0,
        1.55,
        -3.93,
        1.13,
        0.376,
        PI,
        "#872315",
        "#ffe6aa",
      );
      a(blue, 0, 2.65, -1.51, 2.27, 1.37, 0.1);
      for (let side of [-1, 1]) {
        a(gold, side * 0.63, 2.85, -1.44, 0.72, 0.09, 0.72, 0, PI / 2, 0, pole);
        a(
          0x1b2022,
          side * 0.63,
          2.85,
          -1.38,
          0.62,
          0.07,
          0.62,
          0,
          PI / 2,
          0,
          pole,
        );
      }
      a(blue, 0, 1.46, -2.64, 2.46, 1.2, 2.46);
      a(dark, 0, 3.42, -2.64, 2.71, 0.16, 2.82);
      a(
        dark,
        0,
        1.99,
        0.88,
        1.59,
        5.73,
        1.59,
        0,
        PI / 2,
        0,
        new T.CylinderGeometry(0.5, 0.5, 1, 48),
      );
      for (let z of [-1, 0, 1, 2, 3, 3.65])
        a(
          gold,
          0,
          1.99,
          z,
          1.61,
          0.054,
          1.61,
          0,
          PI / 2,
          0,
          new T.CylinderGeometry(0.5, 0.5, 1, 40),
        );
      for (let j of [-1, 1]) {
        a(blue, j * 0.89, 1.55, 0.42, 0.61, 1.22, 3.9);
        for (let y of [1, 2.09]) a(gold, j * 1.21, y, 0.42, 0.024, 0.04, 3.88);
        for (let z of [-3.75, -1.55])
          a(blue, j * 1.12, 2.62, z, 0.17, 1.56, 0.18);
        for (let z of [-3.66, -1.63])
          a(gold, j * 1.25, 1.81, z, 0.045, 1.49, 0.045);
        for (let z of [2.5, 2.77, 3.04])
          a(gold, j * 0.84, 1.96, z, 0.042, 1.23, 0.042, 0, 0, 0, pole);
        a(dark, j * 1, 1.18, 3, 0.42, 0.92, 0.42, 0, PI / 2, 0, pole);
        let bar = mesh(
          o,
          new T.BoxGeometry(0.09, 0.115, 5.84),
          0x969692,
          j * 0.74,
          0.36,
          0,
        );
        rod.push(bar);
        sign(
          o,
          ["X 37384"],
          j * 1.21,
          1.62,
          0.37,
          1.35,
          0.45,
          (j * PI) / 2,
          "#9b2717",
          "#ffdf92",
        );
      }
      a(dark, 0, 3.12, 2.87, 0.46, 1.16, 0.46, 0, 0, 0, pole);
      a(dark, 0, 3.69, 2.87, 0.68, 0.2, 0.68, 0, 0, 0, pole);
      a(gold, 0, 2.77, 0.52, 0.65, 0.78, 0.65, 0, 0, 0, ball);
      a(dark, 0, 1.98, 3.76, 1.36, 0.18, 1.36, 0, PI / 2, 0, ball);
      a(gold, 0, 2.91, 3.65, 0.45, 0.4, 0.45, 0, PI / 2, 0, pole);
      a(lamps, 0, 2.91, 3.87, 0.36, 0.065, 0.36, 0, PI / 2, 0, pole);
      for (let k = 0; k < 14; k++)
        a(
          gold,
          0.55 * sin(k * 0.449),
          1.98 + 0.55 * cos(k * 0.449),
          3.86,
          0.056,
          0.056,
          0.056,
          0,
          0,
          0,
          ball,
        );
      sign(o, ["N M R"], 0, 1.99, 3.89, 0.6, 0.24, 0, "#9b2717", "#ffdf92");
    }
    if (i !== 4) {
      for (let side of [-1, 1]) {
        for (let k = -3; k <= 3; k++) {
          a(0x163d60, side * 1.219, 1.424, k * 0.975, 0.014, 0.53, 0.021);
          for (let y of [1.22, 1.43, 1.64])
            a(
              "steel",
              side * 1.227,
              y,
              k * 0.975,
              0.023,
              0.025,
              0.025,
              0,
              0,
              PI / 2,
              pole,
            );
        }
      }
      for (let side of [-1, 1]) {
        a("metal", 1.246 * side, 3.206, 0, 0.083, 0.07, 8.14);
        for (let z of [-3.82, 3.82]) {
          a("steel", side * 1.29, 1.55, z, 0.025, 1.31, 0.025, 0, 0, 0, pole);
          a("metal", side * 1.299, 0.415, z, 0.33, 0.041, 0.55);
        }
      }
    }
    b.finish();
  }
}
// A soft optical-depth profile from several octaves of density. Each puff
// carries the position where it was released instead of following the chimney.
function plume(seed: number) {
  return paint(192, 192, (c) => {
    const a = c.createImageData(192, 192);
    for (let j = 0; j < 192; j++)
      for (let i = 0; i < 192; i++) {
        const x = i / 96 - 1,
          y = j / 96 - 1;
        let cloud = 0;
        for (let k = 1; k <= 16; k *= 2)
          cloud += noise(seed + x * k * 2.85, y * k * 2.85) / k;
        const d = Math.min(
          1,
          Math.max(0, 1 - Math.hypot(x, y) + cloud * 0.135),
        );
        const alpha =
          Math.sin(d * 1.57) ** 2 * Math.max(0.0, 1 - x * x - y * y);
        const l = Math.min(255, 220 - 32 * y + 22 * cloud);
        a.data.set([l, l * 0.987, l * 0.955, alpha * 253], (i + j * 192) * 4);
      }
    c.putImageData(a, 0, 0);
  });
}
const vapour = [plume(0), plume(82), plume(31)];
export const smoke = Array.from({ length: 32 }, (_, i) => {
  let o = new T.Sprite(
    new T.SpriteMaterial({
      map: vapour[i % 3],
      transparent: true,
      depthWrite: false,
      color: i % 5 === 0 ? 0xced0ce : 0xfff8eb,
      rotation: i < 21 ? r() * 2.05 - 0.86 : i * 0.94,
    }),
  );
  scene.add(o);
  return o;
});
// The engine is the rear car. Its authored front is +Z, whereas each
// coach uses -Z. A single turn of the complete assembly carries its lights,
// buffers, wheels and gear onto the uphill heading, including on a gradient.
export const chimney = new T.Vector3(0, 3.8, 2.87);
const up = new T.Vector3(0, 1, 0);
export const carOffset = (i: number) => (i === 4 ? 0 : 8.45 * (i + 1));
export function roll(s: number, t: number, v: number) {
  // The X-class leads and pulls; the four coaches follow behind it.
  cars.forEach((o, i) => pose(o, trailing(s, carOffset(i)), i === 4));
  const angle = (railDistance(s) - railDistance(0)) / 0.37;
  for (const w of wheels) {
    const driver = w.parent === cars[4];
    w.rotation.x = driver ? angle + (w.position.x > 0 ? PI / 2 : 0) : -angle;
  }
  for (const bar of rod) {
    const theta = angle + (bar.position.x > 0 ? PI / 2 : 0);
    bar.position.y = 0.37 - 0.18 * sin(theta);
    bar.position.z = 0.18 * cos(theta);
  }
  const engine = cars[4];
  const p = engine.localToWorld(chimney.clone());
  const forward = engine.getWorldDirection(new T.Vector3());
  const across = new T.Vector3().crossVectors(up, forward).normalize();
  const horizontal = new T.Vector3().crossVectors(across, up);
  const speed = Math.max(0, v);
  // Integrate the curved wake in rail metres. The travel tangent at emission
  // supplies the lateral offset around bends, and buoyancy is vertical.
  const wakeLength = 3.7 + Math.min(18, speed * 1.82);
  smoke.forEach((o, i) => {
    const age = (t * 0.347 + i / smoke.length) % 1,
      q = age * age;
    const rise =
      (1 - Math.exp(-age * 5.3)) * 3.36 +
      age * (3.28 + sin(i * 4.3 + age * 5) * 0.66);
    const metres = age * wakeLength;
    const past = point(trailing(s, carOffset(4) + metres)).sub(engine.position);
    const wind =
      age * (1.28 + 0.66 * sin(t * 0.71) + 0.54 * sin(i * 7.96 + age * 4.2));
    const side = wind + past.dot(across) * 0.64;
    const behind = Math.max(
      metres * 0.76,
      -past.dot(horizontal),
      (rise * Math.max(0, forward.y)) / forward.dot(horizontal) + age * 1.75,
    );
    o.position
      .copy(p)
      .addScaledVector(horizontal, -behind)
      .addScaledVector(across, side)
      .addScaledVector(up, rise);
    const size = 0.73 + Math.pow(age, 0.84) * (8.25 + 1.13 * sin(i * 4.71));
    o.scale.set(size * 1.18, size, 1);
    o.material.opacity = 0.71 * (1 - age) ** 1.64;
    o.material.rotation = sin(i * 6.51) * 0.6 + t * 0.089;
  });
}
