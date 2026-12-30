import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const softBox = new RoundedBoxGeometry(1, 1, 1, 2, 0.11);
const barrel = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2);
import * as T from "three";
import { joint, part, V } from "./rig.js";
import { Actor } from "./ai.js";
import { bases } from "./world.js";
const up = new V(0, 1, 0);
function model(parent, i) {
  const g = joint(parent),
    metal = 0x262822,
    wood = i === 0 ? 0x70432b : i === 1 ? 0x63422b : 0x49503c;
  if (i === 5) {
    part(
      g,
      0x58593b,
      0,
      0,
      0,
      0.13,
      0.18,
      0.13,
      new T.SphereGeometry(0.5, 8, 6),
    );
    part(g, metal, 0, 0.097, 0, 0.065, 0.05, 0.061);
  } else if (i === 4) {
    part(g, 0x555e36, 0, 0, 0, 0.32, 0.16, 0.09);
    for (let s of [-1, 1])
      part(g, metal, s * 0.103, -0.12, 0, 0.02, 0.12, 0.018);
  } else if (i === 3) {
    const tube = new T.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI * 0.5);
    part(g, metal, 0, 0, -0.08, 0.118, 0.118, 1.17, tube);
    part(g, wood, 0, 0, -0.08, 0.141, 0.141, 0.5, tube);
    part(
      g,
      0x67703e,
      0,
      0,
      -0.74,
      0.175,
      0.175,
      0.43,
      new T.SphereGeometry(0.5, 9, 7),
    );
  } else {
    part(g, metal, 0, 0, -0.16, 0.072, 0.097, 0.419, softBox);
    part(g, wood, 0, -0.02, 0.176, 0.063, 0.112, 0.29, softBox);
    part(g, metal, 0, -0.09, -0.035, 0.067, 0.162, 0.065).rotation.x = -0.21;
    part(g, wood, 0, 0, -0.485, 0.067, 0.078, 0.284, softBox);
    part(
      g,
      metal,
      0,
      0.019,
      -0.675,
      0.036,
      0.039,
      i === 2 ? 0.78 : 0.4,
      barrel,
    );

    part(g, metal, 0, 0.047, -0.29, 0.047, 0.036, 0.153, softBox);
    part(g, metal, 0, 0.038, -0.494, 0.042, 0.041, 0.263, barrel);
    for (const z of [-0.37, -0.59, -0.625])
      part(g, metal, 0, 0.01, z, 0.078, 0.102, 0.021, softBox);
    for (let j = 0; j < 5; j++)
      part(
        g,
        metal,
        0,
        0.022,
        -0.406 - j * 0.036,
        0.069,
        0.014,
        0.013,
        softBox,
      );
    part(g, metal, 0, 0.054, -0.78, 0.024, 0.09, 0.029, softBox);
    part(
      g,
      metal,
      0,
      0.105,
      -0.78,
      0.038,
      0.038,
      0.023,
      new T.TorusGeometry(0.48, 0.092, 6, 16),
    );
    part(g, metal, 0, 0.02, -0.856, 0.046, 0.046, 0.064, barrel);
    part(g, metal, 0, 0.041, -0.11, 0.058, 0.047, 0.238, barrel);
    part(g, 0x404338, 0.046, 0.012, -0.165, 0.047, 0.018, 0.028, softBox);
    for (let side of [-1, 1])
      part(g, metal, 0.021 * side, 0.076, -0.241, 0.01, 0.024, 0.026, softBox);

    part(
      g,
      i === 2 ? wood : metal,
      0,
      -0.128,
      -0.278,
      i === 2 ? 0.214 : 0.073,
      0.201,
      0.121,
    ).rotation.x = 0.22;
    if (i === 1) part(g, metal, 0, 0.09, -0.21, 0.062, 0.094, 0.151);
  }
  return g;
}
export class Combat {
  constructor(game, defs, save) {
    Object.assign(this, {
      game,
      defs,
      w: game.world,
      p: game.player,
      index: 0,
      mode: true,
      reload: 0,
      cd: 0,
      hit: 0,
      projectiles: [],
      drops: [],
      actors: [],
      kits: [],
      kills: save.kills || 0,
    });
    this.ammo = defs.map((d, i) => save.ammo?.[i] || [d.capacity, d.reserve]);
    this.guns = defs.map((d, i) => model(this.p.rig.grip, i));
    this.select(save.index ?? 0);
    for (const data of [
      [0.68, -13, "static"],
      [-4, -19, "static"],
      [4, -24, "slider"],
      [3, -44],
      [-6, -51],
      [24, -36],
    ])
      this.actors.push(new Actor(this.w, ...data));
    for (const [x, z] of bases.slice(1))
      for (const a of [-4, 5]) this.actors.push(new Actor(this.w, x + a, z));
    for (const [x, z] of bases) {
      let g = joint(
        this.w.scene,
        x + 2.6,
        this.w.sim.height(x + 2.6, z - 2) + 0.24,
        z - 2,
      );
      part(g, 0x465333, 0, 0, 0, 0.74, 0.48, 0.55, softBox);
      part(g, 0x343b2b, 0, 0.135, 0, 0.756, 0.035, 0.565, softBox);
      part(g, 0x556043, 0, 0.196, 0, 0.752, 0.102, 0.567, softBox);
      for (const side of [-1, 1]) {
        part(
          g,
          0x292b23,
          side * 0.235,
          0.128,
          0.285,
          0.063,
          0.11,
          0.03,
          softBox,
        );
        part(g, 0x828069, side * 0.235, 0.117, 0.302, 0.041, 0.036, 0.008);
        part(g, 0x33392a, side * 0.293, -0.058, 0, 0.045, 0.33, 0.565, softBox);
      }
      for (const s of [-1, 1]) {
        part(g, 0xeeeece, 0, 0, 0.281, 0.31, 0.083, 0.02);
        part(g, 0xeeeece, 0, 0, 0.282, 0.083, 0.31, 0.02);
      }
      this.kits.push(g);
    }
    for (const item of save.drops || []) this.drop(item.i, new V(...item.xyz));
  }
  select(i) {
    if (i >= 0 && this.drops.some((t) => t.i === i))
      return this.game.say("Weapon dropped · retrieve it with Interact");
    this.index = i;
    this.reload = 0;
    this.guns.forEach((g, j) => {
      g.visible = j === i;
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
    });
  }
  drop(i = this.index, pos) {
    if (i < 0) return;
    const g = this.guns[i].clone();
    g.visible = true;
    this.w.scene.add(g);
    if (pos) g.position.copy(pos);
    else {
      g.position.copy(this.p.p);
      g.position.y += 0.26;
      this.select(-1);
    }
    g.rotation.y = 1.35;
    this.drops.push({ i, g });
  }
  interact() {
    const t = this.nearest;
    if (!t) return;
    if (this.kits.includes(t)) {
      this.p.hp = 100;
      this.ammo = this.defs.map((d) => [d.capacity, d.reserve]);
      this.game.checkpoint.copy(this.p.p);
      this.game.checkpoint.y = this.w.sim.height(this.p.p.x, this.p.p.z);
      this.game.save();
      this.game.say("Resupplied  /  Checkpoint saved");
    } else {
      this.drops.splice(this.drops.indexOf(t), 1);
      this.select(t.i);
      t.g.removeFromParent();
    }
  }
  load() {
    const d = this.defs[this.index],
      a = this.ammo[this.index];
    if (d && a[0] < d.capacity && a[1] > 0 && !this.reload) {
      this.reload = d.reload;
      this.game.sound.play("reload");
    }
  }
  strike(actor, damage) {
    if (actor.hurt(damage) && actor.guard) {
      this.kills++;
      this.game.say("Hostile down");
    }
    this.hit = 0.16;
    this.game.sound.play("hit");
  }
  blast(point, i) {
    const d = this.defs[i];
    this.game.sound.play("boom", Math.min(1, 16 / point.distanceTo(this.p.p)));
    for (let n = 0; n < 20; n++) {
      const end = point
        .clone()
        .add(
          new V(
            Math.random() - 0.5,
            Math.random(),
            Math.random() - 0.5,
          ).multiplyScalar(4),
        );
      this.game.effect(
        point,
        end,
        n % 2 ? 0xff8421 : 0xffdf7a,
        0.26 + Math.random() * 0.32,
        0.12 + Math.random() * 0.28,
      );
    }
    for (const a of [...this.actors, this.p]) {
      let v = a.p.clone().addScaledVector(up, 0.89).sub(point),
        dist = v.length();
      if (
        a.hp <= 0 ||
        dist > d.range ||
        this.w.trace(point, v.normalize(), dist).d < dist - 0.2
      )
        continue;
      const amount = d.damage * (1 - (0.68 * dist) / d.range);
      if (a === this.p) this.game.hurt(amount);
      else this.strike(a, amount);
    }
  }
  shoot(i = this.index) {
    if (
      this.drops.some((t) => t.i === i) ||
      i < 0 ||
      this.cd > 0 ||
      this.reload ||
      this.game.keys.free ||
      this.p.hp <= 0
    )
      return;
    const d = this.defs[i],
      ammo = this.ammo[i],
      p = this.p;
    if (!ammo[0]) {
      this.cd = 0.35;
      this.game.sound.play("empty");
      if (ammo[1]) this.load();
      else this.game.say("Empty  /  Find a supply box");
      return;
    }
    const view = p.camera.position,
      dir = p.forward.clone();
    const spread = d.spread * (1 + p.speed * 0.26) * (1 - p.aim * 0.82);
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.normalize();
    // First determine the object under the reticle. A separate path from
    // the muzzle tests near cover that does not occlude the camera.
    const aim = this.w.trace(view, dir, d.range > 20 ? d.range : 170).point;
    const sight = new T.Ray(view, dir),
      intersection = new V();
    for (const a of this.actors)
      if (
        a.hp > 0 &&
        sight.intersectBox(a.bounds(), intersection) &&
        intersection.distanceToSquared(view) < aim.distanceToSquared(view)
      )
        aim.copy(intersection);

    const shoulder = p.p.clone().addScaledVector(up, p.height * 0.71);
    const start = shoulder.clone().addScaledVector(p.forward, 0.72);
    start.x += Math.cos(p.yaw) * 0.18;
    start.z += Math.sin(p.yaw) * 0.18;
    const v = start.clone().sub(shoulder),
      len = v.length();
    const obstruction = this.w.trace(shoulder, v.normalize(), len, 0.055);
    if (i === 4) {
      start
        .copy(p.p)
        .addScaledVector(new V(p.forward.x, 0, p.forward.z).normalize(), 1.35);
      start.y = this.w.sim.height(start.x, start.z) + 0.193;
      if (
        !p.grounded ||
        this.w.blocked(start, 0.3) ||
        obstruction.d < len ||
        this.w.trace(
          p.p.clone().addScaledVector(up, 0.22),
          new V(p.forward.x, 0, p.forward.z).normalize(),
          1.35,
        ).d < 1.35
      )
        return this.game.say("Placement obstructed");
    } else if (obstruction.d < len) {
      start.copy(shoulder);
      aim.copy(obstruction.point);
    }
    ammo[0]--;
    this.cd = d.delay;
    p.kick = Math.min(0.15, p.kick + d.kick);
    p.pitch = Math.min(1, p.pitch + d.kick * 0.12);
    const line = aim.sub(start).normalize();
    if (i > 2) {
      let g = this.guns[i].clone();
      g.visible = true;
      this.w.scene.add(g);
      g.position.copy(start);
      if (i === 3) {
        g.scale.setScalar(0.52);
        g.lookAt(start.clone().sub(line));
      }
      this.projectiles.push({
        g,
        i,
        v: line
          .multiplyScalar(i === 3 ? 44 : 16)
          .addScaledVector(up, i === 5 ? 5 : 0),
        life: i === 5 ? 2.6 : i === 3 ? 4 : 240,
      });
      this.game.sound.play(i === 3 ? "heavy" : "reload");
      return;
    }
    let { point, d: distance } = this.w.trace(start, line, d.range),
      actor;
    const ray = new T.Ray(start, line),
      out = new V();
    for (const a of this.actors)
      if (
        a.hp > 0 &&
        ray.intersectBox(a.bounds(), out) &&
        out.distanceTo(start) < distance
      ) {
        actor = a;
        point.copy(out);
        distance = start.distanceTo(point);
      }
    if (actor) this.strike(actor, d.damage);
    this.game.sound.play(i === 2 ? "heavy" : "shot");
    this.game.effect(start, point, 0xffdb84, 0.052);
    this.game.effect(
      start,
      start.clone().addScaledVector(line, 0.24),
      0xffc439,
      0.065,
      0.105,
    );
    for (let n = 0; n < 4; n++)
      this.game.effect(
        point,
        point
          .clone()
          .add(
            new V(
              Math.random() - 0.5,
              Math.random() * 0.37,
              Math.random() - 0.5,
            ),
          ),
        0xffda86,
        0.105,
        0.027,
      );
  }
  tick(dt) {
    this.cd -= dt;
    this.hit -= dt;
    if (this.index >= 0) {
      const gun = this.guns[this.index];
      const t =
        this.reload > 0
          ? Math.sin((Math.PI * this.reload) / this.defs[this.index].reload)
          : 0;
      gun.rotation.z = -0.88 * t;
      gun.position.y = -0.17 * t;
    }
    if (this.reload > 0 && (this.reload -= dt) <= 0) {
      let a = this.ammo[this.index],
        n = Math.min(a[1], this.defs[this.index].capacity - a[0]);
      a[0] += n;
      a[1] -= n;
      this.reload = 0;
      this.game.sound.play("reload");
    }
    if (
      this.game.keys.fire &&
      this.index >= 0 &&
      this.index < 3 &&
      (this.mode || this.index === 2)
    )
      this.shoot();
    for (const a of this.actors) a.tick(dt, this.game);
    for (let n = this.projectiles.length - 1; n >= 0; n--) {
      const o = this.projectiles[n],
        { g, i, v } = o,
        p = g.position;
      o.life -= dt;
      let boom = o.life <= 0;
      if (i === 4)
        boom = this.actors.some(
          (a) =>
            a.guard &&
            a.hp > 0 &&
            a.p.distanceTo(p) < 4 &&
            this.w.trace(
              p,
              a.p.clone().addScaledVector(up, 0.7).sub(p).normalize(),
              a.p.distanceTo(p),
            ).d >=
              a.p.distanceTo(p) - 0.1,
        );
      else {
        v.y -= dt * (i === 5 ? 13 : 1.1);
        const travel = v.length() * dt,
          dir = v.clone().normalize();
        const hit = this.w.trace(p, dir, travel + 0.1, 0.055);
        if (hit.d < travel + 0.1) {
          p.addScaledVector(dir, Math.max(0, hit.d - 0.12));
          if (i === 3) boom = true;
          else {
            v.set(0, Math.max(0, -v.y * 0.27), 0);
            if (p.y < this.w.sim.height(p.x, p.z) + 0.19) v.y = 0;
          }
        } else p.addScaledVector(v, dt);
        if (
          i === 3 &&
          this.actors.some(
            (a) => a.hp > 0 && a.bounds().distanceToPoint(p) < 0.45,
          )
        )
          boom = true;
      }
      if (boom || o.life <= 0) {
        if (boom) this.blast(p, i);
        g.removeFromParent();
        this.projectiles.splice(n, 1);
      }
    }
    this.nearest = [...this.drops, ...this.kits].find(
      (t) => (t.g || t).position.distanceTo(this.p.p) < 1.92,
    );
  }
}
