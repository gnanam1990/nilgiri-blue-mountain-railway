import * as T from "three";
import { point, trailing, smooth } from "./route";
import { cars } from "./train";
import { stops } from "./world";
import { sight, cutaway } from "./model";
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// All exterior camera positions are tied to a carriage, a specific piece of track
// or a station. Targets can slide independently from the camera during a shot.
export function composeShot(t: number, s: number, cam: T.PerspectiveCamera) {
  const frame = (p: T.Vector3, target: T.Vector3, fov: number) => {
    cam.position.copy(p);
    cam.lookAt(target);
    cam.fov = fov;
    sight.value.copy(target);
    cutaway.value = 1;
  };
  const follow = (
    car: T.Group,
    pos: T.Vector3,
    target: T.Vector3,
    fov: number,
  ) => {
    // Dolly positions use the track frame even when a model faces +Z.
    if (car === cars[4]) {
      pos.x *= -1;
      pos.z *= -1;
      target.x *= -1;
      target.z *= -1;
    }
    frame(car.localToWorld(pos), car.localToWorld(target), fov);
  };
  if (t >= 8 && t < 15) {
    const a = smooth((t - 8) / 7);
    follow(
      cars[4],
      V(12 + 5 * a, 4.9 + 1.5 * a, 12 - 6 * a),
      V(0, 1.89, -3.9),
      43,
    );
  } else if (t >= 15 && t < 24) {
    const a = smooth((t - 15) / 9);
    follow(
      cars[2],
      V(7.41 - 0.5 * a, 2.44 + 0.08 * a, 1.88 - 2.61 * a),
      V(0, 2.24, 0.59 - 0.2 * a),
      23.5,
    );
  } else if (t >= 30 && t < 39) {
    const a = smooth((t - 30) / 9);
    follow(
      cars[4],
      V(13 + 1.8 * a, 0.76 + 0.54 * a, 5.2 - 9 * a),
      V(0, 2.64, -1.36),
      42,
    );
  } else if (t >= 70 && t < 76) {
    const a = smooth((t - 70) / 6);
    follow(
      stops[3],
      V(2.38 + a * 0.35, 2.15 + a * 0.04, 0.42 + a * 0.85),
      V(5.78, 2.087, 1.03),
      26.5 - a,
    );
  } else if (t >= 97 && t < 107) {
    const a = smooth((t - 97) / 10);
    const p = point(2297);
    frame(
      p.clone().add(V(16.1 - a * 0.46, 3.67 - a * 0.21, -1.28 + a * 2.8)),
      p.clone().add(V(8.6, 1.54, 0.29 - 0.56 * a)),
      30,
    );
  } else if (t >= 107 && t < 116) {
    const a = smooth((t - 107) / 9);
    const p = point(trailing(s, 18));
    frame(
      p.clone().add(V(32, 16 + a * 6, 32 - a * 17)),
      p.add(V(-1, 1.4, 0)),
      43,
    );
  } else if (t >= 116 && t < 128) {
    const target = point(trailing(s, 22));
    frame(point(trailing(s, 50)).add(V(-11, 13.4, 7)), target, 56);
  } else if (t >= 128 && t < 138) {
    const a = smooth((t - 128) / 10);
    follow(
      cars[4],
      V(-25 + 1 * a, 8.7 + a * 5, 15 - a * 9),
      V(0, 1.85, -6),
      41,
    );
  } else if (t >= 138 && t < 148) {
    const a = smooth((t - 138) / 10);
    follow(
      cars[0],
      V(13 - 5 * a, 6.75 + a * 3, -14 - 5 * a),
      V(0, 2.08, 5),
      41,
    );
  } else if (t >= 148) {
    const a = smooth((t - 148) / 18),
      p = point(s - 14);
    const target = p.clone().add(V(2 + a * 19, 1.5 - 10 * a, 0));
    frame(
      p
        .clone()
        .add(
          V(-7 - 28 * a, 13 + 44 * a + 7 * Math.sin(Math.PI * a), 46 + 26 * a),
        ),
      target,
      44 + 2 * a,
    );
  }
}
