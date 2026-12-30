import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera } from "three";
import { Collision } from "../Web/collision.js";
import { Player } from "../Web/player.js";
const {
  instance: { exports: sim },
} = await WebAssembly.instantiate(readFileSync("docs/Build/island.wasm"));
globalThis.document = {};
const w = new Collision(sim);
w.scene = new Scene();
const make = () =>
  new Player(w, new PerspectiveCamera(), { dist: 3.4, mouse: 1 });
const step = (p, k = {}, n = 60) => {
  for (let i = 0; i < n; i++)
    p.step(
      1 / 60,
      { left: false, right: false, forward: true, back: false, ...k },
      true,
      () => {},
    );
};
let distances = [];
for (let k of [{ walk: true }, {}, { sprint: true }]) {
  let p = make();
  step(p, k);
  distances.push(-p.p.z);
}
assert(distances[0] < distances[1] && distances[1] < distances[2]);
const p = make();
p.jump();
step(p, {}, 15);
assert(p.p.y > 0.8);
step(p);
assert(p.grounded);
p.look(150, 40);
step(p, { aim: true });
assert(p.camera.fov < 40 && p.p.x > 0);
const free = make();
step(free, { free: true }, 1);
free.look(220, 0);
step(free, { free: true }, 18);
assert.equal(free.facing, 0);
step(free, {}, 60);
assert(Math.abs(free.yaw) < 0.015);
const q = make();
q.change(2);
w.add(0, 1.12, -1, 3, 0.36, 2);
step(q);
assert(!q.change(2));
assert(q.stance === 2);
step(q, {}, 145);
assert(q.change(2));
w.add(0, 1, -4, 4, 2, 0.3);
step(q, { sprint: true });
assert(q.p.z > -3.6);
console.log(
  "PASS movement, jump, aim, overhead clearance, crawl and wall. Distances in one second",
  distances,
);
