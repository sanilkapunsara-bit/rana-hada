import * as T from "three";

import { part, joint, V } from "./rig.js";
const forts = [
  [-305, -174],
  [-295, 58],
  [-45, 282],
  [243, -266],
  [321, 228],
];
const posts = [
  [-330, -324],
  [-276, -60],
  [-320, -36],
  [-248, 284],
  [-326, 303],
  [-308, 163],
  [-94, -309],
  [-21, -302],
  [74, -325],
  [154, -277],
  [330, -310],
  [-60, -221],
  [44, -198],
  [139, -201],
  [316, -182],
  [-87, -73],
  [13, -107],
  [201, -108],
  [312, -73],
  [-84, 8],
  [181, 1],
  [335, 38],
  [-72, 92],
  [7, 115],
  [91, 94],
  [167, 67],
  [320, 130],
  [-83, 188],
  [61, 187],
  [137, 173],
  [188, 305],
  [292, 318],
];
export const sites = [...forts, ...posts].map(([x, z], i) => ({
  x,
  z,
  major: i < 5,
  id: i < 5 ? "HQ " + (i + 1) : "P" + String(i - 4).padStart(2, "0"),
}));
const cube = new T.BoxGeometry(),
  pipe = new T.CylinderGeometry(0.5, 0.5, 1, 10);
