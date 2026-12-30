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
  jump() {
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
    let z = +k.forward - +k.back,
      x = +k.right - +k.left;
    const len = Math.max(Math.hypot(x, z), 1);
    const aiming = !!(armed && k.aim && !k.free);
    if (this.energy < 1) this.winded = true;
    if (this.energy > 24) this.winded = false;
    this.sprinting =
      k.sprint && z > 0 && !this.stance && !aiming && !this.winded && !k.walk;
    this.energy = m.stamina(this.energy, this.sprinting, dt);
    this.aim = m.approach(this.aim, +aiming, 14, dt);
    const speed = m.speed(this.stance, k.walk, this.sprinting, aiming) / len;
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
    v.y -= 19 * dt;
    let floor = w.floor(p),
      next = p.y + v.y * dt;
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
      this.height * 0.84 + 0.09,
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
      ...this.rig.chest.children.filter((o) => o.isMesh),
    ])
      part.visible = !this.firstPerson;
    this.rig.rack.visible =
      !this.firstPerson && a < 0.35 && this.distance > 1.48;
    this.rig.zoom = a;
  }
}
