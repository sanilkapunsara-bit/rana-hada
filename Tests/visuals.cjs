const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const fs = require("fs");
fs.mkdirSync(".local", { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--force-high-performance-gpu"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message)).on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const shot = async (name) =>
      p.screenshot({ path: ".local/" + name + ".jpg", quality: 92 });
    await p.goto("http://127.0.0.1:8062/?test");
    await p.evaluate(() => document.fonts.ready);
    await p.click("#settings");
    await p.waitForFunction(
      () => document.getElementById("theme").currentTime > 0.3,
    );
    await shot("settings");
    await p.click("#back");
    await shot("start");
    await p.click("#play");
    await p.waitForFunction(() => window.testGame?.clock > 2);
    await p.keyboard.press("Enter");
    await p.evaluate(() => (testGame.player.yaw = 0));
    const stats = await p.evaluate(() => {
      const g = testGame,
        w = g.world;
      let count = 0;
      g.scene.traverse((m) => {
        if (m.isInstancedMesh) count += m.count;
      });
      const mat = w.chunks.get("0,0").group.children[0].material;
      return {
        count,
        pbr: !!(
          mat.isMeshStandardMaterial &&
          mat.normalMap &&
          mat.roughnessMap &&
          mat.map
        ),
        hdr: g.lighting.hdr,
        shafts: g.lighting.composite.uniforms.useLight.value,
        bloom: g.lighting.composite.uniforms.useGlow.value,
      };
    });
    console.log(stats);
    assert(
      stats.count > 6000 &&
        stats.pbr &&
        stats.hdr &&
        stats.shafts &&
        stats.bloom,
    );
    await p.waitForTimeout(1300);
    await shot("range");
    await p.evaluate(() => {
      const g = testGame;
      g.player.p.set(215, g.world.sim.height(215, 202), 202);
      g.player.pitch = -0.11;
      g.player.yaw = 0;
      g.cfg.quality = 2;
      g.resize();
    });
    await p.waitForFunction(() => testGame.world.queue.length === 0);
    await p.waitForTimeout(400);
    assert(
      await p.evaluate(
        () =>
          testGame.world.water.material.uniforms.enable.value &&
          testGame.world.water.getRenderTarget().width === 1024,
      ),
    );
    await shot("lake");
    await p.evaluate(() => {
      testGame.cfg.reflections = false;
      testGame.cfg.grade = 0;
      testGame.cfg.bloom = false;
      testGame.cfg.shafts = false;
    });
    await p.waitForTimeout(200);
    assert(
      await p.evaluate(
        () =>
          !testGame.world.water.material.uniforms.enable.value &&
          !testGame.lighting.composite.uniforms.useGlow.value &&
          !testGame.lighting.composite.uniforms.useLight.value,
      ),
    );
    await shot("lakeOff");
    await p.evaluate(() => {
      const g = testGame;
      g.time = 1450;
      g.player.p.set(0, 0, 0);
      g.cfg.grade = 1;
      g.cfg.shafts = true;
      g.cfg.bloom = true;
      g.player.pitch = 0.12;
    });
    await p.waitForFunction(() => testGame.world.queue.length === 0);
    await shot("night");
    assert.deepEqual(errors, []);
    console.log("PASS graphics, water and effects switches");
  } finally {
    await browser.close();
  }
})();
