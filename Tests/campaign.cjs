const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    await p.goto((process.env.GAME_URL || "http://127.0.0.1:8062/") + "?test");
    await p.click("#play");
    await p.waitForFunction(() => window.testGame?.clock > 0.18);
    const run = async (fn) => p.evaluate(fn);
    const snap = async (name) => {
      if (!process.env.CAPTURE) return;
      await p.screenshot({ path: ".local/" + name + ".jpg", quality: 86 });
    };
    await snap("gamunu");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(450);
    await snap("gamestart");
    await run(() => {
      const g = testGame;
      g.paused = true;
      window.step = (n = 1) => {
        for (let j = 0; j < n; j++) g.update(1 / 60);
        g.render();
      };
      window.place = (x, z) => {
        const p = g.player;
        p.p.copy(g.campaign.point(x, z));
        p.vel.set(0, 0, 0);
        p.grounded = true;
        p.follow(1);
      };
    });
    const stage = async (n) => {
      const out = await run(() => [
        testGame.campaign.stage,
        testGame.campaign.film,
        testGame.campaign.distance,
        testGame.player.p.toArray(),
        testGame.campaign.progress,
      ]);
      console.log(out);
      assert.equal(out[0], n);
    };
    await run(() => {
      const g = testGame,
        c = g.combat;
      g.keys.forward = g.keys.sprint = true;
      step(118);
      g.keys.forward = g.keys.sprint = false;
      g.player.yaw = 0;
    });
    await stage(1);
    await run(() => {
      place(-5, 13);
      step();
    });
    await stage(2);
    await run(() => {
      place(-5, 9.35);
      testGame.player.jump();
      testGame.keys.forward = true;
      step(26);
      testGame.keys.forward = false;
    });
    await stage(3);
    await run(() => {
      place(-5, 4);
      testGame.player.change(2);
      testGame.keys.forward = true;
      step(360);
      testGame.keys.forward = false;
    });
    await stage(4);
    await run(() => {
      testGame.player.change(2);
      place(0, 0);
      step(20);
    });
    await stage(5);
    await run(() => {
      const c = testGame.combat;
      c.shoot();
      step(9);
      c.load();
      step(49);
    });
    await stage(6);
    await snap("reloading");
    await run(() => step(105));
    await stage(7);
    console.log(
      await run(() => {
        const g = testGame,
          b = g.combat,
          result = [];
        place(2.55, -1.24);
        g.player.hp = 42;
        for (let k = 0; k < 4; k++) {
          const item = b.nearby.find((t) => t.i === 16 + k);
          if (!item || !b.interact(item)) throw Error("med " + k);
        }
        b.useMed(1);
        if (g.player.hp !== 60 || b.meds[1] !== 0) throw Error("med use");
        g.player.hp = 100;
        place(0, 3.7);
        b.drop(1);
        b.drop(0);
        for (let i = 8; i <= 15; i++) {
          const t = b.drops.find((d) => d.i === i);
          place(t.g.position.x, t.g.position.z);
          if (!b.interact(t)) throw Error("weapon " + i);
          const n = b.equipped.ammo[0];
          if (b.defs[i].automatic) {
            b.cycle();
            b.shoot();
            if (b.equipped.ammo[0] !== n) throw Error("safety");
            b.cycle();
            b.cycle();
            b.shoot();
            step(30);
            if (b.equipped.ammo[0] !== n - 3) throw Error("burst");
          } else {
            b.shoot();
            step(90);
            if (b.equipped.ammo[0] !== n - 1) throw Error("single");
          }
          result.push(
            b.equipped.gun.getObjectByName("muzzle").position.toArray(),
          );
          if (i !== 15) b.drop();
        }
        return result;
      }),
    );
    await run(() => {
      place(0, 21);
      testGame.campaign.interact();
      step(215);
    });
    await snap("helicopter");
    await run(() => step(307));
    await snap("rope");
    await run(() => step(280));
    await stage(8);
    await run(() => {
      place(96, -80);
      step(4);
    });
    await stage(8);
    await run(() => {
      place(97, -58);
      step(12);
    });
    await stage(9);
    await run(() => {
      testGame.player.yaw = 0;
      testGame.player.pitch = 0.07;
      testGame.binoculars = true;
      step(95);
    });
    await snap("scouting");
    await run(() => step(72));
    await stage(10);
    await run(() => {
      const g = testGame;
      for (const a of g.campaign.guards) g.combat.strike(a, 200);
      step(4);
    });
    await stage(11);
    await run(() => {
      place(97, -82);
      testGame.campaign.interact();
      step(2);
    });
    await stage(12);
    await run(() => {
      place(103, -96);
      testGame.campaign.interact();
      step(2);
    });
    await stage(13);
    await run(() => {
      place(97, -37);
      testGame.campaign.interact();
      step(330);
    });
    await stage(14);
    await run(() => {
      testGame.time = 88;
      step(2);
    });
    await snap("rain");
    assert.deepEqual(errors, []);
    console.log(
      "PASS training, medicine, weapon profiles, solo insertion, recon, destruction and extraction",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
