import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 414, height: 850 },
    isMobile: true,
    hasTouch: true,
  });
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(260000);
  await p.goto(process.env.URL || "http://localhost:3000/");
  await p.waitForSelector("#ride");
  console.log(
    "Initial asset bytes",
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + r.encodedBodySize, 0),
    ),
  );
  await p.screenshot({ path: "screenshots/mobile.png" });
  await p.evaluate(() => {
    document.querySelector(".settings").click();
    document.querySelector("#rain").click();
    document.querySelector("#close").click();
    document.querySelector("#ride").click();
    document.querySelectorAll("#track button")[3].click();
    document.getElementById("walk").click();
  });
  await p.waitForSelector("#joy");
  assert.equal(await p.locator("#walk").innerText(), "Board train");
  await p.screenshot({ path: "screenshots/hillgrove.png" });
  console.log("On Hillgrove platform");
  await p.evaluate(() => {
    document.querySelector("#walk").click();
    document.querySelector("#photo").click();
  });
  assert(await p.locator("#hud").isHidden());
  await p.keyboard.press("Escape");
  await p.evaluate(() => {
    document.querySelector("#hud .settings").click();
    document.querySelector("#back").click();
    document.querySelector("#tour").click();
  });
  await p.waitForSelector("#card");
  console.log("Tour", await p.locator("#card").innerText());
  await p.keyboard.press("Escape");
  await p.waitForSelector("#ride");
  console.log("Returned to title");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
