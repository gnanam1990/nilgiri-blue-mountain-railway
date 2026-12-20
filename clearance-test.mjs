// node --test clearance-test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { segmentHitsBox, collectClearable, clearSight, restoreSight } from "./clearance.ts";

const v = (x, y, z) => ({ x, y, z });
const unit = [v(-0.5, 0, -0.5), v(0.5, 2, 0.5)];

test("a wall straight across the line of sight blocks it", () => {
  assert.equal(segmentHitsBox(v(0, 1, 5), v(0, 1, -5), ...unit), true);
});

test("a box beside the line of sight does not", () => {
  assert.equal(segmentHitsBox(v(2, 1, 5), v(2, 1, -5), ...unit), false);
});

test("a box past the subject does not", () => {
  assert.equal(segmentHitsBox(v(0, 1, 10), v(0, 1, 3), ...unit), false);
});

test("a camera inside a box counts as blocked", () => {
  assert.equal(segmentHitsBox(v(0, 1, 0), v(0, 1, -9), ...unit), true);
});

test("an axis-parallel segment outside the slab misses", () => {
  assert.equal(segmentHitsBox(v(0, 3, 5), v(0, 3, -5), ...unit), false);
});

test("the margin widens the box", () => {
  assert.equal(segmentHitsBox(v(0.6, 1, 5), v(0.6, 1, -5), ...unit, 0), false);
  assert.equal(segmentHitsBox(v(0.6, 1, 5), v(0.6, 1, -5), ...unit, 0.15), true);
});

function scene() {
  const root = new T.Scene(),
    wall = new T.Mesh(new T.BoxGeometry(4, 3, 0.3)),
    slab = new T.Mesh(new T.BoxGeometry(8, 0.3, 8)),
    train = new T.Mesh(new T.BoxGeometry(2, 3, 8));
  wall.position.set(0, 1.5, 0);
  slab.position.set(0, 0.15, 0);
  train.position.set(0, 1.5, -8);
  root.add(wall, slab, train);
  root.updateMatrixWorld(true);
  return { root, wall, slab, train };
}
const uniforms = () => ({
  clearFrom: { value: new T.Vector3() },
  clearTo: { value: new T.Vector3() },
  clearOn: { value: 0 },
});

test("clearSight hides blockers for one frame and restores them", () => {
  const { root, wall, slab, train } = scene();
  const u = uniforms();
  collectClearable(root, [train], []);
  clearSight(u, new T.Vector3(0, 1.5, 6), new T.Vector3(0, 1.5, -6));
  assert.equal(wall.visible, false);
  assert.equal(slab.visible, true, "flat pieces stay");
  assert.equal(train.visible, true, "the train is never cleared");
  assert.equal(u.clearOn.value, 1);
  assert.deepEqual(u.clearTo.value.toArray(), [0, 1.5, -6]);
  clearSight(u, new T.Vector3(0, 1.5, 6), null);
  assert.equal(wall.visible, true);
  assert.equal(u.clearOn.value, 0);
});

test("clearSight leaves objects that are off the line of sight", () => {
  const { root, wall, train } = scene();
  collectClearable(root, [train], []);
  clearSight(uniforms(), new T.Vector3(6, 1.5, 6), new T.Vector3(6, 1.5, -6));
  assert.equal(wall.visible, true);
});

test("restoreSight leaves visibility that owners set after the frame", () => {
  const { root, wall, train } = scene();
  collectClearable(root, [train], []);
  clearSight(uniforms(), new T.Vector3(0, 1.5, 6), new T.Vector3(0, 1.5, -6));
  assert.equal(wall.visible, false);
  restoreSight();
  assert.equal(wall.visible, true);
  wall.visible = false; // its owner hides it for the next frame
  clearSight(uniforms(), new T.Vector3(6, 1.5, 6), new T.Vector3(6, 1.5, -6));
  assert.equal(wall.visible, false);
});
