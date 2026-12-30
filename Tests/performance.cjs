const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--force-high-performance-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
    });
    await page.goto("http://127.0.0.1:8062/?test");
    await page.click("#play");
    await page.waitForFunction(() => window.testGame?.clock > 2);
    const metrics = await page.evaluate(async () => {
      const g = window.testGame,
        gl = g.renderer.getContext(),
        info = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = info
        ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        : "unknown";
      const reports = [];
      for (const [quality, zone] of [
        [0, "range"],
        [1, "range"],
        [2, "range"],
        [2, "lake"],
      ]) {
        if (zone === "lake")
          g.player.p.set(215, g.world.sim.height(215, 202), 202);
        g.cfg.quality = quality;
        g.resize();
        await new Promise((r) => setTimeout(r, 1500));
        const frames = [];
        const start = performance.now();
        let last = start;
        while (performance.now() - start < 5100) {
          await new Promise((r) => requestAnimationFrame(r));
          const now = performance.now();
          g.player.yaw += (now - last) * 0.00128;
          frames.push(now - last);
          last = now;
        }
        frames.sort((a, b) => a - b);
        reports.push({
          zone,
          reflections: g.world.water.material.uniforms.enable.value,
          quality,
          width: gl.drawingBufferWidth,
          height: gl.drawingBufferHeight,
          fps: Math.round((1000 * frames.length) / (last - start)),
          p95ms: Math.round(frames[Math.floor(frames.length * 0.95)] * 10) / 10,
        });
      }
      return { renderer, reports };
    });
    console.log(metrics);
  } finally {
    await browser.close();
  }
})();
