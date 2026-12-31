const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1152, height: 680 } });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.goto((process.env.GAME_URL || "http://127.0.0.1:8062/") + "?test");
    await p.click("#play");
    await p.waitForFunction(
      () =>
        document.querySelector("#theme").currentTime > 0 &&
        !document.querySelector("#loading").hidden,
    );
    const loaded = () => p.waitForFunction(() => window.testGame?.clock > 0.01);
    await loaded();
    await p.keyboard.press("Enter");
    await p.waitForFunction(() =>
      [
        "contact2",
        "cover",
        "loading",
        "wounded",
        "dry",
        "frag",
        "ready",
        "right",
        "care",
        "clear2",
      ].every((k) => testGame.radio.buffers[k]?.duration > 0.4),
    );
    const capture = async (label) => {
      if (process.env.CAPTURE)
        await p.screenshot({ path: ".local/" + label + ".jpg", quality: 87 });
    };
    await p.evaluate(() => {
      const g = testGame,
        b = g.combat,
        w = g.world,
        a = g.player;
      g.paused = true;
      for (const npc of [...b.actors, ...b.friends]) {
        if (!npc.guard && !npc.friendly) continue;
        if (
          npc.rig.grip.children.length !== 1 ||
          npc.rig.grip.children[0] !== npc.gun
        )
          throw Error("duplicate weapon");
      }
      window.step = (n) => {
        for (let j = 0; j < n; j++) g.update(1 / 60);
        g.render();
      };
      window.place = (x, z) => {
        a.p.copy(g.campaign.point(x, z));
        a.vel.set(0, 0, 0);
        a.grounded = true;
        a.yaw = 0;
        a.follow(1);
      };
      const gate = g.campaign.point(0.15, 46.7);
      if (!w.blocked(gate, 1.84)) throw Error("open before approach");
      place(0.4, 41);
      step(88);
      if (w.blocked(gate, 1.84)) throw Error("closed on approach");
      place(0, 0);
      step(90);
      if (!w.blocked(gate, 1.84)) throw Error("open after leaving");
      place(-5, 9.35);
      a.jump();
      step(24);
      if (!a.vault || a.p.y < 0.49 || a.rig.grip.visible)
        throw Error("vault start");
    });
    await capture("vault");
    await p.evaluate(() => {
      const g = testGame,
        b = g.combat,
        a = g.player;
      step(40);
      if (a.vault || a.p.z >= 7.61) throw Error("vault landing " + a.p.z);
      place(215, 143);
      g.keys.forward = true;
      step(65);
      g.keys.forward = false;
      const ammo = b.equipped.ammo[0];
      b.shoot();
      if (
        a.p.z > 142 ||
        !a.swimming ||
        a.rig.grip.visible ||
        a.rig.rack.visible ||
        b.equipped.ammo[0] !== ammo
      )
        throw Error("swim " + a.p.toArray());
    });
    await capture("lake");
    await p.evaluate(() => {
      const g = testGame,
        b = g.combat,
        a = g.player;
      place(0, 0);
      step(8);
      if (a.swimming || !a.rig.grip.visible) throw Error("stowed ashore");
      a.hp = 29;
      b.meds[1] = 1;
      g.paused = false;
    });
    await p.keyboard.press("Tab");
    await p.click(".medUse");
    await p.waitForFunction(() => testGame.player.healing?.time > 0.35);
    await capture("care");
    await p.evaluate(() => {
      const g = testGame,
        a = g.player,
        b = g.combat;
      g.paused = true;
      step(210);
      if (a.healing || b.meds[1] || a.hp <= 29)
        throw Error("healing incomplete");
      g.campaign.go(7);
      place(-5, 12);
      g.safe = 0;
      g.hurt(110);
      step(45);
      if (!a.rig.fall) throw Error("missing death animation");
      step(145);
      if (a.p.distanceTo(g.checkpoint) > 0.1 || a.hp !== 100 || a.rig.fall)
        throw Error("respawn");
      g.paused = false;
    });
    await p.keyboard.press("Escape");
    await p.getByText("Graphics & sound", { exact: true }).click();
    await p.locator("#voice").fill(".28");
    await p.locator("#sfx").fill(".49");
    assert.equal(
      await p.evaluate(() => Math.round(testGame.sound.voice.gain.value * 100)),
      28,
    );
    await p.click("#back");
    await p.getByText("Missions", { exact: true }).click();
    await capture("missions");
    await p.locator('[data-mission="solo"]').click();
    await p.waitForFunction(() => window.testGame?.campaign?.film === "flight");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => testGame.campaign.stage === 8);
    await p.keyboard.press("Escape");
    await p.getByText("Missions", { exact: true }).click();
    await p.locator('[data-mission="training"]').click();
    await p.waitForFunction(
      () =>
        window.testGame?.campaign?.stage === 0 && testGame.completed.training,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS loading music, gate, vault, swimming, medicine UI, checkpoint, volumes and replay",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
