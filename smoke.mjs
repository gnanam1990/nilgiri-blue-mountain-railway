import { chromium } from "playwright";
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
  let errors = [];
  page.on("pageerror", (err) => {
    errors.push(err);
    console.error(err);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    console.log(m.text().slice(0, 1200));
  });
  const url = process.env.URL || "http://localhost:3000/";
  const shot = async (n) => {
    await page.screenshot({
      path: "screenshots/" + n + ".png",
      timeout: 360000,
    });
    console.log(n, Date.now());
  };
  if (!process.argv.includes("thumb")) {
    await page.goto(url);
    await page.waitForSelector("#ride", { timeout: 360000 });
    await shot("title");
    await page.click("#ride");
    await page.waitForTimeout(20000);
    await page.keyboard.press("Space");
    for (let [i, name] of [
      [1, "cab"],
      [2, "window"],
      [4, "drone"],
    ]) {
      await page.keyboard.press(String(i));
      await page.waitForTimeout(1800);
      await shot(name);
    }
  }
  await page.goto(url + "?thumb=1");
  await page.waitForSelector("body[data-ready]", {
    state: "attached",
    timeout: 360000,
  });
  await shot("thumb");
  if (errors.length) throw Error("Console errors: " + errors.length);
} finally {
  await browser.close();
}
