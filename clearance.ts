// Keeps the ride camera's line of sight clear. Merged scenery folds away in
// its vertex shader (see clearing in model.ts); the remaining plain meshes,
// such as station boards and portraits, are hidden here for the frame.
import * as T from "three";

type Vec = { x: number; y: number; z: number };

/** Pieces lower than this lie under the line of sight. */
const FLAT = 0.6;
/** Larger meshes are terrain, water or sky, which must stay. */
const HUGE = 80;
const MARGIN = 0.15;

/** True when the segment from→to passes through the box grown by margin. */
export function segmentHitsBox(from: Vec, to: Vec, min: Vec, max: Vec, margin = MARGIN): boolean {
  let enter = 0,
    leave = 1;
  for (const axis of ["x", "y", "z"] as const) {
    const d = to[axis] - from[axis],
      lo = min[axis] - margin,
      hi = max[axis] + margin;
    if (Math.abs(d) < 1e-9) {
      if (from[axis] < lo || from[axis] > hi) return false;
      continue;
    }
    let a = (lo - from[axis]) / d,
      b = (hi - from[axis]) / d;
    if (a > b) [a, b] = [b, a];
    enter = Math.max(enter, a);
    leave = Math.min(leave, b);
    if (enter > leave) return false;
  }
  return true;
}

const candidates: T.Mesh[] = [];
const hidden: T.Object3D[] = [];
const box = new T.Box3(),
  size = new T.Vector3();

/** Remember the plain scenery meshes that could block a view. */
export function collectClearable(root: T.Object3D, keep: T.Object3D[], skipMaterials: T.Material[]): void {
  const excluded = new Set<T.Object3D>();
  for (const k of keep) k.traverse((o) => excluded.add(o));
  candidates.length = 0;
  root.traverse((o: any) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.merged || excluded.has(o)) return;
    if (skipMaterials.includes(o.material) || o.renderOrder < 0) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    candidates.push(o);
  });
}

/** Show what clearSight hid. Call after rendering the frame, so code that
 * sets visibility for the next frame is not overridden. */
export function restoreSight(): void {
  for (const o of hidden) o.visible = true;
  hidden.length = 0;
}

function shown(o: T.Object3D): boolean {
  for (let p: T.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/**
 * Clear the segment from the camera to its subject for this frame, or turn
 * clearance off (to null). Call before rendering; it restores the last frame.
 */
export function clearSight(
  uniforms: { clearFrom: { value: T.Vector3 }; clearTo: { value: T.Vector3 }; clearOn: { value: number } },
  from: T.Vector3,
  to: T.Vector3 | null,
): void {
  restoreSight();
  uniforms.clearOn.value = to ? 1 : 0;
  if (!to) return;
  uniforms.clearFrom.value.copy(from);
  uniforms.clearTo.value.copy(to);
  for (const o of candidates) {
    if (!shown(o)) continue;
    box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld);
    box.getSize(size);
    if (size.y < FLAT || Math.max(size.x, size.y, size.z) > HUGE) continue;
    if (segmentHitsBox(from, to, box.min, box.max)) {
      o.visible = false;
      hidden.push(o);
    }
  }
}
