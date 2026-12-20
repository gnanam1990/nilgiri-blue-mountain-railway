// Measures frame rate and WebGL draw calls on a running build.
// URL=... PROFILE=iphone|desktop CPU=4 GPU=low|high HC=6 SECONDS=8 node perf-test.mjs
import { chromium, devices } from "playwright";

const url = process.env.URL || "http://localhost:3000/";
const profile = process.env.PROFILE || "iphone";
const cpuRate = Number(process.env.CPU || 1);
const seconds = Number(process.env.SECONDS || 8);
const cores = Number(process.env.HC || 6);
const lowPowerGpu = (process.env.GPU || "low") === "low";
const views = (process.env.VIEWS || "0,1,2,3").split(",").map(Number);
const stations = (process.env.STATIONS || "0,4,7").split(",").map(Number);
const quality = process.env.QUALITY || "Auto";

const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  headless: false,
  args: [
    "--mute-audio",
    "--ignore-gpu-blocklist",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
    ...(lowPowerGpu ? ["--force_low_power_gpu"] : ["--force_high_performance_gpu"]),
  ],
});

const context = await browser.newContext(
  profile === "iphone"
    ? { ...devices["iPhone 14"], defaultBrowserType: undefined }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
);
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.addInitScript((hc) => {
  Object.defineProperty(navigator, "hardwareConcurrency", { get: () => hc });
  const stats = { calls: 0 };
  globalThis.__perf = stats;
  const proto = WebGL2RenderingContext.prototype;
  for (const name of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "drawRangeElements",
  ]) {
    const original = proto[name];
    proto[name] = function (...args) {
      stats.calls++;
      return original.apply(this, args);
    };
  }
}, cores);

if (cpuRate > 1) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpuRate });
}

await page.goto(url, { waitUntil: "load", timeout: 240000 });
await page.waitForSelector("#ride:visible", { timeout: 240000 });
const gpu = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
});
if (quality !== "Auto")
  await page.evaluate((q) => {
    const select = document.getElementById("quality");
    select.value = q;
    select.onchange();
  }, quality);
await page.click("#ride");

async function sample(label) {
  await page.waitForTimeout(2500);
  const result = await page.evaluate(
    (ms) =>
      new Promise((done) => {
        const times = [];
        const start = performance.now();
        const callsAtStart = globalThis.__perf.calls;
        let last = start;
        function tick(now) {
          times.push(now - last);
          last = now;
          if (now - start < ms) requestAnimationFrame(tick);
          else {
            const sorted = [...times].sort((a, b) => a - b);
            const canvas = document.getElementById("world");
            done({
              fps: (times.length * 1000) / (now - start),
              p95: sorted[Math.floor(sorted.length * 0.95)],
              calls: (globalThis.__perf.calls - callsAtStart) / times.length,
              tier: document.getElementById("quality").options[0].text,
              buffer: canvas.width + "x" + canvas.height,
            });
          }
        }
        requestAnimationFrame(tick);
      }),
    seconds * 1000,
  );
  console.log(
    [
      label.padEnd(16),
      result.fps.toFixed(1).padStart(6) + " fps",
      "p95 " + result.p95.toFixed(1).padStart(6) + " ms",
      Math.round(result.calls).toString().padStart(5) + " draws/frame",
      result.buffer,
      result.tier,
    ].join("  "),
  );
  return result;
}

console.log(`# ${profile} · CPU x${cpuRate} · ${gpu} · ${url}`);
const results = [];
for (const station of stations) {
  await page.evaluate((i) => document.querySelectorAll("#track button")[i].click(), station);
  for (const view of views) {
    await page.keyboard.press(String(view + 1));
    results.push(await sample(`station ${station} view ${view}`));
  }
}
const mean = results.reduce((n, r) => n + r.fps, 0) / results.length;
console.log(`# mean ${mean.toFixed(1)} fps over ${results.length} samples`);
if (errors.length) console.log("# page errors", errors);
await browser.close();
