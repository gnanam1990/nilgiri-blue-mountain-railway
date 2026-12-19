import { chromium } from "playwright";
import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("video", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  for (const square of process.argv.includes("--square")
    ? [true]
    : [false, true]) {
    const p = await b.newPage({
      viewport: square
        ? { width: 1080, height: 1080 }
        : { width: 1280, height: 720 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(
      (process.env.URL || "http://localhost:4173/dist/") +
        "?thumb=1" +
        (square ? "&square=1" : ""),
    );
    await p.waitForSelector("body[data-ready]", {
      state: "attached",
      timeout: 360000,
    });
    const path = "video/thumbnail" + (square ? "-square" : "") + ".png";
    await p.screenshot({ path, timeout: 360000 });
    console.log(path);
    if (errors.length) throw Error(errors.join("\n"));
    if (!square) copyFileSync(path, "screenshots/thumb.png");
    await p.close();
  }
} finally {
  await b.close();
}
