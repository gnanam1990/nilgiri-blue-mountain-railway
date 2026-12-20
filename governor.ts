// Frame-time governor: trades render resolution, then quality tier, for a
// steady frame rate. Plain TypeScript so node can run its tests directly.

export type Step = "resize" | "tier" | null;

/** Frames in one measurement window. */
const WINDOW = 40;
/** Median frame time above this is too slow (about 48 fps). */
const SLOW = 1 / 48;
/** Median frame time below this has headroom (about 57 fps). */
const FAST = 1 / 57;
/** Frames longer than this are loading or tab-switch hitches, not load. */
const HITCH = 0.25;
/** Consecutive fast windows before the resolution is raised again. */
const CALM_WINDOWS = 4;
const SHRINK = 0.82;
const GROW = 1.1;

export class Governor {
  scale: number;
  min: number;
  max: number;
  private times: number[] = [];
  private calm = 0;
  private wait = 0;

  constructor(min = 0.6, max = 1) {
    this.min = min;
    this.max = max;
    this.scale = max;
  }

  /** Forget the history, for example after a tier or view change. */
  reset(settleFrames = 30): void {
    this.times = [];
    this.calm = 0;
    this.wait = settleFrames;
  }

  /** Feed one frame time in seconds; returns what the caller should change. */
  sample(dt: number): Step {
    if (!(dt > 0) || dt > HITCH) {
      this.times = [];
      return null;
    }
    if (this.wait > 0) {
      this.wait--;
      return null;
    }
    this.times.push(dt);
    if (this.times.length < WINDOW) return null;
    const sorted = [...this.times].sort((a, b) => a - b);
    const median = sorted[WINDOW >> 1];
    this.times = [];
    if (median > SLOW) {
      this.calm = 0;
      if (this.scale > this.min + 1e-6) {
        this.scale = Math.max(this.min, this.scale * SHRINK);
        this.wait = 10;
        return "resize";
      }
      return "tier";
    }
    if (median < FAST && this.scale < this.max - 1e-6) {
      if (++this.calm >= CALM_WINDOWS) {
        this.calm = 0;
        this.scale = Math.min(this.max, this.scale * GROW);
        this.wait = 10;
        return "resize";
      }
    } else this.calm = 0;
    return null;
  }
}

/** Device pixels per CSS pixel for a tier: DPR capped, then held to a budget. */
export function pixelScale(
  tier: string,
  width: number,
  height: number,
  devicePixelRatio: number,
): number {
  const cap = tier === "Ultra" ? 2 : tier === "High" ? 1.25 : tier === "Medium" ? 1.5 : 1;
  const budget =
    tier === "Ultra" ? 4_000_000 : tier === "High" ? 2_000_000 : tier === "Medium" ? 700_000 : 450_000;
  const dpr = Math.min(Math.max(devicePixelRatio || 1, 1), cap);
  return Math.min(dpr, Math.sqrt(budget / Math.max(1, width * height)));
}