export function fortify(w, Batch, material) {
  for (const site of sites) {
    const { x, z, major } = site,
      b = new Batch(),
      height = (u, v) => w.sim.height(x + u, z + v);
    function block(
      u,
      v,
      y,
      width,
      h,
      d,
      color = 0x827b63,
      ground = height(u, v),
      solid = true,
      geo = cube,
      tilt = 0,
    ) {
      b.put(geo, color, x + u, ground + y, z + v, width, h, d, 0, tilt);
      if (solid) w.add(x + u, ground + y, z + v, width, h, d);
    }
    function bunker(u, v, face) {
      const y = height(u, v);
      for (const s of [-1, 1])
        block(u + s * 2, v, 0.75, 0.39, 3.5, 3.7, 0x645f51, y);
      block(u, v, 2.48, 4.8, 0.42, 4.1, 0x777264, y);
      for (let i = -2; i <= 2; i++)
        block(
          u + 0.9 * i,
          v + face * 1.6,
          2.85,
          0.86,
          0.28,
          0.7,
          0x727050,
          y,
          false,
        );
      for (const s of [-1, 1])
        block(
          u + s * 2.12,
          v + face * 1.81,
          1.05,
          0.18,
          2.45,
          0.16,
          0x514937,
          y,
          false,
        );
      block(u, v + face * 1.7, 0.02, 4, 1.82, 0.5, 0x666454, y);
      block(u, v + face * 1.7, 2, 4, 0.61, 0.44, 0x595b54, y);
      for (const s of [-1, 1])
        block(u + s * 1.56, v + face * 1.7, 1.4, 0.84, 1.14, 0.46, 0x777567, y);
    }
    // Two defensive belts with a break at the vehicle gate.
    for (const s of [-1, 1]) {
      bunker(s * (major ? 13 : 6), major ? 17 : 7, 1);
      for (const v of major ? [11, 23] : [12]) {
        for (let k = 0; k < (major ? 9 : 4); k++) {
          const u = s * (3 + 2 * k);
          block(u, v, 0.01, 1.94, 1.7, 0.59, 0x857458);
          block(u, v, 0.89, 1.96, 0.15, 0.67, 0x998567, undefined, false);
          for (const side of [-1, 1]) {
            block(
              u + side * 0.86,
              v,
              0.41,
              0.092,
              1.1,
              0.66,
              0x4c493d,
              undefined,
              false,
            );
            block(
              u + side * 0.49,
              v,
              1.03,
              0.93,
              0.18,
              0.54,
              0x786d47,
              undefined,
              false,
            );
          }
        }
      }
      const gate = major ? 23 : 12;
      block(s * 2, gate, 1, 0.19, 3, 0.19, 0x443c34);
      for (let k = 0; k < 5; k++)
        block(
          s * 2,
          gate,
          0.55 + k * 0.39,
          0.21,
          0.17,
          0.21,
          k % 2 ? 0xb34330 : 0xe0cc93,
          undefined,
          false,
        );
    }
    // Radio station, cross braces and aerial.
    const tower = major ? 13 : 6;
    for (const s of [-1, 1]) {
      block(s * 0.76, -6, tower / 2, 0.11, tower + 0.5, 0.11, 0x4a5048);
      for (let i = 0; i < tower; i++) {
        b.put(
          cube,
          i % 2 ? 0x8d4934 : 0xd4c19e,
          x,
          height(0, -6) + i + 0.5,
          z - 6,
          1.62,
          0.12,
          0.13,
        );
        b.put(
          cube,
          0x555744,
          x + s * 0.76,
          height(0, -6) + i + 0.5,
          z - 6,
          0.085,
          1.83,
          0.085,
          0,
          s * 1,
        );
      }
    }
    block(0, -6, tower + 0.85, 0.065, 2.7, 0.065, 0x333431, undefined, false);
    block(0, -6, tower + 2.2, 0.19, 0.21, 0.19, 0xfc5735, undefined, false);
    for (const u of major ? [-15, -6, 6, 15] : [-6, 6]) {
      for (const v of major ? [-14, -3] : [-4]) {
        const y = height(u, v),
          tan = u < 0 ? 0xa3997c : 0x827765;
        for (const s of [-1, 1]) {
          block(u + s * 3.2, v, 0.89, 0.24, 4.3, 6, tan, y);
          block(u + s * 2.12, v + 3, 0.89, 2.25, 4.3, 0.23, tan, y);
          block(
            u,
            v + s * 1.66,
            3.32,
            7.35,
            0.19,
            3.55,
            0x584a3b,
            y,
            false,
            cube,
            0.22 * s,
          );
        }
        block(u, v - 3, 0.89, 6.4, 4.3, 0.22, tan, y);
        block(u, v, 3, 6.8, 0.26, 6.3, 0x4f4433, y);
        block(u + 1, v, 0.42, 1.8, 0.84, 1.2, 0x444b32, y);
      }
    }
    if (major) {
      for (const s of [-1, 1]) {
        // Friendly rear emplacement facing the opposing checkpoint.
        bunker(s * 10, 46, -1);
        for (let k = 0; k < 5; k++)
          block(s * (3 + 2 * k), 40, 0.03, 1.96, 1.62, 0.65, 0x5e654d);
        block(s * 10, 46, 2.78, 1.1, 0.2, 0.24, 0x387daa, undefined, false);
        // Static artillery carriage and mortar pit.
        const u = s * 17,
          v = 5,
          y = height(u, v);
        block(u, v, 0.58, 2.4, 0.68, 3.35, 0x454b32, y);
        for (const t of [-1, 1])
          block(u + t * 1.18, v, 0.42, 0.43, 1.03, 3.25, 0x282923, y);
        block(u, v, 1.21, 1.85, 0.76, 1.86, 0x5a5e42, y);
        block(
          u,
          v + 1.84,
          2.22,
          0.24,
          4.38,
          0.24,
          0x343a29,
          y,
          false,
          pipe,
          1.13,
        );
        block(s * 6, 16, 0.1, 1.84, 0.36, 1.84, 0x454738);
        block(
          s * 6,
          16,
          0.86,
          0.23,
          1.48,
          0.23,
          0x34392f,
          undefined,
          false,
          pipe,
          0.48,
        );
      }
    }
    const mesh = b.build(w.scene, material);
    (w.posts ??= []).push({ site, mesh });
  }
}
function drone(scene) {
  const root = joint(scene);
  part(root, 0x252827, 0, 0, 0, 0.64, 0.21, 0.4);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      part(
        root,
        0x33372f,
        i * 0.35,
        0,
        j * 0.29,
        0.85,
        0.078,
        0.09,
      ).rotation.y = -i * j * 0.68;
      part(root, 0x292d24, i * 0.65, 0.08, j * 0.51, 0.68, 0.017, 0.68, pipe);
    }
  part(root, 0xc24924, 0, -0.13, -0.18, 0.095, 0.084, 0.09);
  return root;
}
export class Front {
  constructor(combat, Actor) {
    this.Actor = Actor;
    this.c = combat;
    this.sectors = sites.map((s) => ({ ...s, losses: new Map(), next: 0 }));
    this.allies = [];
    this.scan = 0;
  }
  activate(s) {
    const { w, actors } = this.c;
    s.team = [];
    const offsets = s.major
      ? [
          [0, 20],
          [4, 18],
          [-4, 18],
          [9, 14],
          [-9, 14],
          [-13, 17],
          [13, 17],
          [0, 7],
          [7, 5],
          [-7, 5],
          [12, 2],
          [-12, 2],
          [0, -11],
          [10, -17],
          [-10, -17],
          [6, 8],
          [-6, 8],
          [-10, 46],
          [10, 46],
          [0, 42],
          [-5, 43],
          [5, 43],
        ]
      : [
          [0, 8],
          [-6, 7],
          [6, 7],
          [0, -2],
        ];
    offsets.forEach(([x, z], i) => {
      const friendly = z > 35;
      let u = x + s.x,
        v = z + s.z;
      for (
        let j = 0;
        j < 24 && w.blocked(new V(u, w.sim.height(u, v), v), 1.85);
        j++
      ) {
        u = s.x + x + Math.sin(j) * j * 0.22;
        v = s.z + z + Math.cos(j) * j * 0.22;
      }
      const a = new this.Actor(
        w,
        u,
        v,
        friendly ? "ally" : "guard",
        s.id + "-" + i,
      );
      a.line = s.major;
      a.sentry = friendly;
      a.sector = s;
      a.rank = i;
      a.rig.root.rotation.y = friendly ? 0 : Math.PI;
      a.hp = 100;
      if (s.losses.get(i) > this.c.game.clock) {
        a.hp = 0;
        a.timer = s.losses.get(i) - this.c.game.clock;
        a.gun.visible = false;
      }
      s.team.push(a);
      (friendly ? this.allies : actors).push(a);
    });
    if (s.major) s.drone = drone(w.scene);
  }
  retire(s) {
    for (const a of s.team) {
      if (a.hp <= 0)
        s.losses.set(a.rank, this.c.game.clock + Math.max(0, a.timer));
      const list = a.sentry ? this.allies : this.c.actors;
      list.splice(list.indexOf(a), 1);
      a.rig.root.removeFromParent();
      a.rig.skin?.children[0]?.skeleton.dispose();
    }
    s.team = null;
    s.drone?.removeFromParent();
    s.drone = null;
  }
  tick(dt) {
    const { game, p, w } = this.c;
    this.scan -= dt;
    for (const s of this.sectors) {
      if (this.scan <= 0) {
        const d = Math.hypot(p.p.x - s.x, p.p.z - s.z - (s.major ? 12 : 0));
        if (!s.team && d < (s.major ? 118 : 96)) this.activate(s);
        if (s.team && d > 142) this.retire(s);
        if (!s.team && s.major && game.clock > s.next) {
          s.next = game.clock + 3 + Math.random() * 4;
          const casualty =
            Math.random() < 0.5
              ? Math.floor(Math.random() * 7)
              : 17 + Math.floor(Math.random() * 5);
          s.losses.set(casualty, game.clock + 14);
        }
      }
      if (!s.team || !s.major) continue;
      const t = game.time * 0.32 + s.x;
      s.drone.position.set(
        s.x + 19 * Math.sin(t),
        w.sim.height(s.x, s.z) + 14 + Math.sin(t * 2),
        s.z + 13 + 20 * Math.cos(t),
      );
      s.drone.rotation.y = t;
      if (game.clock > s.next) {
        s.next = game.clock + 2;
        const pos = s.drone.position,
          delta = p.p.clone().sub(pos),
          d = delta.length();
        if (
          d < 34 &&
          p.stance !== 2 &&
          w.trace(pos, delta.normalize(), d).d >= d - 0.4
        )
          for (const a of s.team) if (a.guard) a.hear(p.p);
      }
    }
    if (this.scan <= 0) this.scan = 0.38;
    for (const a of this.allies) a.tick(dt, game);
  }
}
