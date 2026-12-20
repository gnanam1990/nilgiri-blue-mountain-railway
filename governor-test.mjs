// node --test governor-test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { Governor, pixelScale } from "./governor.ts";

const feed = (g, dt, frames) => {
  const steps = [];
  for (let i = 0; i < frames; i++) {
    const step = g.sample(dt);
    if (step) steps.push(step);
  }
  return steps;
};

test("lowers resolution when frames are slow", () => {
  const g = new Governor(0.6, 1);
  const steps = feed(g, 1 / 30, 40);
  assert.deepEqual(steps, ["resize"]);
  assert.ok(g.scale < 1);
});

test("asks for a lower tier once resolution is at its floor", () => {
  const g = new Governor(0.6, 1);
  const steps = feed(g, 1 / 25, 600);
  assert.equal(g.scale, 0.6);
  assert.equal(steps.at(-1), "tier");
});

test("holds steady at 60 fps when already at full resolution", () => {
  const g = new Governor(0.6, 1);
  assert.deepEqual(feed(g, 1 / 60, 400), []);
  assert.equal(g.scale, 1);
});

test("raises resolution again only after sustained headroom", () => {
  const g = new Governor(0.6, 1);
  feed(g, 1 / 30, 40);
  const low = g.scale;
  assert.deepEqual(feed(g, 1 / 60, 3 * 40 + 10), []);
  assert.deepEqual(feed(g, 1 / 60, 60), ["resize"]);
  assert.ok(g.scale > low);
});

test("ignores hitches such as tab switches and loading", () => {
  const g = new Governor(0.6, 1);
  for (let i = 0; i < 200; i++) assert.equal(g.sample(i % 39 === 0 ? 2 : 1 / 60), null);
  assert.equal(g.scale, 1);
});

test("reset waits before judging again", () => {
  const g = new Governor(0.6, 1);
  g.reset(30);
  assert.deepEqual(feed(g, 1 / 20, 69), []);
  assert.deepEqual(feed(g, 1 / 20, 1), ["resize"]);
});

test("pixelScale caps the device pixel ratio per tier", () => {
  assert.equal(pixelScale("Low", 390, 844, 3), 1);
  assert.equal(pixelScale("Medium", 300, 300, 3), 1.5);
  assert.equal(pixelScale("High", 800, 600, 2), 1.25);
  assert.equal(pixelScale("Ultra", 800, 600, 3), 2);
});

test("pixelScale keeps large screens within the pixel budget", () => {
  const s = pixelScale("High", 2560, 1440, 2);
  assert.ok(Math.abs(2560 * 1440 * s * s - 2_000_000) < 1);
  assert.equal(pixelScale("Medium", 390, 844, 0), Math.min(1, Math.sqrt(700_000 / (390 * 844))));
});
