// The ride's drone camera. It films the part of the train that is out in the
// open, stays on the valley side of the line and rises until no hill stands
// between it and the train, so the view never ends up inside a slope.
import { land, near, point, trailing, tunnels } from "./route.ts";

const { abs, sin, cos, max, min } = Math;
const sat = (x: number) => max(0, min(1, x));
const smooth = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x));

/** Within this distance of a tunnel's centre the rail is under the hill. */
export const BORE = 30;
/** Places along the train to film, middle first; 0 is the engine. */
const AIMS = [20, 12, 28, 4, 34];
const DIST = 43;
const LIFT_CAP = 70;

export type DroneState = {
  aim: number;
  side: number;
  lift: number;
  ready: boolean;
};

export const droneState = (): DroneState => ({
  aim: 0,
  side: 1,
  lift: 0,
  ready: false,
});

/** The route position the drone should film: a part of the train in the open. */
export function droneAim(s: number) {
  for (const m of AIMS) {
    const q = trailing(s, m);
    if (near(q, tunnels) >= BORE) return q;
  }
  // The whole train is under the hill: watch the portal it will come out of.
  const n = tunnels.reduce((b, x) => (abs(s - x) < abs(s - b) ? x : b));
  return n + BORE + 4;
}

/** Height of the ground the segment from a to b passes over, as clearance. */
export function sightClearance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  steps = 32,
  skip = 2,
) {
  let worst = Infinity;
  const length = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  for (let k = 1; k < steps; k++) {
    const f = k / steps;
    // Ignore the last metres beside the train itself.
    if ((1 - f) * length < skip) continue;
    const x = b.x + (a.x - b.x) * f,
      y = b.y + (a.y - b.y) * f,
      z = b.z + (a.z - b.z) * f;
    worst = min(worst, y - land(-z, x));
  }
  return worst;
}

const sideGround = (s: number, side: number) => {
  const p = point(s);
  let h = 0;
  for (const d of [15, 28, 40]) h = max(h, land(s, p.x + side * d) - p.y);
  return h;
};

/**
 * Place the ride drone for route position s. Returns the camera position and
 * the point it looks at. dt is the frame time in seconds; look and pitch are
 * the rider's drag offsets.
 */
export function droneShot(
  state: DroneState,
  s: number,
  t: number,
  dt: number,
  look = 0,
  pitch = 0,
  bridges: number[] = [],
) {
  const step = min(0.25, max(0, dt));
  const target = droneAim(s);
  // Glide between nearby subjects; cut when the subject moves to the far
  // portal, so the drone never films the hill the train is inside.
  if (!state.ready || abs(target - state.aim) > 30) {
    state.aim = target;
    state.side = sideGround(target, 1) <= sideGround(target, -1) + 6 ? 1 : -1;
    state.lift = 0;
    state.ready = true;
  } else state.aim += (target - state.aim) * min(1, step * 1.6);
  const seek = point(state.aim);
  seek.y += 1.5;
  // Keep to the side of the line where the ground falls away, with a margin
  // so the drone does not swing back and forth on gentle slopes.
  const right = sideGround(state.aim, 1),
    left = sideGround(state.aim, -1),
    want = right > left + 6 ? -1 : left > right + 6 ? 1 : state.side > 0 ? 1 : -1;
  state.side += (want - state.side) * min(1, step * 0.6);
  const angle = look + state.side * (0.88 + sin(t * 0.122) * 0.55);
  const rise =
    6 +
    sin(t * 0.31) * 3 +
    8 * smooth((near(state.aim, bridges) - 40) / 38);
  const cam = {
    x: seek.x + sin(angle) * DIST,
    y: seek.y + rise,
    z: seek.z + cos(angle) * DIST,
  };
  cam.y = max(cam.y, land(-cam.z, cam.x) + 3);
  cam.y += pitch * DIST;
  // Rise until the ground between the drone and the train is clear.
  let need = 0;
  for (let k = 1; k < 24; k++) {
    const f = k / 24,
      x = seek.x + (cam.x - seek.x) * f,
      z = seek.z + (cam.z - seek.z) * f,
      over = land(-z, x) + 2.5 - (seek.y + (cam.y - seek.y) * f);
    if (over > 0) need = max(need, over / f);
  }
  const goal = min(need, LIFT_CAP);
  state.lift += (goal - state.lift) * min(1, step * (goal > state.lift ? 6 : 1.2));
  // Never let easing leave the hill in the way.
  state.lift = max(state.lift, goal - 2);
  cam.y += state.lift;
  cam.y = max(cam.y, land(-cam.z, cam.x) + 4);
  return { cam, seek };
}
