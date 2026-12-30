import * as T from "three";
import { Player } from "./player.js";
import { World, region } from "./world.js";
import { Combat } from "./combat.js";
import { Sound } from "./audio.js";
import { draw } from "./hud.js";
import { V } from "./rig.js";
import { Lighting } from "./lighting.js";
export class Game {
  constructor(canvas, hud, sim, cfg, audio, save, defs, write) {
    this.cfg = cfg;
    this.write = write;
    this.sound = new Sound(audio);
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.lighting = new Lighting(this.renderer);
    this.hud = hud.getContext("2d");
    this.camera = new T.PerspectiveCamera(61, 1, 0.045, 1000);
    this.scene = new T.Scene();
    this.world = new World(sim, this.scene);
    this.player = new Player(this.world, this.camera, cfg);
    this.checkpoint = new V(...(save.spawn || [0, 0, 0]));
    this.player.p.copy(this.checkpoint);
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
    this.pause(true);
    this.resize();
    this.say(
      region(this.player.p).name +
        "   /   " +
        cfg.keys.inventory.replace("Key", "") +
        " · Inventory   /   " +
        cfg.keys.pause.replace("Key", "") +
        " · Menu",
    );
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
    const c = this.combat;
    this.write({
      time: this.time,
      spawn: this.checkpoint.toArray(),
      ammo: c.ammo,
      index: c.index,
      kills: c.kills,
      drops: c.drops.map(({ i, g }) => ({ i, xyz: g.position.toArray() })),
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
    this.note = s;
    this.noteTime = 3;
  }
  hurt(n) {
    if (this.safe > 0 || this.dead) return;
    const p = this.player;
    p.hp = Math.max(0, p.hp - n);
    this.damage = 1;
    if (p.hp <= 0) {
      this.dead = 3;
      for (const key in this.keys) this.keys[key] = false;
    }
  }
  pause(state) {
    this.paused = state;
    this.keys = Object.fromEntries(
      Object.keys(this.cfg.keys).map((k) => [k, false]),
    );
    if (state && this.clock) this.save();
  }
  action(name, down) {
    if (this.paused || this.dead) return;
    this.keys[name] = down;
    if (!down) return;
    const p = this.player,
      c = this.combat;
    if (name === "jump") p.jump();
    if (name === "shoulder") p.side *= -1;
    if (name === "crouch" || name === "prone") {
      if (!p.change(name === "crouch" ? 1 : 2))
        this.say("Overhead obstruction");
    }
    if (name === "holster") {
      if (c.index >= 0) {
        this.previous = c.index;
        c.select(-1);
      } else c.select(this.previous ?? 0);
    }
    if (name === "reload") c.load();
    if (name === "grenade") c.shoot(5);
    if (name === "fire") c.shoot();
    if (name === "mode" && (c.index === 0 || c.index === 1)) c.mode = !c.mode;
    if (name === "drop") c.drop();
    if (name === "use") c.interact();
    if (name.startsWith("slot")) c.select(Number(name.slice(4)) - 1);
  }
  update(dt) {
    const p = this.player,
      c = this.combat;
    this.clock += dt;
    this.time += dt;
    this.safe -= dt;
    this.noteTime -= dt;
    this.damage = Math.max(0, this.damage - dt * 1.6);
    if (this.dead) {
      p.rig.pose(dt, 0, 0, false, true, false, 0, true);
      if ((this.dead -= dt) <= 0) {
        this.dead = 0;
        p.hp = p.energy = 100;
        p.p.copy(this.checkpoint);
        p.vel.set(0, 0, 0);
        p.grounded = true;
        this.safe = 5;
        this.say("Checkpoint  /  Protected for 5 seconds");
      }
    } else {
      p.step(dt, this.keys, c.index >= 0, (n) => this.hurt(n));
      if (p.speed > 1 && p.grounded && (this.stepTime -= dt) < 0) {
        this.stepTime = 1.8 / p.speed;
        this.sound.play("step");
      }
    }
    c.tick(dt);
    for (const m of this.effects)
      if (m.visible && (m.life -= dt) <= 0) m.visible = false;
    if ((this.autosave += dt) > 12) {
      this.autosave = 0;
      this.save();
    }
  }
  render() {
    this.world.tick(this.player.p, this.time, this.cfg.quality, this.camera);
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
