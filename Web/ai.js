import { stroke } from "./motion.js";
import { houses } from "./world.js";
import { model } from "./weapons.js";
import { V, Soldier, part } from "./rig.js";
import { Box3, CylinderGeometry } from "three";
// Eight-neighbour navigation over a walkable grid. Replan only when obstructed.
function route(w, start, goal) {
  const grid = 1.3,
    cell = (x, z) => Math.round(x / grid) * 4096 + Math.round(z / grid);
  const open = [{ p: start, cost: 0, rank: 0 }],
    seen = new Set();
  for (let i = 0; i < 176 && open.length; i++) {
    open.sort((a, b) => b.rank - a.rank);
    const node = open.pop(),
      p = node.p;
    const id = cell(p.x, p.z);
    if (seen.has(id)) continue;
    seen.add(id);
    if (p.distanceTo(goal) < 2) {
      const path = [];
      let n = node;
      while (n.parent) {
        path.push(n.p);
        n = n.parent;
      }
      return path;
    }
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++) {
        const q = new V(p.x + x * grid, 0, p.z + z * grid);
        if (seen.has(cell(q.x, q.z))) continue;
        q.y = w.sim.height(q.x, q.z);
        if (
          Math.abs(q.y - p.y) > 1.1 ||
          w.blocked(q, 1.8) ||
          w.blocked(p.clone().lerp(q, 0.5), 1.8)
        )
          continue;
        const cost = node.cost + p.distanceTo(q);
        open.push({
          p: q,
          parent: node,
          cost,
          rank: cost + q.distanceTo(goal) * 1.1,
        });
      }
  }
  return [];
}
export class Actor {
  constructor(w, x, z, kind = "guard", id = "") {
    this.w = w;
    this.kind = kind;
    this.id = id;
    this.friendly = kind === "ally";
    const weapons = this.friendly ? [0, 13, 14] : [11, 0, 13, 14];
    this.weapon = weapons[Math.floor(Math.random() * weapons.length)];
    this.mag = 30;
    this.sees = false;
    this.guard = kind === "guard";
    this.home = new V(x, w.sim.height(x, z), z);
    const choices = this.guard
      ? ["guard", "sentry", "militia"]
      : ["scout", "ranger", "ghillie", "forest"];
    this.rig = new Soldier(
      w.scene,
      this.guard,
      choices[Math.floor(Math.random() * choices.length)],
    );
    this.rig.weapon = this.weapon;
    this.rig.pose(1, 0, 0, false, true, false, 0);
    const g = this.rig.root;
    if (!this.guard && !this.friendly) {
      g.clear();
      part(g, 0x473928, 0, 0.64, 0, 0.12, 1.28, 0.14);
      part(g, 0xe5dabe, 0, 1.34, 0, 0.78, 1.11, 0.12);
      for (let i = 0; i < 4; i++)
        part(
          g,
          i % 2 ? 0xf3eaca : 0x8d3022,
          0,
          1.35,
          0.072 + i * 0.009,
          0.64 - i * 0.149,
          0.64 - i * 0.149,
          0.012,
          newRing,
        );
    } else {
      this.gun = model(this.rig.grip, this.weapon);
      if (this.friendly)
        part(this.rig.chest, 0x317cb2, 0, 0.39, 0.384, 0.149, 0.06, 0.01);
    }
    this.p = g.position.copy(this.home);
    if (this.guard) g.rotation.y = Math.atan2(x, z);
    this.box = new Box3();
    this.hp = this.guard ? 100 : 36;
    this.state = "idle";
    this.timer = 1;
    this.path = [];
    this.phase = x;
    this.cool = 1;
    this.replan = 0;
  }
  bounds() {
    if (this.guard && this.stance) {
      const prone = this.stance === 2;
      return this.box.setFromCenterAndSize(
        this.p.clone().add(new V(0, prone ? 0.33 : 0.65, 0)),
        new V(prone ? 1.28 : 0.78, prone ? 0.66 : 1.3, prone ? 1.28 : 0.68),
      );
    }
    return this.box.setFromCenterAndSize(
      this.p.clone().add(new V(0, this.guard ? 0.93 : 1.34, 0)),
      this.guard ? new V(0.72, 1.86, 0.62) : new V(0.81, 1.12, 0.19),
    );
  }
  hurt(amount) {
    if (this.hp <= 0) return false;
    this.hp -= amount;
    this.state = this.hp <= 0 ? "dead" : "hurt";
    this.timer = this.hp <= 0 ? (this.guard ? 42 : 2.4) : 0.18;
    this.alert = 6;
    return this.hp <= 0;
  }
  hear(point) {
    if (!this.guard || this.hp <= 0) return;
    if (!this.alert) this.path = [];
    this.alert = 5;
    this.last = point.clone();
  }
  moveTo(target, speed, dt) {
    const { p, w, rig } = this;
    if (this.path.length && p.distanceTo(this.path.at(-1)) < 0.42)
      this.path.pop();
    const dir = (this.path.at(-1) || target).clone().sub(p);
    dir.y = 0;
    if (dir.length() < 0.3) return 0;
    const q = p.clone().addScaledVector(dir.normalize(), dt * speed);
    q.y = w.sim.height(q.x, q.z);
    if (!w.blocked(q, 1.86)) {
      p.copy(q);
      rig.root.rotation.y = Math.atan2(-dir.x, -dir.z);
      return speed;
    }
    if (this.replan <= 0) {
      this.path = route(w, p, target);
      this.replan = 0.87;
    }
    return 0;
  }
  follow(dt, game) {
    const player = game.player,
      idx = Number(this.id) - 1;
    const target = new V([-3.3, 3.3, -0.8][idx], 0, [2.5, 2.5, 5.3][idx])
      .applyQuaternion(player.rig.root.quaternion)
      .add(player.p);
    target.y = this.w.sim.height(target.x, target.z);
    if (this.p.distanceTo(target) > 68 && !this.w.blocked(target, 1.86)) {
      this.p.copy(target);
      this.path = [];
    }
    const squad = game.combat.friends;
    this.hold = player.speed < 0.25 ? (this.hold || 0) + dt : 0;
    if (this.hold < 1) {
      if (this.cover) this.path = [];
      this.cover = null;
    } else if (!this.cover) {
      const spots = this.w.brush
        .filter(
          (q) => q.distanceTo(player.p) < 10 && q.distanceTo(player.p) > 2,
        )
        .sort(
          (a, b) => a.distanceToSquared(target) - b.distanceToSquared(target),
        );
      for (const [x, z] of houses.filter(
        ([x, z]) => Math.hypot(x, z) > 50 || !this.w.baseTick,
      ))
        if (Math.hypot(x - player.p.x, z - player.p.z) < 16) {
          const room = new V(x, this.w.sim.height(x, z), z + 1);
          if (idx === 0) spots.unshift(room);
          else spots.push(room);
        }
      this.cover =
        spots.find(
          (q) =>
            !this.w.blocked(q, 1.86) &&
            !squad.some((a) => a.cover && q.distanceTo(a.cover) < 2),
        ) || target.clone();
      this.path = [];
      // A house has one doorway on its south face. Approach it from outside.
      for (const [x, z] of houses.filter(
        ([x, z]) => Math.hypot(x, z) > 50 || !this.w.baseTick,
      ))
        if (this.cover.x === x && this.cover.z === z + 1) {
          this.path = [new V(x, this.w.sim.height(x, z + 4), z + 4)];
          break;
        }
      if (idx === 0 && game.clock > (this.nextCall ?? 8)) {
        game.radio?.say(Math.random() < 0.5 ? "hide" : "care", false);
        this.nextCall = game.clock + 38;
      }
    }
    if (this.cover) target.copy(this.cover);
    const d = this.p.distanceTo(target);
    const speed =
      d < 0.82 ? 0 : this.moveTo(target, Math.min(8.8, d * 1.18), dt);
    if (!speed) this.rig.root.rotation.y = player.rig.root.rotation.y;
    this.cool -= dt;
    const eye = this.p.clone().add(new V(0, 1.28, 0));
    if ((this.scan = (this.scan || 0) - dt) <= 0) {
      this.scan = 0.22;
      this.enemy = game.combat.actors
        .filter(
          (a) =>
            a.guard &&
            a.rig.root.visible &&
            a.hp > 0 &&
            a.p.distanceTo(this.p) < 29,
        )
        .find((a) => {
          const to = a.bounds().getCenter(new V()).sub(eye);
          return (
            this.w.trace(eye, to.clone().normalize(), to.length()).d >=
            to.length() - 0.05
          );
        });
    }
    const a = this.enemy,
      engage = a?.hp > 0 && !game.campaign?.stealth;
    this.rig.pose(
      dt,
      speed,
      player.stance || (this.cover && !speed ? 1 : 0),
      engage,
      true,
      false,
      0,
    );
    if (!engage) return;
    const goal = a.bounds().getCenter(new V());
    this.rig.root.rotation.y = Math.atan2(this.p.x - goal.x, this.p.z - goal.z);
    this.rig.align(goal);
    if (this.cool > 0) return;
    this.cool = 0.78 + Math.random() * 0.63;
    const muzzle = this.gun.getObjectByName("muzzle").getWorldPosition(new V()),
      v = goal.clone().sub(muzzle);
    if (
      this.w.trace(muzzle, v.clone().normalize(), v.length()).d <
      v.length() - 0.06
    )
      return;
    if (!(game.radio?.remaining > 0))
      game.radio?.call?.(["contact2", "cover", "right"][idx] || "contact2", 12);
    game.sound.play("shot", 0.28);
    game.fx?.shot(this.gun);
    a.hear(this.p);
    if (Math.random() < 0.58) {
      game.combat.strike(a, 29);
      if (a.hp <= 0)
        game.radio?.say(Math.random() < 0.5 ? "down" : "clear2", false);
    }
  }
  defend(dt, game) {
    const eye = this.p.clone().add(new V(0, 1.42, 0));
    if ((this.scan = (this.scan || 0) - dt) <= 0) {
      this.scan = 0.28 + Math.random() * 0.23;
      this.opponent = this.sector.team
        .filter(
          (a) =>
            a.sentry !== this.sentry && a.hp > 0 && this.p.distanceTo(a.p) < 49,
        )
        .sort((a, b) => this.p.distanceTo(a.p) - this.p.distanceTo(b.p))
        .find((a) => {
          const v = a.p
              .clone()
              .add(new V(0, 1.23, 0))
              .sub(eye),
            d = v.length();
          return this.w.trace(eye, v.normalize(), d).d >= d - 0.05;
        });
    }
    const a = this.opponent;
    if (!a || a.hp <= 0) {
      const goal = this.home.clone();
      goal.x += Math.sin(this.phase * 0.5) * 3;
      const speed = this.moveTo(goal, 1.5, dt);
      this.rig.pose(dt, speed, 0, false, true, false, 0);
      return;
    }
    const goal = a.p.clone().add(new V(0, a.stance ? 1 : 1.28, 0));
    this.rig.root.rotation.y = Math.atan2(this.p.x - goal.x, this.p.z - goal.z);
    this.stance = this.cool > 0.65 ? 1 : 0;
    this.rig.pose(dt, 0, this.stance, true, true, false, 0);
    this.rig.align(goal);
    if (this.cool > 0) return;
    this.cool = 0.65 + Math.random() * 0.95;
    const muzzle = this.gun.getObjectByName("muzzle").getWorldPosition(new V()),
      v = goal.sub(muzzle),
      d = v.length();
    if (this.w.trace(muzzle, v.normalize(), d).d < d - 0.08) return;
    game.fx?.shot(this.gun);
    game.sound.play(
      "shot",
      0.32 * Math.max(0.03, 1 - this.p.distanceTo(game.player.p) / 95),
    );
    game.effect(
      muzzle,
      muzzle.clone().addScaledVector(v, 0.11),
      0xffbc58,
      0.04,
      0.035,
    );
    if (Math.random() < 0.32 && a.hurt(23)) {
      a.timer = 12 + Math.random() * 9;
      a.gun.visible = false;
    }
  }
  tick(dt, game) {
    const { p, w, rig } = this,
      player = game.player,
      d = p.distanceTo(player.p);
    rig.root.visible = d < 112;
    if (this.friendly && !this.sentry && game.campaign?.solo) {
      rig.root.visible = false;
      this.p.copy(player.p);
      return;
    }
    if (this.missionGuard && game.campaign?.stage < 8) {
      rig.root.visible = false;
      this.sees = false;
      return;
    }
    if (
      this.hp > 0 &&
      (this.guard || this.friendly) &&
      w.sim.height(p.x, p.z) < -0.92 &&
      d < 112
    ) {
      this.gun.visible = false;
      rig.rack.visible = false;
      rig.sheath.visible = false;
      this.replan -= dt;
      const dest = this.friendly ? player.p : this.last || this.home;
      if (p.distanceTo(dest) > 1.6) this.moveTo(dest, 2.25, dt);
      p.y = -0.94;
      this.phase += dt * 4.3;
      stroke(rig, this.phase, 2);
      this.sees = false;
      this.afloat = true;
      return;
    }
    if (this.afloat) {
      this.afloat = false;
      this.gun.visible = this.hp > 0;
      rig.rack.visible = true;
      rig.sheath.visible = true;
    }
    if (this.friendly && !this.sentry) {
      this.replan -= dt;
      this.follow(dt, game);
      return;
    }
    this.sees = false;
    if (d > 113) return;
    this.timer -= dt;
    this.cool -= dt;
    this.phase += dt;
    this.replan -= dt;
    if (this.hp <= 0) {
      if (this.guard || this.sentry)
        rig.pose(dt, 0, 0, false, true, false, 0, true);
      else rig.root.rotation.x = Math.max(-1.5, rig.root.rotation.x - dt * 6);
      if (
        this.timer <= 0 &&
        (this.line || !this.guard || (d > 20 && !this.missionGuard))
      ) {
        this.hp = this.guard || this.sentry ? 100 : 36;
        if (this.guard || this.sentry) {
          this.gun.visible = true;
          this.mag = 30;
        }
        p.copy(this.home);
        rig.root.rotation.x = 0;
        this.state = "idle";
        this.alert = 0;
      }
      return;
    }
    if (
      this.line &&
      (this.sentry || (!(this.alert > 0) && d > 34 && this.rank < 7))
    ) {
      this.defend(dt, game);
      return;
    }
    if (!this.guard) {
      if (this.kind === "slider") p.x = this.home.x + Math.sin(this.phase) * 3;
      return;
    }
    if (d > 76) {
      rig.pose(dt, 0, 0, false, true, false, 0);
      return;
    }
    const origin = p.clone();
    origin.y += [1.41, 1.02, 0.45][this.stance || 0];
    if (this.footNoise > 0) this.footNoise -= dt;
    if (
      player.speed > 1 &&
      player.grounded &&
      d < (player.sprinting ? 22 : player.stance ? 4 : 10) &&
      !(this.footNoise > 0)
    ) {
      this.hear(player.p);
      this.footNoise = 0.9;
      game.radio?.say("noise", false);
    }
    if (
      this.missionGuard &&
      game.campaign?.stage < 10 &&
      d > 16 &&
      !(this.alert > 0)
    ) {
      this.stance = 0;
      const destination = this.home.clone();
      destination.z += Math.sin(game.time * 0.52 + this.home.x) * 2;
      const gait = this.moveTo(destination, 1.08, dt);
      rig.pose(dt, gait, 0, false, true, false, 0);
      return;
    }
    const goal = player.p.clone();
    goal.y += player.height * 0.7;
    const v = goal.clone().sub(origin),
      length = v.length();
    v.normalize();
    const facing =
      -Math.sin(rig.root.rotation.y) * v.x -
      Math.cos(rig.root.rotation.y) * v.z;
    const detects =
      d < 6 ||
      (facing > -0.27 &&
        d < (player.stance === 2 ? 14 : player.stance === 1 ? 26 : 39)) ||
      (this.alert > 0 && d < 49);
    const los = detects && w.trace(origin, v, length).d >= length - 0.04;
    if (this.missionGuard && game.campaign?.story) {
      this.suspicion = Math.max(
        0,
        Math.min(
          1,
          (this.suspicion || 0) +
            dt * (los ? 1.3 - player.stance * 0.32 : -0.42),
        ),
      );
      if (los && this.suspicion < 1 && !this.alert) {
        rig.pose(dt, 0, 0, false, true, false, 0);
        return;
      }
    }
    this.sees = los;
    if (los) {
      if (!this.alert) game.radio?.say("alert", false);
      if (!(this.radio > 0)) {
        for (const other of game.combat.actors)
          if (other !== this && other.p.distanceTo(p) < 32 && !other.sees)
            other.hear(player.p);
        this.radio = 1.6;
      }
      this.radio -= dt;
      this.alert = 8;
      this.last = player.p.clone();
    } else this.alert = Math.max(0, (this.alert || 0) - dt);
    let speed = 0,
      target;
    if (this.state === "hurt" && this.timer > 0) {
      rig.pose(dt, 0, 1, false, true, false, 0);
      return;
    }
    if (los && d < (this.sector ? 36 : 24)) {
      this.state = "attack";
      rig.root.lookAt(goal.x, p.y, goal.z);
      rig.root.rotateY(Math.PI);
      if (d > 7 && this.cool > 0.28 && this.stance !== 2) {
        const side = Math.sin(this.phase * 1.35) > 0 ? 1 : -1;
        const q = p
          .clone()
          .add(new V(v.z * side, 0, -v.x * side).multiplyScalar(1.65 * dt));
        q.y = w.sim.height(q.x, q.z);
        if (!w.blocked(q, 1.86)) {
          p.copy(q);
          speed = 1.65;
        }
      }
      this.stance =
        d > 12 && Math.sin(this.phase * 0.92) > 0.36 ? 2 : d > 6 ? 1 : 0;
      rig.pose(dt, speed, this.stance, true, true, false, 0);
      rig.align(goal);
      if (this.cool <= 0 && !this.mag) {
        this.cool = 2.5;
        this.mag = 30;
        return;
      }
      if (this.cool <= 0) {
        const muzzle = this.gun
          .getObjectByName("muzzle")
          .getWorldPosition(new V());
        const lane = muzzle.clone().sub(origin);
        if (
          w.trace(origin, lane.clone().normalize(), lane.length(), 0.04).d <
          lane.length()
        )
          return;
        const toTarget = goal.clone().sub(muzzle);
        if (
          w.trace(muzzle, toTarget.clone().normalize(), toTarget.length()).d <
          toTarget.length() - 0.03
        )
          return;
        this.mag--;
        this.volley = ((this.volley || 0) + 1) % 3;
        this.cool = this.volley ? 0.19 : 0.96 + Math.random() * 0.52;
        game.sound.play("shot", 0.39);
        game.fx?.shot(this.gun);
        game.effect(
          muzzle,
          muzzle.clone().addScaledVector(v, 0.08),
          0xffbd56,
          0.03,
          0.027,
        );
        if (
          Math.random() <
          0.48 - d * 0.007 - player.speed * 0.022 - player.stance * 0.04
        )
          game.hurt(7 + Math.random() * 6);
      }
    } else {
      if (this.alert > 0) {
        target = (this.last || player.p).clone();
        if (this.rank % 3 && d > 9) {
          const side = this.rank % 2 ? 1 : -1;
          target.x += v.z * side * 6;
          target.z -= v.x * side * 6;
        }
        speed = 4.28;
        this.state = "chase";
      } else if (this.state === "chase") {
        this.state = "search";
        this.timer = 3;
        this.path = [];
      } else if (this.state === "search" && this.timer > 0) {
        rig.root.rotation.y += Math.sin(this.phase * 3) * dt * 2;
      } else if (this.timer <= 0) {
        this.state = this.state === "patrol" ? "idle" : "patrol";
        this.timer = this.state === "idle" ? 1.6 : 4.5;
        this.patrol = this.home
          .clone()
          .add(new V(Math.sin(this.phase) * 5, 0, Math.cos(this.phase) * 6));
        this.path = [];
      }
      if (this.state === "patrol") {
        target = this.patrol;
        speed = 1.27;
      }
      if (target) speed = this.moveTo(target, speed, dt);
      this.stance = this.alert && !speed ? 1 : 0;
      if (
        speed &&
        d < 14 &&
        (this.stepClock = (this.stepClock || 0) - dt) <= 0
      ) {
        this.stepClock = 0.56;
        game.sound.play("step", 0.36);
      }
      rig.pose(dt, speed, this.stance, false, true, false, 0);
    }
  }
}
const newRing = new CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2);
