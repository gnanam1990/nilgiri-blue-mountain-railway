import { chromium } from "playwright";
import { createServer } from "node:http";
import { createReadStream, createWriteStream, mkdirSync } from "node:fs";
import { extname } from "node:path";
const dir = "work/film/";
mkdirSync(dir, { recursive: true });
const server = createServer((req, res) => {
  if (
    req.method === "POST" &&
    /^\/export\/(scene|texture[0-9]+|frame[0-9]+)$/.test(req.url)
  ) {
    req
      .pipe(createWriteStream(dir + req.url.slice(8)))
      .on("finish", () => res.end());
    return;
  }
  let path = new URL(req.url, "http://localhost").pathname;
  if (path === "/") path = "/index.html";
  res.setHeader(
    "Content-Type",
    {
      ".js": "application/javascript",
      ".html": "text/html",
      ".css": "text/css",
      ".wasm": "application/wasm",
    }[extname(path)] || "application/octet-stream",
  );
  createReadStream("dist" + path)
    .on("error", () => {
      res.statusCode = 404;
      res.end();
    })
    .pipe(res);
});
server.listen(0, "127.0.0.1");
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("console", (m) => console.log(m.text().slice(0, 250)));
  p.on("pageerror", (err) => {
    console.error(err);
    b.close();
  });
  await p.goto(
    "http://127.0.0.1:" + server.address().port + "/?record=1&capture=native",
  );
  await p.waitForSelector("body[data-complete]", {
    state: "attached",
    timeout: 400000,
  });
} finally {
  await b.close();
  server.close();
}
