import { treatment } from "./motion.js";
import { Front } from "./front.js";
import * as T from "three";
import { joint, part, V } from "./rig.js";
import { model, softBox } from "./weapons.js";
import { Actor } from "./ai.js";
import { bases } from "./world.js";
import { setupInventory, itemWeight } from "./inventory.js";
const up = new V(0, 1, 0);
export class Combat {
  constructor(game, defs, save) {
    Object.assign(this, {
      game,
      defs,
      w: game.world,
      p: game.player,
      slot: 0,
      burst: 0,
      reload: 0,
      cd: 0,
      hit: 0,
      projectiles: [],
      drops: [],
      actors: [],
      kits: [],
      kills: save.kills || 0,
    });
    setupInventory(this, save);
    this.front = new Front(this, Actor);
    this.friends = [
      [-3, 2, "01"],
      [4, 4, "02"],
      [-4, 6, "03"],
    ].map(([x, z, id]) => new Actor(this.w, x, z, "ally", id));
    for (const data of [
      [0.68, -13, "static"],
      [-4, -19, "static"],
      [4, -24, "slider"],
      [3, -67],
      [-6, -70],
      [24, -66],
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
  }
  get index() {
    return this.slots[this.slot]?.i ?? -1;
  }
  get weight() {
    return (
      this.slots.reduce((sum, item) => sum + itemWeight(item), 0) +
      this.meds.reduce(
        (s, n, k) => s + n * itemWeight({ i: 16 + k, ammo: [1, 0] }),
        0,
      )
    );
  }
  get ammo() {
    return this.defs.map(
      (_, i) =>
        (this.index === i
          ? this.slots[this.slot]
          : this.slots.find((s) => s?.i === i)
        )?.ammo ?? [0, 0],
    );
  }
  get equipped() {
    return this.slots[this.slot];
  }
  get nearby() {
    return this.drops
      .filter((t) => t.g.position.distanceTo(this.p.p) < 1.92)
      .sort(
        (a, b) =>
          a.g.position.distanceTo(this.p.p) - b.g.position.distanceTo(this.p.p),
      );
  }
  get mode() {
    return (
      this.equipped?.mode ??
      (this.defs[this.index]?.automatic ? "AUTO" : "SINGLE")
    );
  }
  cycle() {
    if (!this.defs[this.index]?.automatic) return;
    const order = ["SAFE", "SINGLE", "BURST", "AUTO"];
    this.equipped.mode = order[(order.indexOf(this.mode) + 1) % 4];
    this.burst = 0;
    this.game.keys.fire = false;
    this.game.say(this.mode);
    this.game.sound.play("handle");
  }
  useMed(j) {
    if (
      this.p.busy ||
      !this.p.grounded ||
      !this.meds[j] ||
      this.p.hp <= 0 ||
      this.p.hp >= 100 ||
      this.throwing ||
      this.reload
    )
      return false;
    this.p.healing = { j, time: 0, duration: [2.4, 3.2, 4.4, 1.8][j] };
    this.burst = 0;
    this.game.keys.fire = this.game.keys.aim = false;
    this.game.binoculars = false;
    this.game.sound.play("handle");
    return true;
  }
  equipmentState(dt) {
    const p = this.p,
      r = p.rig,
      h = p.healing;
    if (p.hp <= 0 || p.swimming || p.vault) p.healing = null;
    if (p.busy) {
      if (!this.stowed) {
        this.resetPose();
        this.reload = 0;
        this.burst = 0;
        this.stowed = true;
      }
      r.grip.visible = false;
      r.rack.visible = false;
      r.sheath.visible = false;
      this.game.keys.fire = this.game.keys.aim = false;
      this.game.binoculars = false;
      p.aim = 0;
      if (p.healing) {
        h.time += dt;
        treatment(r, h.j, h.time / h.duration);
        if (h.time >= h.duration) {
          this.meds[h.j]--;
          p.hp = Math.min(100, p.hp + this.defs[16 + h.j].heal);
          p.healing = null;
          r.aid.visible = false;
          this.game.radio?.call("ready");
          this.game.save();
        }
      }
    }
    if (!p.busy && this.stowed) {
      this.stowed = false;
      r.grip.visible = p.hp > 0;
      r.sheath.visible = true;
      r.rack.visible = !p.firstPerson;
      r.drawTime = 0.8;
    }
  }
  resetPose() {
    if (this.magPart) {
      this.magPart.position.copy(this.magRest);
      this.magPart = null;
    }
    if (this.equipped) {
      this.equipped.gun.rotation.z = 0;
      this.equipped.gun.position.y = 0;
    }
  }
  select(slot) {
    if (this.p.busy || this.p.hp <= 0) return;
    if (slot !== -1 && !this.slots[slot]) return this.game.say("Empty slot");
    this.resetPose();
    this.burst = 0;
    this.game.keys.fire = false;
    this.p.rig.drawTime = slot >= 0 ? 1 : 0;
    this.slot = slot;
    this.reload = 0;
    this.mount();
  }
  mount() {
    const { grip, rack, sheath } = this.p.rig;
    grip.clear();
    rack.clear();
    sheath.clear();
    this.slots.forEach((item, j) => {
      if (!item) return;
      const g = item.gun;
      g.removeFromParent();
      if (j === this.slot) {
        grip.add(g);
        g.position.set(0, 0, 0);
        g.rotation.set(0, 0, 0);
      } else if (j < 2 || j === 3) {
        rack.add(g);
        const side = j === 0 ? -1 : 1;
        g.rotation.set(1.56, 0, j === 3 ? 0.12 : -side * 0.34, "ZXY");
        g.position.set(
          j === 3 ? -0.238 : side * 0.078,
          0.065,
          j === 3 ? 0.376 : 0.422,
        );
        if (j === 3) g.position.y = 0.238;
      } else if (j === 2) {
        sheath.add(g);
        g.rotation.set(-1.55, 0, 0);
        g.position.set(0.122, -0.089, 0.033);
      }
    });
    this.p.rig.weapon = this.index;
  }
  ground(i, ammo, position) {
    const g = model(this.w.scene, i);
    g.rotation.set(0, 1.21, Math.PI / 2, "YXZ");
    g.position.copy(position);
    this.drops.push({ i, ammo: [...ammo], g });
  }
  drop(slot = this.slot) {
    if (this.p.busy || this.p.hp <= 0) return;
    const item = this.slots[slot];
    if (!item) return;
    const pt = this.p.p.clone();
    pt.y += 0.124;
    if (slot === this.slot) this.resetPose();
    this.ground(item.i, item.ammo, pt);
    this.slots[slot] = null;
    if (slot === this.slot) this.select(-1);
    else this.mount();
    this.nearest = this.drops.at(-1);
  }
  canTake(t) {
    if (!this.nearby.includes(t)) return "Move closer";
    if (this.freeSlot(t.i) < 0) return "Slot occupied";
    if (this.weight + itemWeight(t) > this.maxWeight + 0.00001)
      return "Too heavy";
    return "";
  }
  freeSlot(i) {
    if (i >= 16) return 6;
    if (i < 3 || i >= 8) return [0, 1].find((j) => !this.slots[j]) ?? -1;
    const j = i === 6 ? 2 : i === 7 ? 3 : i;
    return this.slots[j] ? -1 : j;
  }
  interact(t = this.closest()) {
    if (!t) return;
    if (this.kits.includes(t)) {
      if (t.position.distanceTo(this.p.p) >= 1.92) return;
      this.p.hp = 100;
      this.resetPose();
      this.reload = 0;
      for (const item of this.slots) {
        if (!item || item.i === 6) continue;
        const { capacity, reserve } = this.defs[item.i];
        const initial = item.ammo;
        item.ammo = [capacity, reserve];
        if (this.weight > this.maxWeight) {
          const unit =
            itemWeight({ i: item.i, ammo: [1, 0] }) -
            itemWeight({ i: item.i, ammo: [0, 0] });
          item.ammo = initial;
          const count =
            initial[0] +
            initial[1] +
            Math.max(
              0,
              Math.floor((this.maxWeight - this.weight + 0.00001) / unit),
            );
          item.ammo = [
            Math.min(count, capacity),
            Math.max(count - capacity, 0),
          ];
        }
      }
      this.game.checkpoint.copy(this.p.p);
      this.game.checkpoint.y = this.w.sim.height(this.p.p.x, this.p.p.z);
      this.game.save();
      this.game.say("Resupplied  /  Checkpoint saved");
    } else {
      const reason = this.canTake(t);
      if (reason) {
        this.game.say(reason + " · Tab");
        return false;
      }
      const slot = this.freeSlot(t.i);
      if (t.i >= 16) {
        this.meds[t.i - 16]++;
        t.g.removeFromParent();
        this.drops.splice(this.drops.indexOf(t), 1);
        this.nearest = null;
        this.game.say(this.defs[t.i].title + "  +1");
        return true;
      }
      this.slots[slot] = { i: t.i, ammo: t.ammo, gun: t.g };
      this.drops.splice(this.drops.indexOf(t), 1);
      this.select(slot);
      this.nearest = null;
      return true;
    }
  }
  load() {
    if (this.p.busy || this.p.hp <= 0) return;
    const d = this.defs[this.index],
      a = this.ammo[this.index];
    if (d && a[0] < d.capacity && a[1] > 0 && !this.reload) {
      if (!d.reload || this.throwing) return;
      this.reload = d.reload;
      this.burst = 0;
      const gun = this.equipped.gun;
      this.magPart =
        gun.getObjectByName("curvedMag") ||
        gun.getObjectByName("longMag") ||
        gun.getObjectByName("magazine");
      if (this.magPart) this.magRest = this.magPart.position.clone();
      this.game.sound.play("reload");
      this.game.radio?.call("loading", 4);
    }
  }
  strike(actor, damage) {
    if (
      actor.missionGuard &&
      !this.game.campaign?.story &&
      this.game.campaign?.stage < 10
    ) {
      if (this.game.campaign.stage >= 8) actor.hear(this.p.p);
      return;
    }
    if (actor.guard) this.game.fx?.hit(actor.bounds().getCenter(new V()), true);
    else if (actor.hp > 0) this.rangeHits = (this.rangeHits || 0) + 1;
    if (actor.hurt(damage) && actor.guard) {
      this.kills++;
      if (this.game.campaign?.story) this.game.campaign.story.eliminated++;
      const pt = actor.p.clone();
      pt.y += 0.119;
      this.ground(actor.weapon, [actor.mag, 30], pt);
      actor.gun.visible = false;
      this.game.say("Hostile down");
    }
    this.hit = 0.16;
    this.game.sound.play("hit");
  }
  blast(point, i) {
    const d = this.defs[i];
    this.game.sound.play("boom", Math.min(1, 16 / point.distanceTo(this.p.p)));
    this.game.fx?.hit(point, false, true);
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
  shoot(i = this.index, follow = false) {
    if (this.p.busy || this.throwing || this.game.binoculars) return;
    if (i !== 5 && this.mode === "SAFE") {
      if (!follow) this.game.say("SAFE");
      return;
    }
    if (
      (i !== this.index && i !== 5) ||
      (i === 5 && !this.slots[5]) ||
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
    if (i === 6) {
      this.cd = d.delay;
      this.p.rig.slash = 0.38;
      const origin = p.p.clone().addScaledVector(up, p.height * 0.68);
      const hit = this.actors
        .filter((a) => a.hp > 0)
        .map((a) => ({ a, v: a.bounds().getCenter(new V()).sub(origin) }))
        .filter(
          ({ v }) =>
            v.length() < d.range &&
            v.clone().normalize().dot(p.forward) > 0.56 &&
            this.w.trace(origin, v.clone().normalize(), v.length()).d >=
              v.length() - 0.04,
        )
        .sort((a, b) => a.v.length() - b.v.length())[0];
      if (hit) this.strike(hit.a, d.damage);
      return;
    }
    if (!ammo[0]) {
      this.cd = 0.35;
      this.game.sound.play("empty");
      if (ammo[1]) this.load();
      else {
        this.game.radio?.call("dry", 6);
        this.game.say("Empty  /  Find a supply box");
      }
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

    p.rig.drawTime = 0;
    const shoulder = p.rig.shoulder();
    if (i <= 3 || i >= 7) p.rig.align(aim);
    const start =
      i === 5
        ? p.rig.arms[1].fore.localToWorld(new V(0, -0.31, 0))
        : this.equipped.gun.getObjectByName("muzzle").getWorldPosition(new V());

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
      this.game.say("Muzzle blocked");
      return;
    }
    ammo[0]--;
    if (p.stance === 2) p.rig.shot = 0.8;
    this.cd = d.delay;
    p.kick = Math.min(0.15, p.kick + d.kick);
    p.pitch = Math.min(1, p.pitch + d.kick * 0.12);
    const line = aim.sub(start).normalize();
    if (i < 4 || i >= 7)
      for (const a of this.actors)
        if (
          a.guard &&
          a.hp > 0 &&
          a.rig.root.visible &&
          a.p.distanceTo(p.p) < 38
        )
          a.hear(p.p);
    if (i > 2 && i < 8) {
      let g =
        i === 3 || i === 7
          ? new T.Mesh(
              new T.SphereGeometry(1, 10, 7),
              this.equipped.gun.getObjectByProperty("isMesh", true).material,
            )
          : this.slots[i].gun.clone();
      g.rotation.set(0, 0, 0);
      g.visible = true;
      this.w.scene.add(g);
      g.position.copy(start);
      if (i === 3 || i === 7) {
        g.scale.set(0.071, 0.071, i === 3 ? 0.24 : 0.071);
        g.lookAt(start.clone().sub(line));
      }
      this.projectiles.push({
        g,
        i,
        v: line
          .multiplyScalar(i === 3 ? 44 : i === 7 ? 33 : 16)
          .addScaledVector(up, i === 5 ? 5 : 0),
        windup: i === 5 ? 0.46 : 0,
        life: i === 5 ? 2.6 : i === 3 || i === 7 ? 4 : 240,
      });
      if (i === 5) {
        this.game.radio?.call("frag");
        this.throwing = this.projectiles.at(-1);
        this.burst = 0;
        this.game.keys.fire = false;
      }
      this.game.sound.play(i === 3 || i === 7 ? "heavy" : "handle");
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
    if (this.game.campaign?.story) {
      this.game.campaign.story.shots++;
      if (actor) this.game.campaign.story.hits++;
    }
    if (actor) this.strike(actor, d.damage);
    this.game.sound.play(i === 2 ? "heavy" : "shot");
    if (!follow && this.mode === "BURST") this.burst = Math.min(2, ammo[0]);
    this.game.fx?.shot(this.equipped.gun);
    if (distance < d.range && !actor) this.game.fx?.hit(point);
    this.game.effect(
      start,
      start.clone().addScaledVector(line, 0.084),
      0xffdb84,
      0.027,
      0.026,
    );
  }
  tick(dt) {
    this.p.rig.drawTime = Math.max(0, (this.p.rig.drawTime || 0) - dt * 3.6);
    this.equipmentState(dt);
    this.cd -= dt;
    this.hit -= dt;
    if (this.throwing) {
      const o = this.throwing,
        rig = this.p.rig;
      const t = 1 - o.windup / 0.46;
      const pin = o.g.getObjectByName("ring");
      if (pin) {
        pin.position.x = 0.045 + t * 0.27;
        pin.visible = t < 0.34;
      }
      const arm = rig.arms[1];
      arm.arm.rotation.set(2.72 - t * t * 1.42, 0, 0.48);
      arm.fore.rotation.set(-1.56 * (1 - t), 0, 0);
      o.g.position.copy(arm.fore.localToWorld(new V(0, -0.35, 0)));
      rig.grip.visible = false;
      o.windup -= dt;
      if (o.windup <= 0) {
        rig.grip.visible = true;
        o.v.copy(this.p.forward).multiplyScalar(16).addScaledVector(up, 5);
        this.throwing = null;
        this.game.sound.play("handle");
      }
    } else if (!this.p.busy && this.index >= 0 && this.p.hp > 0) {
      const gun = this.equipped.gun;
      const t =
        this.reload > 0
          ? Math.sin((Math.PI * this.reload) / this.defs[this.index].reload)
          : 0;
      gun.rotation.z = -0.88 * t;
      gun.position.y = -0.08 * t;
      if ((this.index < 4 || this.index >= 7) && !this.game.keys.free) {
        const p = this.p;
        const aim = this.w.trace(p.camera.position, p.forward, 150).point;
        this.p.rig.align(aim);
        if (t > 0) {
          const rig = p.rig,
            progress = 1 - this.reload / this.defs[this.index].reload;
          const travel = Math.sin(
            Math.PI * T.MathUtils.clamp((progress - 0.12) / 0.71, 0, 1),
          );
          rig.grip.rotation.x -= 0.29 * t;
          rig.grip.position.y += 0.075 * t;
          rig.reloadMotion = { t, travel };
          rig.solveArms(true, false);
          rig.reloadMotion = null;
          if (this.magPart)
            this.magPart.position
              .copy(this.magRest)
              .addScaledVector(up, -travel * 0.215);
        }
      }
    }
    if (this.reload > 0 && (this.reload -= dt) <= 0) {
      let a = this.ammo[this.index],
        n = Math.min(a[1], this.defs[this.index].capacity - a[0]);
      a[0] += n;
      a[1] -= n;
      this.reload = 0;
      this.resetPose();
      this.reloads = (this.reloads || 0) + 1;
    }
    if (this.burst && this.cd <= 0) {
      this.burst--;
      this.shoot(this.index, true);
    } else if (this.game.keys.fire && this.mode === "AUTO")
      this.shoot(this.index, true);
    this.front.tick(dt);
    for (const a of this.actors) a.tick(dt, this.game);
    for (const ally of this.friends) ally.tick(dt, this.game);
    this.detected = this.actors.some((a) => a.hp > 0 && a.sees);
    if (
      !this.game.campaign &&
      this.mission === 1 &&
      this.p.p.distanceTo(this.kits[1].position) < 8
    ) {
      this.mission = 2;
      this.game.say("Objective reached");
    }
    for (let n = this.projectiles.length - 1; n >= 0; n--) {
      const o = this.projectiles[n],
        { g, i, v } = o,
        p = g.position;
      if (o.windup > 0) continue;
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
        v.y -= dt * (i === 5 ? 13 : i === 7 ? 9.8 : 1.1);
        const travel = v.length() * dt,
          dir = v.clone().normalize();
        const hit = this.w.trace(p, dir, travel + 0.1, 0.055);
        if (hit.d < travel + 0.1) {
          p.addScaledVector(dir, Math.max(0, hit.d - 0.12));
          if (i === 3 || i === 7) boom = true;
          else {
            v.set(0, Math.max(0, -v.y * 0.27), 0);
            if (p.y < this.w.sim.height(p.x, p.z) + 0.19) v.y = 0;
          }
        } else p.addScaledVector(v, dt);
        if (
          (i === 3 || i === 7) &&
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
    this.nearest = this.closest();
  }
  closest() {
    const near = this.nearby;
    const kit = this.kits.find((t) => t.position.distanceTo(this.p.p) < 1.92);
    const usable = near.find((t) => !this.canTake(t));
    if (
      kit &&
      (!usable ||
        kit.position.distanceTo(this.p.p) <
          usable.g.position.distanceTo(this.p.p))
    )
      return kit;
    return usable ?? near[0];
  }
}
