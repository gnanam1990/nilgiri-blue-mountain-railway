// Flies the ride drone along the whole line and checks every frame: the
// camera stays above the ground and no hill hides the train it films.
// Run with Node 22.18+ or 24, which load erasable TypeScript directly.
import assert from "node:assert/strict";
import { bridges, land, near, point, trailing, tunnels } from "./route.ts";
import { BORE, droneShot, droneState, sightClearance } from "./drone.ts";

const END = 4400;
const report = [];
for (const speed of [4, 17]) {
  const state = droneState(),
    dt = 1 / 30;
  let frames = 0,
    low = 0,
    blocked = 0,
    buried = 0,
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
    if (sight < worstSight) (worstSight = sight), (worstAt = s);
    worstHeight = Math.min(worstHeight, height);
    if (last) jump = Math.max(jump, Math.hypot(cam.x - last.x, cam.y - last.y, cam.z - last.z));
    last = cam;
  }
  report.push({ speed, frames, low, blocked, buried, worstSight: +worstSight.toFixed(2), worstAt: Math.round(worstAt), worstHeight: +worstHeight.toFixed(2), biggestStep: +jump.toFixed(2) });
}
console.table(report);
for (const r of report) {
  assert.equal(r.low, 0, `drone dipped near the ground at ${r.speed} m/s`);
  assert.equal(r.blocked, 0, `a hill hid the train at ${r.speed} m/s, worst near s=${r.worstAt}`);
  assert.equal(r.buried, 0, `drone filmed a coach inside a tunnel at ${r.speed} m/s`);
}
console.log("Drone view clear of the hills along the whole line");
