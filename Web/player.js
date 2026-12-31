import { stroke, traversePose, sample } from "./motion.js";
import { V, Soldier } from "./rig.js";
import { MathUtils as M } from "three";
export class Player {
  constructor(world, cam, settings) {
    this.world = world;
    this.camera = cam;
    this.cfg = settings;
    this.rig = new Soldier(world.scene);
    this.p = this.rig.root.position;
    this.vel = new V();
    this.speed = 0;
    this.yaw = this.facing = this.aim = this.kick = this.stance = 0;
    this.pitch = -0.039;
    this.side = 1;
    this.energy = this.hp = 100;
    this.forward = new V();
    this.grounded = true;
    this.height = 1.84;
    this.distance = 3.3;
  }
  look(x, y) {
    if (this.returnLook && !this.freeLook) this.returnLook = false;
    this.yaw +=
      M.clamp(x, -250, 250) * 0.0022 * this.cfg.mouse * (1 - this.aim * 0.53);
    this.pitch = M.clamp(
      this.pitch - y * 0.0022 * this.cfg.mouse * (1 - this.aim * 0.53),
      -1.13,
      1.05,
    );
  }
  change(s) {
    const next = this.stance === s ? 0 : s,
      h = [1.84, 1.26, 0.62][next];
    if (this.world.blocked(this.p, h)) return false;
    this.stance = next;
    this.height = h;
    return true;
  }
  get busy() {
    return this.swimming || this.vault || this.healing;
  }
  tryVault() {
    const dir = new V(Math.sin(this.yaw), 0, -Math.cos(this.yaw)),
      w = this.world;
    let roof = 0,
      at = 0;
    for (let j = 0.18; j < 3.4; j += 0.09) {
      const pt = this.p.clone().addScaledVector(dir, j);
      let top = 0;
      w.nearby(pt, 0.28, (b) => {
        if (
          b.max.y > pt.y + 0.08 &&
          b.min.y < pt.y + 1.85 &&
          b.min.x < pt.x + 0.28 &&
          b.max.x > pt.x - 0.28 &&
          b.min.z < pt.z + 0.28 &&
          b.max.z > pt.z - 0.28
        )
          top = Math.max(top, b.max.y - pt.y);
      });
      if (top > 1.49 || (top && top < 0.36)) return false;
      if (top) {
        if (!at && j > 1.18) return false;
        if (!at) at = j;
        roof = Math.max(roof, top);
      } else if (at) {
        pt.addScaledVector(dir, 0.31);
        pt.y = w.sim.height(pt.x, pt.z);
        if (Math.abs(pt.y - this.p.y) > 0.62 || w.blocked(pt, 1.86))
          return false;
        const apex = this.p.y + roof + 0.16;
        for (let i = 0; i <= 16; i++) {
          const q = this.p.clone().lerp(pt, i / 16);
          q.y = apex;
          if (w.blocked(q, 1.86)) return false;
        }
        this.vault = { from: this.p.clone(), to: pt, apex, t: 0 };
        this.energy -= 10;
        this.grounded = false;
        this.vel.set(0, 0, 0);
        return true;
      }
    }
    return false;
  }
  jump() {
    if (this.busy) return;
    if (this.grounded && !this.stance && this.energy >= 10 && this.tryVault())
      return;

    if (
      this.grounded &&
      this.energy >= 10 &&
      (!this.stance || this.change(this.stance))
    ) {
      this.grounded = false;
      this.vel.y = 6.6;
      this.energy -= 10;
    }
  }
  step(dt, k, armed, hurt) {
    const { world: w, p, vel: v } = this,
      m = w.sim;
    if (this.vault) {
      const a = this.vault,
        t = (a.t = Math.min(1, a.t + dt / 0.91));
      const samplePose = sample("vault", t);
      p.copy(a.from).lerp(a.to, M.smoothstep(t, 0.24, 0.78));
      p.y =
        M.lerp(
          t < 0.5 ? a.from.y : a.to.y,
          a.apex,
          M.smoothstep(t, 0, 0.24) * (1 - M.smoothstep(t, 0.78, 1)),
        ) +
        0.001 * Math.max(0, samplePose[1] - 170);
      this.rig.pose(dt, 0, 0, false, false, true, 0);
      traversePose(this.rig, t);
      this.aim = 0;
      this.speed = 0;
      this.follow(dt);
      if (t === 1) {
        this.vault = null;
        this.grounded = true;
      }
      return;
    }
    let z = +k.forward - +k.back,
      x = +k.right - +k.left;
    const len = Math.max(Math.hypot(x, z), 1);
    const aiming = !!(!this.busy && armed && k.aim && !k.free);
    if (this.energy < 1) this.winded = true;
    if (this.energy > 24) this.winded = false;
    this.sprinting =
      !this.busy &&
      k.sprint &&
      z > 0 &&
      !this.stance &&
      !aiming &&
      !this.winded &&
      !k.walk;
    this.energy = m.stamina(this.energy, this.sprinting, dt);
    this.aim = m.approach(this.aim, +aiming, 14, dt);
    const speed =
      (this.swimming
        ? 2.08
        : this.healing
          ? 1.2
          : m.speed(this.stance, k.walk, this.sprinting, aiming)) / len;
    this.freeLook = k.free;
    if (k.free) {
      this.returnLook = true;
    } else if (this.returnLook) {
      const difference = Math.atan2(
        Math.sin(this.facing - this.yaw),
        Math.cos(this.facing - this.yaw),
      );
      this.yaw += difference * (1 - Math.exp(-dt * 18));
      if (Math.abs(difference) < 0.01) this.returnLook = false;
    } else this.facing = this.yaw;
    const sn = Math.sin(this.facing),
      cs = Math.cos(this.facing);
    const accel = this.grounded ? 16 : 3;
    v.x = m.approach(v.x, (x * cs + z * sn) * speed, accel, dt);
    v.z = m.approach(v.z, (x * sn - z * cs) * speed, accel, dt);
    if (this.grounded) {
      // Release the input axis even if another direction is still held.
      const sideSpeed = x ? v.x * cs + v.z * sn : 0,
        forwardSpeed = z ? v.x * sn - v.z * cs : 0;
      v.x = sideSpeed * cs + forwardSpeed * sn;
      v.z = sideSpeed * sn - forwardSpeed * cs;
    }
    this.lean = m.approach(
      this.lean || 0,
      this.sprinting ? 0 : Number(!!k.leanRight) - Number(!!k.leanLeft),
      13,
      dt,
    );
    this.rig.lean = this.lean;
    for (const axis of ["x", "z"]) {
      const before = p[axis];
      p[axis] = M.clamp(before + v[axis] * dt, -499.5, 499.5);
      const rise = m.height(p.x, p.z) - p.y;
      if (
        w.blocked(p, this.height) ||
        rise > Math.max(0.09, Math.abs(v[axis] * dt) * 0.94)
      ) {
        p[axis] = before;
        v[axis] = 0;
      }
    }
    this.swimming = m.height(p.x, p.z) < -0.92 && p.y < -0.63;
    if (this.swimming) {
      this.stance = 0;
      this.height = 1.12;
      this.stroke = (this.stroke || 0) + dt * (x || z ? 4.6 : 2.1);
    } else if (!this.stance) this.height = 1.84;
    v.y -= 19 * dt;
    let floor = w.floor(p),
      next = p.y + v.y * dt;
    if (this.swimming) {
      floor = -0.94;
      next = floor;
      v.y = 0;
    }
    if (v.y > 0 && w.blocked(p, this.height + v.y * dt)) {
      next = p.y;
      v.y = 0;
    }
    this.grounded = next <= floor + 0.001;
    if (this.grounded) {
      if (v.y < -11) hurt((-v.y - 11) * 6);
      p.y = floor;
      v.y = 0;
    } else p.y = next;
    const rot = this.rig.root.rotation;
    rot.y +=
      Math.atan2(
        Math.sin(-this.facing - rot.y),
        Math.cos(-this.facing - rot.y),
      ) *
      (1 - Math.exp(-17 * dt));
    if (!this.freeLook && !this.returnLook && armed) rot.y = -this.facing;
    this.speed = Math.hypot(v.x, v.z);
    this.rig.strafe = (v.x * cs + v.z * sn) / Math.max(1, this.speed);
    this.rig.pose(
      dt,
      this.speed,
      this.stance,
      aiming,
      armed,
      !this.grounded,
      this.pitch,
      this.hp <= 0,
      z < 0 ? -1 : 1,
    );
    if (this.swimming) stroke(this.rig, this.stroke, this.speed);
    this.follow(dt);
  }
  follow(dt) {
    const { camera: c, aim: a, world: w } = this;
    this.kick *= Math.exp(-dt * 9);
    const pitch = this.pitch + this.kick;
    c.rotation.set(pitch, -this.yaw, -(this.lean || 0) * 0.115, "YXZ");
    c.getWorldDirection(this.forward);
    this.eye = w.sim.approach(
      this.eye ?? 1.57,
      this.swimming ? 1.17 : this.height * 0.84 + 0.09,
      14,
      dt,
    );
    const pivot = this.p.clone();
    pivot.y += this.eye;
    const shift = new V(
      Math.cos(this.yaw),
      0,
      Math.sin(this.yaw),
    ).multiplyScalar(this.lean < 0 ? -1 : 1);
    const reach = Math.abs(this.lean || 0) * 0.38;
    if (reach)
      pivot.addScaledVector(shift, w.trace(pivot, shift, reach, 0.12).d);
    this.sightPivot = pivot.clone();
    this.offset = w.sim.approach(
      this.offset ?? 0.71,
      M.lerp(this.side, this.lean < 0 ? -1 : 1, Math.abs(this.lean || 0)) *
        (0.84 - a * 0.4),
      11,
      dt,
    );
    const delta = new V(
      this.offset,
      0.065 * (1 - a),
      this.cfg.dist * (1 - a) + 0.84 * a,
    ).applyQuaternion(c.quaternion);
    const len = delta.length();
    delta.normalize();
    const hit = w.trace(pivot, delta, len, 0.14);
    this.distance = Math.min(
      hit.d,
      w.sim.approach(this.distance, hit.d, 10, dt),
    );
    c.position
      .copy(pivot)
      .addScaledVector(delta, Math.max(0, this.distance - 0.06));
    if (this.firstPerson) {
      c.position.copy(pivot);
      c.position.y +=
        Math.sin(2 * this.rig.phase) * Math.min(0.024, this.speed * 0.004);
    }
    c.position.y = Math.max(
      w.sim.height(c.position.x, c.position.z) + 0.19,
      c.position.y,
    );
    c.fov = w.sim.approach(
      c.fov,
      this.hp <= 0
        ? 69
        : this.firstPerson
          ? 72 - a * 30
          : 56 - a * 20 + (this.sprinting ? 7 : 0),
      10,
      dt,
    );
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.rig.root.visible = this.firstPerson || this.distance > 0.58;
    if (this.rig.skin) this.rig.skin.visible = !this.firstPerson;
    this.rig.view = this.firstPerson ? c : null;
    for (const part of [
      this.rig.rack,
      this.rig.head,
      ...this.rig.legs.map((l) => l.thigh),
      ...this.rig.hips.children.filter((o) => o.isMesh),
      ...this.rig.chest.children.filter(
        (o) => o.isMesh && !this.rig.arms.some((a) => a.hand === o),
      ),
    ])
      part.visible = !this.firstPerson;
    this.rig.rack.visible =
      !this.firstPerson && a < 0.35 && this.distance > 1.48;
    this.rig.zoom = a;
  }
}
