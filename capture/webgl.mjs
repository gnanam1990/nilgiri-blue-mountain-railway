// GPU capture option. Run against the built site. JPEG stream uses backpressure,
// so a slow GPU changes the render time without skipping simulation ticks.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("work", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.goto(
    (process.env.URL || "http://localhost:4173/dist/") +
      "?record=1&capture=webgl",
  );
  await p.waitForFunction(
    () => typeof window.captureFrame === "function",
    null,
    { timeout: 260000 },
  );
  const test = process.argv.includes("--test");
  const ff = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-framerate",
      "60",
      "-i",
      "-",
      "-vf",
      "format=yuv420p,ass=capture/tour.ass",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "17",
      "-pix_fmt",
      "yuv420p",
      "-y",
      test ? "work/test.mp4" : "work/film-silent.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const exit = once(ff, "exit");
  try {
    for (let i = 0; i < (test ? 1 : 10200); i++) {
      const data = await p.evaluate(
        (k) => window.captureFrame(k),
        test ? 325 : i,
      );
      if (!ff.stdin.write(Buffer.from(data.split(",")[1], "base64")))
        await once(ff.stdin, "drain");
      if (i % 60 === 0) console.log("Captured frame", i + 1);
    }
  } finally {
    ff.stdin.end();
  }
  const [code] = await exit;
  if (code) throw Error("Encoder failed");
} finally {
  await browser.close();
}
