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
  constructor(w, x, z, kind = "guard") {
    this.w = w;
    this.kind = kind;
    this.guard = kind === "guard";
    this.home = new V(x, w.sim.height(x, z), z);
    this.rig = new Soldier(w.scene, this.guard);
    const g = this.rig.root;
    if (!this.guard) {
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
    } else part(this.rig.grip, 0x292b23, 0, 0, -0.24, 0.1, 0.127, 0.84);
    this.p = g.position.copy(this.home);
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
  tick(dt, game) {
    const { p, w, rig } = this,
      player = game.player,
      d = p.distanceTo(player.p);
    rig.root.visible = d < 112;
    if (d > 113) return;
    this.timer -= dt;
    this.cool -= dt;
    this.phase += dt;
    this.replan -= dt;
    if (this.hp <= 0) {
      if (this.guard) rig.pose(dt, 0, 0, false, true, false, 0, true);
      else rig.root.rotation.x = Math.max(-1.5, rig.root.rotation.x - dt * 6);
      if (this.timer <= 0 && (!this.guard || d > 20)) {
        this.hp = this.guard ? 100 : 36;
        p.copy(this.home);
        rig.root.rotation.x = 0;
        this.state = "idle";
        this.alert = 0;
      }
      return;
    }
    if (!this.guard) {
      if (this.kind === "slider") p.x = this.home.x + Math.sin(this.phase) * 3;
      return;
    }
    if (d > 76) return;
    const origin = p.clone();
    origin.y += 1.41;
    const goal = player.p.clone();
    goal.y += player.height * 0.7;
    const v = goal.clone().sub(origin),
      length = v.length();
    v.normalize();
    const detects =
      d < (player.stance === 2 ? 13 : player.stance === 1 ? 22 : 32) ||
      (this.alert > 0 && d < 49);
    const los = detects && w.trace(origin, v, length).d >= length - 0.04;
    if (los) {
      this.alert = 4;
      this.last = player.p.clone();
    } else this.alert = Math.max(0, (this.alert || 0) - dt);
    let speed = 0,
      target;
    if (this.state === "hurt" && this.timer > 0) {
      rig.pose(dt, 0, 1, false, true, false, 0);
      return;
    }
    if (los && d < 22) {
      this.state = "attack";
      rig.root.lookAt(goal.x, p.y, goal.z);
      rig.root.rotateY(Math.PI);
      if (this.cool <= 0) {
        this.cool = 0.92 + Math.random() * 0.6;
        game.sound.play("shot", 0.39);
        game.effect(origin, goal, 0xffbd56, 0.07);
        if (Math.random() < 0.66) game.hurt(7 + Math.random() * 6);
      }
    } else {
      if (this.alert > 0) {
        target = this.last || player.p;
        speed = 3.05;
        this.state = "chase";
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
      if (target) {
        if (this.path.length && p.distanceTo(this.path.at(-1)) < 0.39)
          this.path.pop();
        let dest = this.path.at(-1) || target;
        const dir = dest.clone().sub(p);
        dir.y = 0;
        if (dir.length() < 0.28) speed = 0;
        const q = p.clone().addScaledVector(dir.normalize(), dt * speed);
        q.y = w.sim.height(q.x, q.z);
        if (!w.blocked(q, 1.86)) {
          p.copy(q);
          rig.root.rotation.y = Math.atan2(-dir.x, -dir.z);
        } else if (this.replan < 0) {
          this.path = route(w, p, target);
          this.replan = 1.15;
        }
      }
    }
    rig.pose(dt, speed, 0, this.state === "attack", true, false, 0);
  }
}
const newRing = new CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2);
