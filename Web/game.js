import { Campaign } from "./campaign.js";
import { Weather } from "./weather.js";
import { Particles } from "./particles.js";
import { loadModels } from "./models.js";
import { portrait } from "./preview.js";
import { itemWeight } from "./inventory.js";
import * as T from "three";
import { Player } from "./player.js";
import { World } from "./world.js";
import { Combat } from "./combat.js";
import { Sound } from "./audio.js";
import { draw } from "./hud.js";
import { V } from "./rig.js";
import { Lighting } from "./lighting.js";
export class Game {
  static async create(canvas, ...args) {
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    try {
      await loadModels(renderer);
      return new Game(renderer, ...args);
    } catch (error) {
      renderer.dispose();
      throw error;
    }
  }
  constructor(renderer, hud, sim, cfg, audio, save, defs, write) {
    this.cfg = cfg;
    this.write = write;
    this.completed = { ...save.completed };
    if (save.stage >= 7) this.completed.training = true;
    if (save.stage === 14) this.completed[save.story ? "dawn" : "solo"] = true;
    this.sound = new Sound(audio);
    this.sound.setLevels(cfg);
    this.renderer = renderer;
    this.lighting = new Lighting(this.renderer);
    this.hud = hud.getContext("2d");
    this.camera = new T.PerspectiveCamera(61, 1, 0.045, 1000);
    this.scene = new T.Scene();
    this.world = new World(sim, this.scene);
    this.player = new Player(this.world, this.camera, cfg);
    this.checkpoint = new V(...(save.spawn || [0, 0, 0]));
    this.player.p.copy(this.checkpoint);
    this.player.hp = save.hp > 0 ? Math.min(save.hp, 100) : 100;
    this.player.firstPerson = !!save.firstPerson;
    this.keys = {};
    this.fx = new Particles(this.world);
    this.combat = new Combat(this, defs, save);
    this.effects = [];
    this.pool = 0;
    const box = new T.BoxGeometry();
    for (let i = 0; i < 72; i++) {
      const m = new T.Mesh(box, new T.MeshBasicMaterial());
      m.visible = false;
      this.scene.add(m);
      this.effects.push(m);
    }
    this.time = save.time || 0;
    this.clock = 0;
    this.damage =
      this.dead =
      this.frames =
      this.fps =
      this.frameTime =
      this.autosave =
      this.stepTime =
        0;
    this.safe = 4;
    this.campaign = new Campaign(this, save);
    if (save.stage === 7 && save.launch) {
      if (save.launch === "dawn") this.campaign.contextual();
      else this.campaign.interact();
    }
    this.weather = new Weather(this);
    this.pause(true);
    this.resize();
    this.say(
      cfg.lang === "si"
        ? "Tab · බඩු මල්ල    M · සිතියම    V · දසුන"
        : "Tab · Inventory    M · Map    V · View",
    );
  }
  inventoryView() {
    const p = this.player,
      rig = p.rig;
    if (p.busy || this.dead) return;
    const wasFirstPerson = p.firstPerson;
    // Draw one frame from eye level. The inventory never changes the
    // saved perspective or advances the simulation.
    const { position, quaternion } = rig.grip;
    const grip = position.clone(),
      rotation = quaternion.clone();
    try {
      p.firstPerson = true;
      p.follow(0);
      if ([0, 1, 2, 3].includes(this.combat.index) || this.combat.index >= 7) {
        rig.align(p.camera.position.clone().addScaledVector(p.forward, 100));
      }
      this.lighting.render(this.world, this.camera, this.cfg, this.time);
    } finally {
      p.firstPerson = wasFirstPerson;
      p.follow(0);
      position.copy(grip);
      quaternion.copy(rotation);
      rig.solveArms(this.combat.index >= 0, p.stance === 2);
    }
  }
  portrait(item) {
    return portrait(this, item);
  }
  mass(item) {
    return itemWeight(item);
  }
  resize() {
    const { renderer: r, cfg, camera } = this;
    r.setPixelRatio(Math.min(devicePixelRatio, [0.68, 1, 1.5][cfg.quality]));
    r.setSize(innerWidth, innerHeight, false);
    this.lighting.resize(cfg.quality);
    r.shadowMap.enabled = cfg.quality > 0;
    r.shadowMap.type = T.PCFShadowMap;
    this.hud.canvas.width = innerWidth;
    this.hud.canvas.height = innerHeight;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  save() {
    if (this.restarting) return;
    const c = this.combat;
    this.write({
      completed: this.completed,
      time: this.time,
      spawn: this.checkpoint.toArray(),
      slots: c.slots.map((t) =>
        t ? { i: t.i, ammo: t.ammo, mode: t.mode } : null,
      ),
      slot: c.slot,
      mission: c.mission,
      stage: this.campaign?.stage,
      story: this.campaign?.story
        ? {
            ...this.campaign.story,
            guards: this.campaign.guards.map((a) => ({
              hp: a.hp,
              pos: a.p.toArray(),
            })),
          }
        : undefined,
      armory: true,
      meds: c.meds,
      hp: this.player.hp,
      firstPerson: this.player.firstPerson,
      index: c.index,
      kills: c.kills,
      drops: c.drops.map(({ i, g, ammo }) => ({
        i,
        ammo,
        xyz: g.position.toArray(),
      })),
    });
  }
  effect(a, b, color, t, size = 0.016) {
    const m = this.effects[this.pool++ % this.effects.length];
    m.visible = true;
    m.life = t;
    m.position.copy(a).lerp(b, 0.5);
    m.lookAt(b);
    m.scale.set(size, size, a.distanceTo(b));
    m.material.color.setHex(color).multiplyScalar(size > 0.05 ? 8 : 3);
  }
  say(s) {
    const messages = {
      "Empty slot": "හිස් ඉඩක්",
      "Hostile down": "සතුරා බිම වැටී ඇත",
      "Too heavy · Tab": "බර වැඩියි · Tab",
      "Slot occupied · Tab": "ඉඩ නැත · Tab",
      "Objective reached": "මෙහෙයුම සම්පූර්ණයි",
      "Muzzle blocked": "අවියට බාධාවක්",
      "Placement obstructed": "තැබීමට බාධාවක්",
      "Overhead obstruction": "ඉහළ බාධාවක්",
      "Resupplied  /  Checkpoint saved": "සැපයුම් ලබා ගෙන ස්ථානය සුරකින ලදී",
      "Empty  /  Find a supply box": "පතරොම් නැත · සැපයුම් පෙට්ටියක් සොයන්න",
      "Checkpoint  /  Protected for 5 seconds": "තත්පර පහක ආරක්ෂාවක් ඇත",
    };
    this.note = this.cfg?.lang === "si" ? (messages[s] ?? s) : s;
    this.noteTime = 3;
  }
  hurt(n) {
    if (this.safe > 0 || this.dead) return;
    const p = this.player;
    if (this.campaign?.story) this.campaign.story.damage += Math.min(n, p.hp);
    p.hp = Math.max(0, p.hp - n);
    this.damage = 1;
    if (p.hp > 0) this.radio?.call?.("wounded", 5);
    this.fx?.hit(p.p.clone().add(new V(0, 1, 0)), true);
    if (p.hp <= 0) {
      this.dead = 3;
      p.healing = p.vault = null;
      p.swimming = this.binoculars = this.scoped = false;
      this.combat.reload = this.combat.burst = 0;
      this.combat.resetPose();
      p.rig.aid.visible = false;
      p.rig.root.visible = true;
      for (const key in this.keys) this.keys[key] = false;
    }
  }
  pause(state) {
    this.paused = state;
    if (state) this.mapOpen = false;
    this.keys = Object.fromEntries(
      Object.keys(this.cfg.keys).map((k) => [k, false]),
    );
    if (state && this.clock) this.save();
  }
  get currentMission() {
    return this.campaign.stage < 7
      ? "training"
      : this.campaign.story
        ? "dawn"
        : "solo";
  }
  replay(id) {
    if (id !== this.currentMission && !this.completed[id]) return;
    const training = id === "training";
    this.write({
      stage: training ? null : 7,
      mission: training ? 0 : 1,
      spawn: [0, 0, training ? 0 : 21],
      completed: this.completed,
      launch: training ? null : id,
      firstPerson: this.player.firstPerson,
    });
    this.restarting = true;
    try {
      sessionStorage.setItem("ranaReplay" + location.pathname, "1");
    } catch {}
    location.reload();
  }
  restartFlight() {
    // Reload the scene so the previous mission's collapsed structures reset.
    this.campaign.story = undefined;
    this.campaign.stage = 7;
    this.combat.mission = 1;
    this.checkpoint.set(0, 0, 21);
    this.player.hp = 100;
    this.save();
    location.reload();
  }
  action(name, down) {
    if (!down) {
      this.keys[name] = false;
      return;
    }
    if (this.paused || this.dead) return;
    if (
      this.player.busy &&
      ![
        "forward",
        "back",
        "left",
        "right",
        "walk",
        "map",
        "perspective",
        "skip",
      ].includes(name)
    )
      return;
    if (
      name === "leanRight" &&
      !this.campaign?.film &&
      this.campaign?.stage === 14 &&
      this.player.p.distanceTo(new V(0, 0, 21)) < 3
    ) {
      this.restartFlight();
      return;
    }
    if (name === "leanRight" && !this.mapOpen && this.campaign?.contextual()) {
      if ([11, 12].includes(this.campaign.stage)) this.keys.leanRight = true;
      return;
    }
    if (this.campaign?.film === "results") {
      if (name === "reload") {
        this.restartFlight();
        return;
      }
      if (name === "map") {
        this.campaign.finishFilm();
        location.reload();
      }
      if (name === "skip") this.campaign.finishFilm();
      return;
    }
    if (this.campaign?.film) {
      if (down && name === "skip") this.campaign.finishFilm();
      return;
    }
    if (name === "binoculars" && down && !this.mapOpen) {
      this.zoom = 1;
      this.binoculars = !this.binoculars;
      this.keys.fire = false;
      return;
    }
    if (name === "map" && down) {
      this.mapOpen = !this.mapOpen;
      this.keys.fire = this.keys.aim = this.keys.free = false;
      return;
    }
    if (
      this.mapOpen &&
      !["forward", "back", "left", "right", "sprint", "walk"].includes(name)
    )
      return;
    this.keys[name] = down;
    if (!down) return;
    const p = this.player,
      c = this.combat;
    if (name === "perspective") {
      p.firstPerson = !p.firstPerson;
      p.follow(1);
    }
    if (name === "jump" && !c.throwing) p.jump();
    if (name === "shoulder") p.side *= -1;
    if (name === "crouch" || name === "prone") {
      if (!p.change(name === "crouch" ? 1 : (p.stance + 1) % 3))
        this.say("Overhead obstruction");
    }
    if (name === "holster") {
      if (c.index >= 0) {
        this.previous = c.slot;
        c.select(-1);
      } else c.select(this.previous ?? 0);
    }
    if (name === "reload") c.load();
    if (name === "grenade") c.shoot(5);
    if (name === "fire") c.shoot();
    if (name === "mode") c.cycle();
    if (name === "drop") c.drop();
    if (name === "use" && !this.campaign?.interact()) c.interact();
    if (name.startsWith("slot")) c.select(Number(name.slice(4)) - 1);
  }
  update(dt) {
    const p = this.player,
      c = this.combat;
    this.clock += dt;
    this.world.baseTick?.(p.p, this.time, dt);
    this.time += dt;
    this.safe -= dt;
    this.noteTime -= dt;
    this.fx?.tick(dt);
    if (this.campaign?.film) {
      this.campaign.tick(dt);
      return;
    }
    this.damage = Math.max(0, this.damage - dt * 1.6);
    if (this.dead) {
      p.rig.pose(dt, 0, 0, false, true, false, 0, true);
      if ((this.dead -= dt) <= 0) {
        this.dead = 0;
        p.hp = p.energy = 100;
        p.stance = p.aim = p.kick = p.pitch = 0;
        p.height = 1.84;
        p.rig.grip.visible = true;
        p.yaw = p.facing =
          this.campaign?.stage === 0 || this.campaign?.stage === 7
            ? Math.PI
            : 0;
        p.p.copy(this.checkpoint);
        p.vel.set(0, 0, 0);
        p.grounded = true;
        p.rig.pose(1, 0, 0, false, c.index >= 0, false, 0);
        p.follow(1);
        this.safe = 5;
        this.say("Checkpoint  /  Protected for 5 seconds");
      }
    } else {
      const planting =
        this.campaign?.story &&
        [11, 12].includes(this.campaign.stage) &&
        this.campaign.distance < 2.6;
      p.step(
        dt,
        planting ? { ...this.keys, leanRight: false } : this.keys,
        c.index >= 0,
        (n) => this.hurt(n),
      );
      if (p.speed > 1 && p.grounded && (this.stepTime -= dt) < 0) {
        this.stepTime = 1.8 / p.speed;
        this.sound.play("step");
      }
    }
    this.scoped =
      !this.binoculars && p.aim > 0.8 && [8, 9, 10].includes(c.index);
    if (this.binoculars || this.scoped) {
      p.rig.root.visible = false;
      this.camera.position.copy(p.sightPivot || p.p);
      this.camera.fov = (this.scoped ? 13 : 17) / (this.zoom || 1);
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
    }
    c.tick(dt);
    this.campaign?.tick(dt);
    for (const m of this.effects)
      if (m.visible && (m.life -= dt) <= 0) m.visible = false;
    if ((this.autosave += dt) > 12) {
      this.autosave = 0;
      this.save();
    }
  }
  render() {
    this.world.tick(this.player.p, this.time, this.cfg.quality, this.camera);
    this.weather.tick();
    this.lighting.render(this.world, this.camera, this.cfg, this.time);
    draw(this);
  }
  start() {
    let last = performance.now();
    const frame = (now) => {
      const sec = (now - last) / 1000;
      last = now;
      if (!this.paused) {
        this.frames++;
        this.frameTime += sec;
        if (this.frameTime > 0.6) {
          this.fps = Math.round(this.frames / this.frameTime);
          this.frames = this.frameTime = 0;
        }
        let t = Math.min(0.1, sec);
        while (t > 0) {
          const dt = Math.min(t, 1 / 60);
          this.update(dt);
          t -= dt;
        }
        this.render();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
