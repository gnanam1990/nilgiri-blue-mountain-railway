import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(-1200));
  });
  await page.goto(
    (process.env.URL || "http://localhost:4173/dist/") + "?boards=1",
  );
  await page.waitForFunction(() => window.boards?.length === 12, null, {
    timeout: 160000,
  });
  const sheet = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1536;
    c.height = 768;
    const ctx = c.getContext("2d");
    for (const [i, [name, data]] of window.boards.entries()) {
      const img = new Image();
      img.src = data;
      await img.decode();
      const temp = document.createElement("canvas");
      temp.width = 2048;
      temp.height = 768;
      const b = temp.getContext("2d");
      b.drawImage(img, 0, 0);
      for (const [x, y, w, h] of [
        [34, 34, 36, 700],
        [1978, 34, 36, 700],
        [34, 34, 1980, 11],
        [34, 721, 1980, 12],
      ]) {
        if (
          b.getImageData(x, y, w, h).data.some((v, k) => k % 4 === 0 && v < 128)
        )
          throw Error("Text overflow at " + name);
      }
      ctx.drawImage(img, (i % 3) * 512, Math.floor(i / 3) * 192, 512, 192);
    }
    return c.toDataURL();
  });
  writeFileSync(
    "screenshots/boards.png",
    Buffer.from(sheet.split(",")[1], "base64"),
  );
  await page.evaluate(() => {
    let raf = window.requestAnimationFrame;
    let n = 0;
    window.requestAnimationFrame = function (cb) {
      if (n++ > 1) return 0;
      return raf(() => cb(performance.now() + 4200));
    };
    document.getElementById("tour").click();
  });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: "screenshots/platform.png", timeout: 120000 });
} finally {
  await browser.close();
}
