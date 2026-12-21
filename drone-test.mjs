// Flies the ride drone along the whole line and checks every frame: the
// camera stays above the ground and no hill hides the train it films.
// Run with Node 22.18+ or 24, which load erasable TypeScript directly.
import assert from "node:assert/strict";
import { bridges, land, near, point, trailing, tunnels } from "./route.ts";
import { droneShot, droneState, groundAround, sightClearance } from "./drone.ts";

// Rays across the frame; a ray that meets the ground well before the train's
// distance means a slope fills that part of the view.
function walled(cam, seek, fov = 43, aspect = 1.8) {
  const fx = seek.x - cam.x, fy = seek.y - cam.y, fz = seek.z - cam.z;
  const D = Math.hypot(fx, fy, fz);
  const f = [fx / D, fy / D, fz / D];
  let r = [f[2], 0, -f[0]]; const rl = Math.hypot(...r); r = r.map(v => v / rl);
  const u = [r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]];
  const ty = Math.tan(fov * Math.PI / 360), tx = ty * aspect;
  let hits = 0, n = 0;
  for (const sx of [-0.8, -0.4, 0, 0.4, 0.8]) for (const sy of [-0.8, -0.4, 0, 0.4, 0.8]) {
    n++;
    const d = [0,1,2].map(i => f[i] + r[i]*sx*tx + u[i]*sy*ty); const dl = Math.hypot(...d);
    for (let k = 1; k <= 20; k++) {
      const dist = (k / 20) * 0.6 * D;
      const x = cam.x + d[0]/dl*dist, y = cam.y + d[1]/dl*dist, z = cam.z + d[2]/dl*dist;
      if (y < land(-z, x)) { hits++; break; }
    }
  }
  return hits / n;
}

const END = 4400;
const report = [];
for (const speed of [4, 17, 70]) {
  const state = droneState(),
    dt = 1 / 30;
  let frames = 0,
    low = 0,
    blocked = 0,
    buried = 0,
    crowded = 0,
    walledIn = 0,
    worstSight = Infinity,
    worstHeight = Infinity,
    worstAt = 0,
    jump = 0,
    last = null;
  for (let s = 0, t = 0; s <= END; s += speed * dt, t += dt) {
    const { cam, seek } = droneShot(state, s, t, dt, 0, 0, bridges);
    frames++;
    const height = cam.y - land(-cam.z, cam.x);
    const sight = sightClearance(cam, seek, 48, 3);
    if (height < 3) low++;
    if (sight < 0) blocked++;
    if (near(state.aim, tunnels) < 26) buried++;
    if (walled(cam, seek) > 0.3) walledIn++;
    // Ground close beside the drone fills the frame like a wall.
    if (groundAround(cam.x, cam.z, 12) > cam.y - 5 || groundAround(cam.x, cam.z, 24) > cam.y - 2) crowded++;
    if (sight < worstSight) (worstSight = sight), (worstAt = s);
    worstHeight = Math.min(worstHeight, height);
    if (last) jump = Math.max(jump, Math.hypot(cam.x - last.x, cam.y - last.y, cam.z - last.z));
    last = cam;
  }
  report.push({ speed, frames, low, blocked, buried, crowded, walledIn, worstSight: +worstSight.toFixed(2), worstAt: Math.round(worstAt), worstHeight: +worstHeight.toFixed(2), biggestStep: +jump.toFixed(2) });
}
console.table(report);
for (const r of report) {
  assert.equal(r.low, 0, `drone dipped near the ground at ${r.speed} m/s`);
  assert.equal(r.blocked, 0, `a hill hid the train at ${r.speed} m/s, worst near s=${r.worstAt}`);
  assert.equal(r.crowded, 0, `a slope crowded the drone at ${r.speed} m/s`);
  assert.equal(r.walledIn, 0, `a near slope filled the frame at ${r.speed} m/s`);
  assert.equal(r.buried, 0, `drone filmed a coach inside a tunnel at ${r.speed} m/s`);
}
console.log("Drone view clear of the hills along the whole line");
