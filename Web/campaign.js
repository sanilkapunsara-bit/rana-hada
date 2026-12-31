import * as dawn from "./dawn.js";
import * as T from "three";
import { helicopter } from "./models.js";
import { joint, part, V } from "./rig.js";
import { Radio } from "./radio.js";
const phases = [
  ["run", 0, 13, "Sprint through the gate · Shift", "දොරටුව හරහා දුවන්න · Shift"],
  ["run", -5, 13, "Turn through the second gate", "දෙවන දොරටුව හරහා යන්න"],
  ["jump", -5, 8, "Jump the hurdle · Space", "බාධකය උඩින් පනින්න · Space"],
  [
    "crawl",
    -5,
    -1.6,
    "Crawl through the tunnel · Z twice",
    "උමඟ හරහා බඩගාන්න · Z දෙවරක්",
  ],
  [
    "range",
    0,
    0,
    "Stand · Z   /   Return to the firing line",
    "නැගිටින්න · Z   /   වෙඩි පිටියට යන්න",
  ],
  [
    "shoot",
    0.68,
    -13,
    "Aim and hit a range target · RMB + LMB",
    "ඉලක්කයට වෙඩි තබන්න · RMB + LMB",
  ],
  ["reload", 0, 0, "Reload your weapon · R", "අවිය නැවත පුරවන්න · R"],
  ["brief", 0, 21, "Board the helicopter · F", "හෙලිකොප්ටරයට නගින්න · F"],
  ["find", 97, -58, "Locate the camp unseen", "නොපෙනී කඳවුර සොයන්න"],
  [
    "scout",
    97,
    -86,
    "Watch the bunker through binoculars · N",
    "දුරදක්නයෙන් බංකරය බලන්න · N",
  ],
  ["clear", 97, -84, "Clear the bunker patrol", "බංකරයේ මුරකරුවන් පරාජය කරන්න"],
  ["bunker", 97, -82.5, "Bunker · Place C4 with F", "බංකරය · C4 සවි කරන්න · F"],
  [
    "tower",
    103,
    -97,
    "Radio tower · Place C4 with F",
    "ගුවන් විදුලි කුලුන · C4 සවි කරන්න · F",
  ],
  [
    "return",
    97,
    -37,
    "Return to the landing zone · F",
    "ගොඩබැසීමේ ස්ථානයට එන්න · F",
  ],
  [
    "end",
    0,
    0,
    "Mission complete · Free patrol",
    "මෙහෙයුම සාර්ථකයි · නිදහස් මුර සංචාරය",
  ],
];
const step = T.MathUtils.smoothstep;
export class Campaign {
  constructor(g, save) {
    this.g = g;
    g.radio = new Radio(g);
    this.stage = save.stage ?? 0;
    this.story = save.story;
    this.elapsed = 0;
    this.hits = g.combat.rangeHits || 0;
    this.reloads = 0;
    this.progress = 0;
    const w = g.world;
    this.point = (x, z) => new V(x, w.sim.height(x, z), z);
    dawn.props(this);
    this.guards = g.combat.actors.filter(
      (a) => a.guard && a.home.distanceTo(this.point(97, -83)) < 11,
    );
    for (const a of this.guards) a.missionGuard = true;
    this.heli = helicopter();
    g.scene.add(this.heli);
    this.heli.traverse((o) => {
      if (!o.isMesh || /glass|light|rotor|gear/.test(o.name)) return;
      o.material = o.material.clone();
      o.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n float paint=dot(diffuseColor.rgb,vec3(.53,.37,.10)); diffuseColor.rgb=vec3(.17,.204,.136)*pow(paint,.72);",
        );
      };
    });
    this.heli.rotation.y = Math.PI;

    this.rotor = this.heli.getObjectByName("main_rotor");
    this.tail = this.heli.getObjectByName("tail_rotor");
    this.rope = part(g.scene, 0x333226, 0, 0, 0, 0.045, 12, 0.045);
    this.secondRope = this.rope.clone();
    g.scene.add(this.secondRope);
    this.secondRope.visible = false;
    this.rope.visible = false;
    this.heli.position.set(0, 0, 24);
    this.heli.rotation.y = Math.PI;
    this.heli.visible = this.stage < 8 || this.stage >= 13;
    this.solids = [[], []];
    this.sites = [
      [97, -86],
      [103, -98],
    ].map(([x, z]) => {
      const root = joint(w.scene);
      root.position.copy(this.point(x, z));
      return root;
    });
    const block = (i, x, y, z, width, height, depth, color = 0x626257) => {
      const root = this.sites[i],
        p = root.position;
      part(root, color, x, y, z, width, height, depth);
      this.solids[i].push(
        w.add(p.x + x, p.y + y, p.z + z, width, height, depth),
      );
    };
    block(0, 0, 2.55, 0, 8, 0.65, 5.9);
    block(0, 0, 0.87, -2.4, 7.5, 3, 0.45);
    for (const s of [-1, 1]) {
      block(0, s * 3.45, 0.87, 0, 0.45, 3, 5);
      block(0, s * 2.15, 0.37, 2.42, 2.3, 2, 0.48);
      block(0, s * 2.15, 2.05, 2.42, 2.3, 0.57, 0.48);
      for (const z of [-1, 1]) block(1, s, 0.5, z, 0.17, 2.4, 0.17, 0x514738);
    }
    for (let j = 0; j < 9; j++) {
      for (const s of [-1, 1]) {
        part(
          this.sites[1],
          j % 2 ? 0xca5236 : 0xd3c7ab,
          s,
          1 + j * 1.55,
          0,
          0.14,
          1.63,
          0.14,
        );
        part(
          this.sites[1],
          0x444942,
          0,
          1 + j * 1.55,
          0,
          0.07,
          2.52,
          0.07,
        ).rotation.z = s * 0.9;
      }
      part(this.sites[1], 0x55534b, 0, 1.72 + j * 1.55, 0, 2.25, 0.095, 0.18);
    }
    part(
      this.sites[1],
      0xb0aaa1,
      0,
      11.4,
      0.31,
      1.7,
      1.7,
      0.37,
      new T.SphereGeometry(0.5, 18, 12),
    );
    part(this.sites[1], 0xb42110, 0, 14.25, 0, 0.27, 0.43, 0.27);
    const bulb = new T.Mesh(
      new T.SphereGeometry(0.16, 8, 6),
      new T.MeshBasicMaterial({ color: 0xff4422 }),
    );
    bulb.position.y = 14.55;
    this.sites[1].add(bulb);
    this.beacon = bulb;
    this.charge = part(this.sites[0], 0x222b21, 0, 1, 2.67, 0.38, 0.26, 0.15);
    this.charge.visible = this.stage === 12;
    if (this.stage >= 13) this.destroy(false);
    for (const x of [0, -5])
      for (const s of [-1, 1]) {
        part(w.scene, 0xeac34a, x + s * 1.35, 0.9, 13, 0.092, 1.8, 0.092);
        part(w.scene, 0xe46e22, x + s * 1.35, 1.58, 13, 0.28, 0.27, 0.28);
      }
    part(w.scene, 0xbb7433, -5, 0.37, 8, 2.8, 0.17, 0.22);
    w.add(-5, 0.24, 8, 2.8, 0.49, 0.22);
    for (const s of [-1, 1])
      part(w.scene, 0x454437, -5 + s * 1.22, 0.23, 8, 0.14, 0.46, 0.3);
    if (this.stage === 7) this.story = undefined;
    if (this.story && this.stage >= 8) {
      if (this.stage < 14) {
        this.setPlayer(...(this.story.spawn || [97, -37]));
        this.assemble();
        if (this.stage === 13) this.heli.position.copy(this.point(97, -34));
        this.guards.forEach((a, i) => {
          const state = this.story.guards?.[i];
          if (state) {
            a.hp = state.hp;
            a.p.fromArray(state.pos);
            a.gun.visible = a.hp > 0;
          }
        });
      } else if (!this.story.done) this.film = "results";
    } else if (this.solo) {
      this.setPlayer(save.spawn?.[0] ?? 97, save.spawn?.[2] ?? -37);
      for (const a of g.combat.friends) a.rig.root.visible = false;
      if (this.stage >= 11)
        for (const a of this.guards) {
          a.hp = 0;
          a.gun.visible = false;
        }
      if (this.stage === 13) this.heli.position.copy(this.point(97, -34));
    } else if (save.stage == null) {
      this.setPlayer(0, 0);
      this.film = "intro";
      g.radio.say("welcome");
    }
    if (this.stage === 0) {
      g.player.yaw = Math.PI;
      g.player.rig.root.rotation.y = -Math.PI;
      this.formUp();
    }
    if (!this.film) g.radio.say(phases[this.stage][0]);
  }
  formUp() {
    this.g.combat.friends.forEach((a, i) => {
      a.p.copy(this.point([3.3, -3.3, 0.8][i], [-2.5, -2.5, -5.3][i]));
      a.cover = null;
      a.path = [];
      a.rig.root.rotation.y = -Math.PI;
    });
  }
  assemble() {
    this.g.combat.friends.forEach((a, i) => {
      a.p.copy(this.point(94 + i * 3, -33));
      a.cover = null;
      a.path = [];
      a.rig.root.visible = true;
    });
  }
  get stealth() {
    return this.story && this.stage >= 8 && this.stage <= 10 && !this.detected;
  }
  get solo() {
    if (this.story) return false;
    return this.stage >= 8 && this.stage < 14;
  }
  get target() {
    if (this.story && dawn.objective(this))
      return this.point(...dawn.objective(this));
    return this.point(...phases[this.stage].slice(1, 3));
  }
  get label() {
    const si = this.g.cfg.lang === "si";
    if (this.stage === 14 && this.g.player.p.distanceTo(new V(0, 0, 21)) < 3)
      return si ? "E  නැවත මෙහෙයුමට" : "E  Return to mission selection";
    if (this.stage === 7)
      return si
        ? "E  නිහඬ උදාව  /  F  තනි මෙහෙයුම"
        : "E  Silent Dawn · Squad    /    F  Silent Canopy · Solo";
    if (this.story && dawn.objective(this))
      return dawn.objective(this)[si ? 3 : 2];
    return phases[this.stage][this.g.cfg.lang === "si" ? 4 : 3];
  }
  get distance() {
    return this.g.player.p.distanceTo(this.target);
  }
  setPlayer(x, z) {
    const g = this.g,
      p = g.player;
    p.p.copy(this.point(x, z));
    p.vel.set(0, 0, 0);
    p.yaw = x === 0 && z === 0 ? Math.PI : 0;
    p.pitch = 0;
    p.rig.root.rotation.y = -p.yaw;
    p.stance = 0;
    p.height = 1.84;
    p.grounded = true;
    p.aim = 0;
    p.follow(1);
    g.checkpoint.copy(p.p);
  }
  go(n) {
    this.stage = n;
    this.progress = 0;
    this.elapsed = 0;
    const g = this.g;
    if (n === 7) g.completed.training = true;
    if (n === 14) g.completed[this.story ? "dawn" : "solo"] = true;
    const training = [
      [0, 0],
      [0, 13],
      [-5, 11],
      [-5, 5],
      [-5, -2],
      [0, 0],
      [0, 0],
      [0, 19],
    ];
    if (training[n]) g.checkpoint.copy(this.point(...training[n]));
    if (n >= 8 && n <= 13) {
      const spawn = {
        8: [97, -37],
        9: [97, -58],
        10: [97, -58],
        11: [85, -90.5],
        12: [97, -81],
        13: [103, -95],
      }[n];
      if (this.story) this.story.spawn = spawn;
      g.checkpoint.copy(this.point(...spawn));
    }
    if (n === 5) this.hits = g.combat.rangeHits || 0;
    if (n === 6) this.reloads = g.combat.reloads || 0;
    if (n === 8) g.binoculars = false;
    if (n === 10) {
      g.binoculars = false;
    }
    if (n === 12) this.charge.visible = true;
    if (n === 13) {
      this.heli.visible = true;
      this.heli.position.copy(this.point(97, -34));
    }
    if (n === 14) g.combat.mission = 2;
    g.radio.say(phases[n][0]);
    g.save();
  }
  destroy(effects) {
    for (let i = 0; i < 2; i++) {
      const site = this.sites[i];
      site.visible = !!effects;
      for (const b of this.solids[i]) this.g.world.remove(b);
      if (effects)
        this.g.fx.hit(site.position.clone().add(new V(0, 1, 0)), false, true);
      for (let k = 0; k < 12; k++)
        part(
          this.g.scene,
          0x46443e,
          site.position.x + Math.sin(k * 4) * 2,
          site.position.y + 0.12,
          site.position.z + Math.cos(k * 2) * 1.5,
          0.72,
          0.34,
          0.83,
        ).rotation.y = k;
    }
    if (effects) {
      this.collapse = 0.001;
      this.g.sound.play("boom");
      this.flash = new T.PointLight(0xffad61, 180, 19);
      this.flash.position.copy(this.sites[1].position).add(new V(0, 2, 0));
      this.g.scene.add(this.flash);
    }
  }
  contextual() {
    if (this.film === "flight" && this.story && this.elapsed >= 7) {
      this.rappel = true;
      return true;
    }
    return !this.film && dawn.context(this);
  }
  interact() {
    if (this.story && [11, 12].includes(this.stage)) return false;
    if (this.distance > 2.6) return false;
    const g = this.g;
    if (this.stage === 7 || this.stage === 13) {
      this.film = this.stage === 7 ? "flight" : "outro";
      this.elapsed = 0;
      this.cue = 0;
      this.rappel = false;
      g.binoculars = false;
      for (const k in g.keys) g.keys[k] = false;
      g.radio.say(this.stage === 7 ? "takeoff" : "rescue");
      return true;
    }
    if (this.stage === 11) {
      this.go(12);
      return true;
    }
    if (this.stage === 12) {
      this.destroy(true);
      this.go(13);
      return true;
    }
    return false;
  }
  finishFilm() {
    const g = this.g,
      film = this.film;
    this.film = null;
    this.elapsed = 0;
    this.rope.visible = this.secondRope.visible = false;
    g.camera.fov = 56;
    g.player.rig.root.visible = true;
    if (film === "results") {
      this.story.done = true;
      g.save();
      return;
    }
    if (film === "evidence") {
      g.player.follow(1);
      this.go(11);
      return;
    }
    if (film === "flight") {
      this.heli.visible = false;
      this.setPlayer(97, -37);
      g.time = 8;
      if (this.story) this.assemble();
      else g.combat.friends.forEach((a) => (a.rig.root.visible = false));
      this.go(8);
      g.radio.say("land");
    } else if (film === "outro") {
      this.setPlayer(0, 0);
      this.heli.position.set(0, 0, 24);
      this.formUp();
      for (const a of g.combat.friends) a.rig.root.visible = true;
      this.go(14);
      if (this.story) this.film = "results";
    } else {
      g.player.yaw = Math.PI;
      g.player.rig.root.rotation.y = -Math.PI;
      g.player.follow(1);
      this.go(0);
    }
  }
  movie() {
    const g = this.g,
      c = g.camera,
      t = this.elapsed,
      h = this.heli,
      focus = new V();
    c.fov = 46;
    c.updateProjectionMatrix();
    if (this.film === "results") return;
    if (this.film === "evidence") {
      const pt = this.point(85, -92);
      focus.copy(pt).y += 0.95;
      c.position.copy(pt).add(new V(0.39, 1.75, 1.1 - t * 0.04));
      g.player.rig.root.visible = false;
      if (t >= 9) this.finishFilm();
    } else if (this.film === "intro") {
      c.position.set(15 - t * 2.1, 9 - t * 0.72, 28 - t * 3.3);
      focus.set(-1, 1, -4);
      if (t >= 6) this.finishFilm();
    } else if (this.film === "flight") {
      const k = step(t, 0, 7),
        height = this.point(97, -37).y;
      h.position.set(
        96 * k,
        13 * step(t, 0, 3) + height * k + Math.sin(t) * 0.12,
        24 - 61 * k,
      );
      if (t < 7 || (this.story && !this.rappel)) {
        g.player.rig.root.visible = false;
        g.combat.friends.forEach((a) => (a.rig.root.visible = false));
        focus.copy(h.position);
        focus.y += 1;
        c.position.copy(focus).add(new V(12 - t, 3.5, 14));
      } else {
        if (!this.cue) {
          this.cue = 1;
          g.radio.say("rope");
        }
        this.rope.visible = true;
        this.rope.position.set(97.5, height + 7, -37);
        this.rope.scale.y = 14;
        this.secondRope.visible = true;
        this.secondRope.scale.y = 14;
        this.secondRope.position.set(94.5, height + 7, -37);
        for (const [i, a] of [g.player, ...g.combat.friends].entries()) {
          a.rig.root.visible = true;
          const u = step(t, 7 + (i >> 1) * 1.95, 10.35 + (i >> 1) * 1.95);
          a.rig.root.visible = u > 0;
          a.rig.root.rotation.y = 0;
          a.p.set(
            (i % 2 ? 94.5 : 97.5) - 0.2,
            height + 12 * (1 - u),
            -36.74 + step(u, 0.89, 1) * 1.6,
          );
          a.rig.pose(1 / 60, 0, 1, false, true, u < 1, 0);
          if (u < 1) {
            a.rig.arms[1].arm.rotation.set(2.78, 0, 0);
            a.rig.arms[1].fore.rotation.set(-0.46, 0, 0);
            a.rig.grip.rotation.set(-0.89, 0.33, 0.41);
          }
        }
        focus.set(96, height + 9 - (t - 7) * 0.82, -37);
        c.position.copy(focus).add(new V(10, 1.5, 17));
        if (t >= 13) this.finishFilm();
      }
    } else {
      h.position.y = this.point(97, -34).y + step(t, 0, 5) * 12;
      h.position.z = -34 - t * t * 0.76;
      for (const a of g.combat.friends) a.rig.root.visible = false;
      focus.copy(h.position);
      c.position.set(87, 6, -21);
      g.player.rig.root.visible = false;
      if (t >= (this.story ? 12 : 5)) this.finishFilm();
    }
    if (this.film) c.lookAt(focus);
  }
  tick(dt) {
    const g = this.g,
      p = g.player,
      b = g.combat;
    if (this.collapse) {
      this.collapse += dt;
      const t = step(this.collapse, 0, 1.88);
      this.sites[1].rotation.z = t * t * 1.59;
      this.sites[0].scale.y = Math.max(0.01, 1 - 2 * t);
      if (this.collapse > 1.88) {
        for (const root of this.sites) root.visible = false;
        this.g.fx.hit(
          this.sites[1].position.clone().add(new V(-9, 0.4, 0)),
          false,
          true,
        );
        this.collapse = 0;
      }
    }
    if (this.flash) {
      this.flash.intensity *= Math.exp(-dt * 10);
      if (this.flash.intensity < 1) {
        this.flash.removeFromParent();
        this.flash = null;
      }
    }
    this.beacon.visible = Math.sin(g.time * 4) > 0.23;
    this.elapsed += dt;
    if (this.story && this.film === "flight" && !this.rappel)
      this.elapsed = Math.min(7, this.elapsed);
    g.radio.remaining -= dt;
    if (this.film) {
      if (this.rotor) this.rotor.rotation.y += dt * 22;
      if (this.tail) this.tail.rotation.x += dt * 37;
      this.movie();
      return;
    }
    if (g.dead) return;
    if (
      this.stage < 8 &&
      !this.called &&
      g.clock > 5.1 &&
      g.radio.remaining <= 0
    ) {
      this.called = true;
      g.radio.say("follow", false);
    }
    if (this.stage === 8 && this.elapsed >= 4 && this.elapsed - dt < 4)
      g.radio.say("find");
    if (
      this.stage === 6 &&
      (b.reloads || 0) === this.reloads &&
      b.equipped &&
      b.equipped.ammo[0] === b.defs[b.index].capacity &&
      this.elapsed > 6
    )
      this.go(5);
    if (this.story && this.stage >= 8 && this.stage < 14) {
      dawn.advance(this, dt);
      return;
    }
    const d = this.distance;
    switch (this.stage) {
      case 0:
        if (d < 1.8 && p.sprinting) this.go(1);
        break;
      case 1:
        if (d < 1.8) this.go(2);
        break;
      case 2:
        if (d < 1.75 && !p.grounded && p.p.y > 0.42) this.go(3);
        break;
      case 3:
        if (
          Math.abs(p.p.x + 5) < 0.8 &&
          p.stance === 2 &&
          p.p.z < 2.5 &&
          p.p.z > 0
        )
          this.crawling = true;
        if (this.crawling && d < 1.1 && p.stance === 2) this.go(4);
        break;
      case 4:
        if (!p.stance && d < 2) this.go(5);
        break;
      case 5:
        if ((b.rangeHits || 0) > this.hits) this.go(6);
        break;
      case 6:
        if ((b.reloads || 0) > this.reloads) this.go(7);
        break;
      case 8:
      case 9: {
        if (this.guards.some((a) => a.sees || a.hp < 100 || a.alert > 0)) {
          this.setPlayer(97, -37);
          for (const a of this.guards) {
            a.p.copy(a.home);
            a.hp = 100;
            a.alert = 0;
            a.sees = false;
            a.gun.visible = true;
            a.path = [];
          }
          this.go(8);
          g.radio.say("fail");
          break;
        }
        if (this.stage === 8 && d < 4.5) this.go(9);
        if (this.stage === 9) {
          const aim = this.target.add(new V(0, 1.6, 0)).sub(g.camera.position);
          const len = aim.length();
          aim.normalize();
          const watching =
            g.binoculars &&
            aim.dot(p.forward) > 0.985 &&
            g.world.trace(g.camera.position, aim, len).d > len - 4;
          this.progress = watching ? this.progress + dt : 0;
          if (this.progress > 2.4) this.go(10);
        }
        break;
      }
      case 10:
        if (this.elapsed >= 5 && this.elapsed - dt < 5)
          g.radio.say("chat", false);
        if (this.elapsed >= 10.1 && this.elapsed - dt < 10.1)
          g.radio.say("reply", false);
        if (this.guards.every((a) => a.hp <= 0)) this.go(11);
        break;
    }
  }
  draw(c, W, H) {
    const g = this.g,
      si = g.cfg.lang === "si",
      r = g.radio;
    c.save();
    c.shadowColor = "#000";
    c.shadowBlur = 3;
    const label = (
      str,
      x,
      y,
      size = 14,
      color = "#fff",
      align = "center",
      max = W * 0.87,
    ) => {
      c.textAlign = align;
      c.font = size + "px Barlow,Sinhala";
      c.fillStyle = color;
      c.fillText(str, x, y, max);
    };
    if (this.film) {
      c.fillStyle = "#060806";
      c.fillRect(0, 0, W, 46);
      c.fillRect(0, H - 48, W, 48);
      label(
        this.film === "intro"
          ? "ගැමුණු  /  GAMUNU"
          : this.film === "flight"
            ? this.story
              ? "SILENT DAWN    /    SECTOR 07    /    05:30"
              : "මෙහෙයුම  01  /  05:30"
            : "ආපසු ගමන",
        24,
        30,
        18,
        "#f7d285",
        "left",
      );
      label(
        (si ? "මඟ හරින්න" : "SKIP") + "   " + g.cfg.keys.skip,
        W - 24,
        29,
        13,
        "#ddd",
        "right",
      );
    } else {
      if (g.binoculars || g.scoped) {
        if (g.scoped) {
          c.beginPath();
          c.rect(0, 0, W, H);
          c.arc(W / 2, H / 2, H * 0.427, 0, Math.PI * 2);
          c.fillStyle = "#020301";
          c.fill("evenodd");
          const rim = c.createRadialGradient(
            W / 2,
            H / 2,
            H * 0.31,
            W / 2,
            H / 2,
            H * 0.427,
          );
          rim.addColorStop(0, "#06101100");
          rim.addColorStop(0.8, "#06101155");
          rim.addColorStop(1, "#020504fa");
          c.fillStyle = rim;
          c.beginPath();
          c.arc(W / 2, H / 2, H * 0.428, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#455348";
          c.lineWidth = 4;
          c.stroke();
          c.fillStyle = "#171513";
          c.fillRect(W / 2 - H * 0.43, H / 2, H * 0.86, 1);
          c.fillRect(W / 2, H / 2 - H * 0.43, 1, H * 0.86);
          for (let i = -7; i <= 7; i++)
            if (i) c.fillRect(W / 2 - 4, H / 2 + i * 17, 9, 1.5);
        } else {
          c.beginPath();
          c.rect(0, 0, W, H);
          c.ellipse(W / 2, H / 2, H * 0.59, H * 0.405, 0, 0, Math.PI * 2);
          c.fillStyle = "#050704f5";
          c.fill("evenodd");
          c.strokeStyle = "#222";
          c.strokeRect(W / 2 - 30, H / 2, 60, 0.65);
        }
      }
      if (g.binoculars || g.scoped) {
        const ray = new T.Ray(g.camera.position, g.player.forward),
          v = new V();
        let dist = g.world.trace(g.camera.position, g.player.forward, 500).d,
          unit = false;
        for (const a of g.combat.actors)
          if (
            a.guard &&
            a.hp > 0 &&
            a.rig.root.visible &&
            ray.intersectBox(a.bounds(), v) &&
            v.distanceTo(g.camera.position) < dist
          ) {
            dist = v.distanceTo(g.camera.position);
            unit = true;
          }
        label(
          (unit && g.binoculars ? (si ? "සතුරා   " : "HOSTILE   ") : "") +
            Math.round(dist) +
            " m    /    " +
            (g.zoom || 1).toFixed(2) +
            "×",
          W / 2,
          H * 0.74,
          15,
          "#f3e6bd",
        );
      }
      const dest = this.target.add(new V(0, 1.7, 0)),
        delta = dest.clone().sub(g.player.p);
      const angle = Math.atan2(delta.x, -delta.z) - g.player.yaw;
      const bearing = Math.atan2(Math.sin(angle), Math.cos(angle));
      if (this.stage < 14 && this.stage !== 6) {
        dest.project(g.camera);
        const x =
          dest.z > 1 || dest.z < -1
            ? bearing > 0
              ? W - 34
              : 34
            : T.MathUtils.clamp(((dest.x + 1) * W) / 2, 34, W - 34);
        const y =
          dest.z > 1
            ? H / 2
            : T.MathUtils.clamp(((1 - dest.y) * H) / 2 - 26, 115, H - 98);
        label(
          dest.z > 1 ? (bearing > 0 ? "❯" : "❮") : "◇",
          x,
          y,
          24,
          "#ffce64",
        );
        label(Math.round(this.distance) + " m", x, y + 17, 14, "#ffe397");
      }
      c.fillStyle = "#0f1619b0";

      label(
        this.stage < 8
          ? si
            ? "ගැමුණු  /  පුහුණුව"
            : "GAMUNU   /   TRAINING"
          : this.story
            ? "01    /    " + (si ? "නිහඬ උදාව" : "SILENT DAWN")
            : "01    /    " + (si ? "නිහඬ සෙවණැලි" : "SILENT CANOPY"),
        W / 2,
        29,
        13,
        "#fff",
      );
      label(this.label, W / 2, 44, 13, "#fff", "center", 378);
      if (this.progress) {
        c.fillStyle = "#ffcc65";
        c.fillRect(W / 2 - 196, 57, (392 * this.progress) / 2.4, 3);
      }
      if (this.stage === 0 || this.stage === 1) {
        label(
          si
            ? "ආයුධ  ·  ගේට්ටුව දෙසට මීටර් 4   /   Tab   බඩු මල්ල"
            : "Weapons 4 m toward the gate   /   Tab   Inventory   /   Z   Stance   /   Q E   Lean",
          W / 2,
          81,
        );
      }
      if (this.stage === 5 || this.stage === 6) {
        const hints = si
          ? [
              "1 / 2   රයිෆල්     3   පිහිය     4   විදිනය",
              "C   ආරක්ෂිත · තනි · තුනක් · ස්වයංක්‍රීය",
              "R   පුරවන්න     G   අත් බෝම්බය     H   අවිය තබන්න",
              "X   බිම තබන්න     F   ගන්න     V   දසුන     Tab   බඩු මල්ල",
            ]
          : [
              "1 / 2   Rifles & pistol     3   Knife     4   Launcher",
              "C   Safety · Single · Three-round burst · Auto",
              "R   Reload     G   Throw grenade     H   Holster",
              "X   Drop     F   Pick up     V   View     Tab   Inventory",
            ];
        label(hints[Math.floor(this.elapsed / 4) % 4], W / 2, 81);
      }
    }
    if (r.remaining > 0) {
      const y = this.film ? H - 17 : g.binoculars ? H - 39 : H - 184;
      c.fillStyle = "#080c0bc9";

      label(r.who + "  ·  " + r.text, W / 2, y, 12, "#fff", "center", W * 0.65);
    }
    dawn.overlay(this, label, W, H, si);
    c.restore();
  }
}
