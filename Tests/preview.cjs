require("node:fs").mkdirSync(".local", { recursive: true });
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1366, height: 768 } });
    page
      .on("pageerror", console.error)
      .on("console", (m) => console.log(m.text().slice(0, 500)));
    await page.goto("http://127.0.0.1:8062/?test");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: ".local/landing.jpg" });
    await page.click("#play");
    await page.waitForFunction(() => window.testGame?.clock > 0, null, {
      timeout: 22000,
    });
    await page.waitForTimeout(2000);
    console.log(
      await page.evaluate(() => [
        testGame.fps,
        !!document.pointerLockElement,
        testGame.renderer.info.render,
      ]),
    );
    await page.screenshot({ path: ".local/play.jpg" });
  } finally {
    await b.close();
  }
})();
