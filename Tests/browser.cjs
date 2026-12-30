const { chromium, firefox } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
const types = {
  html: "text/html",
  js: "text/javascript",
  wasm: "application/wasm",
  woff2: "font/woff2",
  png: "image/png",
  webp: "image/webp",
  mp3: "audio/mpeg",
  json: "application/json",
  svg: "image/svg+xml",
  css: "text/css",
};
const server = require("http").createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  const file = path.resolve(
    "docs",
    p.slice("/game-name/".length) || "index.html",
  );
  if (
    !p.startsWith("/game-name/") ||
    !file.startsWith(path.resolve("docs") + path.sep) ||
    !fs.existsSync(file)
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader("Content-Type", types[file.split(".").pop()] || "text/plain");
  fs.createReadStream(file).pipe(res);
});
async function run(browser) {
  console.log("Testing", browser);
  const b =
    browser === "firefox"
      ? await firefox.launch({
          firefoxUserPrefs: { "webgl.force-enabled": true },
        })
      : await chromium.launch({
          ...(browser === "opera"
            ? { executablePath: process.env.OPERA_GX }
            : { channel: browser }),
          timeout: 13000,
          args: ["--enable-unsafe-swiftshader"],
        });
  let page;
  try {
    page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [],
      assets = [];
    page
      .on("pageerror", (e) => {
        console.log("exception", e.message, e.stack);
        errors.push(e.message);
      })
      .on("response", (r) => {
        if (!r.ok()) errors.push(r.status() + " " + r.url());
        assets.push(r.url());
      })
      .on("console", (m) => {
        if (m.type() === "error") {
          console.log("console", m.text(), m.location());
          errors.push(m.text().slice(0, 300));
        }
      });
    page.setDefaultTimeout(10500);
    const root =
      process.env.GAME_URL ||
      "http://127.0.0.1:" + server.address().port + "/game-name/";
    await page.goto(root + "?test");
    assert.equal(await page.locator("h1").textContent(), "රණ හඬ");
    await page.selectOption("#language", "si");
    assert((await page.locator("#play").textContent()).includes("ක්‍රීඩා කරන්න"));
    await page.selectOption("#language", "en");
    await page.click("#screen");
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.click("#screen");
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.waitForFunction(
      () => document.querySelector("#theme").currentTime > 0.1,
    );
    const track = await page.evaluate(() => {
      const song = document.getElementById("theme");
      return [song.duration, song.loop, song.currentSrc];
    });
    assert(
      track[0] > 212 &&
        track[0] < 214 &&
        track[1] &&
        track[2].endsWith("ayu_rakkanthu_awada.mp3"),
    );
    assert.equal(await page.locator("#trackToggle,#seek").count(), 0);
    await page.locator("#musicVolume").fill("0");
    assert(await page.evaluate(() => document.getElementById("theme").paused));
    await page.locator("#musicVolume").fill(".45");
    await page.waitForFunction(() => !document.getElementById("theme").paused);
    await page.click("#volume");
    await page.waitForFunction(() => document.getElementById("theme").paused);
    await page.click("#volume");
    await page.waitForFunction(() => !document.getElementById("theme").paused);
    await page.click("#settings");
    await page.locator("#music").fill(".37");
    assert.equal(
      await page.evaluate(() => document.getElementById("theme").volume),
      0.37,
    );
    await page.locator("#dist").fill("3.6");
    await page.click("#back");
    await page.click("#controls");
    await page.getByRole("button", { name: "walk" }).click();
    await page.keyboard.press("j");
    await page.click("#back");
    console.log("settings reload");
    await page.reload();
    await page.click("#controls");
    assert.equal(
      await page.getByRole("button", { name: "walk" }).textContent(),
      "J",
    );
    await page.click("#back");
    await page.click("#play");
    const until = (fn) => page.waitForFunction(fn);
    const read = (fn) => page.evaluate(fn);
    await until(() => window.testGame?.clock > 0.25);
    if (await read(() => !!testGame.campaign.film))
      await page.keyboard.press("Enter");
    await read(() => {
      testGame.player.yaw = 0;
      testGame.player.pitch = 0;
    });
    console.log(
      "Loaded",
      await read(() => [
        navigator.userAgent,
        !!document.pointerLockElement,
        testGame.renderer.info.render.triangles,
      ]),
    );
    assert.equal(await read(() => testGame.cfg.dist), 3.6);
    assert(
      await read(() =>
        testGame.player.rig.skin.children.some((m) => m.isSkinnedMesh),
      ),
    );
    await page.waitForFunction(() => testGame.sound.clips.size === 6);
    assert.equal(await read(() => testGame.cfg.music), 0.37);
    assert(
      await read(
        () =>
          document.getElementById("theme").paused &&
          document.getElementById("theme").currentTime === 0,
      ),
    );
    console.log(
      "PASS Sinhala, menu music playback, mute, pause, volume persistence, stop on play",
    );
    await page.mouse.down({ button: "right" });
    await until(() => testGame.player.aim > 0.9);
    await page.mouse.up({ button: "right" });
    await until(() => testGame.player.aim < 0.1);
    assert(
      await read(
        () => document.pointerLockElement === document.querySelector("#view"),
      ),
    );
    await page.keyboard.press("m");
    await until(() => testGame.mapOpen && !!testGame.paper);
    assert.equal(await read(() => testGame.combat.friends.length), 3);
    await page.keyboard.press("m");
    await page.keyboard.press("v");
    await until(
      () => testGame.player.firstPerson && !testGame.player.rig.head.visible,
    );
    await page.mouse.down({ button: "right" });
    await until(() => testGame.player.aim > 0.99);
    await page.mouse.up({ button: "right" });
    await page.keyboard.press("v");
    await until(
      () => !testGame.player.firstPerson && testGame.player.rig.rack.visible,
    );
    await page.waitForTimeout(800);
    console.log("FPS sample at 1080p", await read(() => testGame.fps));
    await page.mouse.down();
    await until(() => testGame.combat.actors[0].hp <= 0);
    await page.mouse.up();
    await page.keyboard.press("r");
    await until(() => testGame.combat.reload > 0);
    await until(() => testGame.combat.reload === 0);
    assert.equal(await read(() => testGame.combat.ammo[0][0]), 30);
    await page.keyboard.press("Tab");
    await until(() => testGame.sound.ctx.state === "running");
    await page.locator(".mapItem").click();
    await until(() => testGame.mapOpen && !testGame.paused);
    await page.keyboard.press("m");
    await page.keyboard.press("Tab");
    await page.selectOption(".filter", { label: "Rifles" });
    assert.equal(await page.locator(".take:visible").count(), 1);
    await page.selectOption(".filter", { label: "Launchers" });
    assert.equal(await page.locator(".take:visible").count(), 2);
    await page.locator(".take").filter({ hasText: "RPG" }).click();
    assert(
      await page
        .locator(".take")
        .filter({ hasText: "Grenade launcher" })
        .isDisabled(),
    );
    await page.keyboard.press("Tab");
    await until(
      () =>
        document.pointerLockElement === document.querySelector("#view") &&
        !testGame.paused,
    );
    assert.equal(await read(() => testGame.player.firstPerson), false);
    await page.keyboard.press("3");
    assert.equal(await read(() => testGame.combat.index), 6);
    await until(() => testGame.combat.cd <= 0);
    await page.mouse.down();
    await until(() => testGame.player.rig.slash > 0);
    await page.mouse.up();
    for (const i of [2, 4, 5, 6]) {
      await page.keyboard.press(String(i));
      await until(() => testGame.combat.cd <= 0);
      const before = await read(
        () => testGame.combat.ammo[testGame.combat.index][0],
      );
      await page.mouse.click(500, 380);
      assert(
        (await read(() => testGame.combat.ammo[testGame.combat.index][0])) <
          before,
        "slot " + i,
      );
    }
    await page.keyboard.press("1");
    await page.keyboard.press("x");
    assert.equal(await read(() => testGame.combat.index), -1);
    await until(() => testGame.combat.nearest?.g !== undefined);
    await page.keyboard.press("f");
    assert.equal(await read(() => testGame.combat.index), 0);
    await page.keyboard.press("t");
    assert.equal(await read(() => testGame.player.side), -1);
    await page.keyboard.press("t");
    for (const mode of ["SAFE", "SINGLE", "BURST", "AUTO"]) {
      await page.keyboard.press("c");
      assert.equal(await read(() => testGame.combat.mode), mode);
    }
    for (const [key, sign] of [
      ["q", -1],
      ["e", 1],
    ]) {
      await page.keyboard.down(key);
      await page.waitForFunction(
        (sign) => testGame.player.lean * sign > 0.6,
        sign,
      );
      await page.keyboard.up(key);
      await until(() => Math.abs(testGame.player.lean) < 0.08);
    }
    await page.keyboard.press("z");
    assert.equal(await read(() => testGame.player.stance), 1);
    await page.keyboard.press("z");
    assert.equal(await read(() => testGame.player.stance), 2);
    await page.keyboard.press("z");
    await page.keyboard.press("Space");
    await until(() => testGame.player.p.y > 0.38);
    await page.keyboard.down("w");
    await until(() => testGame.player.p.z < -2);
    await page.keyboard.up("w");
    await until(() => testGame.player.grounded && testGame.player.speed === 0);
    const stopped = await read(() => testGame.player.p.z);
    await page.waitForTimeout(350);
    assert.equal(await read(() => testGame.player.p.z), stopped);
    await page.keyboard.press("Tab");
    await page.waitForSelector("dialog[open]");
    assert(await read(() => testGame.paused));
    await page.locator(".equip").filter({ hasText: "Type 56-2" }).click();
    await until(() => testGame.combat.index === 1 && !testGame.paused);
    await read(() => window.dispatchEvent(new Event("blur")));
    assert(await read(() => testGame.paused));
    console.log("Pause, inventory, controls, movement and six weapons passed.");
    await page.reload();
    await page.click("#play");
    await until(() => window.testGame?.clock > 0.3);
    assert.equal(await read(() => testGame.combat.index), 1);
    assert.equal(await read(() => testGame.combat.ammo[5][0]), 5);
    assert(assets.some((a) => a.endsWith("island.wasm")));
    const outside = assets.filter((a) => !a.startsWith(root));
    assert(
      outside.every((a) => a.startsWith("blob:" + new URL(root).origin + "/")),
    );
    assert.deepEqual(errors, []);
    console.log("PASS save reload and assets", new Set(assets).size);
  } catch (e) {
    if (page)
      console.error(
        await page
          .evaluate(() => [
            document.querySelector("#notice")?.textContent,
            document.querySelector("#stage")?.textContent,
            document.querySelector("dialog")?.open,
            window.testGame?.clock,
            !!document.pointerLockElement,
            window.testGame?.keys.fire,
            window.testGame?.combat.index,
            window.testGame?.player.hp,
          ])
          .catch(() => []),
      );
    throw e;
  } finally {
    await b.close();
  }
}
server.listen(0, "127.0.0.1", async () => {
  for (let name of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["chrome"]) {
    try {
      await run(name);
    } catch (e) {
      console.error(name, e.stack.slice(0, 1300));
      process.exitCode = 1;
    }
  }
  server.close();
});
