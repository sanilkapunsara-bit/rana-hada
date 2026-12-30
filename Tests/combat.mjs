import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera, Vector3 } from "three";
import { World, bases } from "../Web/world.js";
import { Combat } from "../Web/combat.js";
import { Game } from "../Web/game.js";
import { Player } from "../Web/player.js";
const {
  instance: { exports: sim },
} = await WebAssembly.instantiate(readFileSync("docs/Build/island.wasm"));
const defs = JSON.parse(
  readFileSync("docs/StreamingAssets/weapons.json"),
).weapons;
const w = new World(sim, new Scene());
const p = new Player(w, new PerspectiveCamera(), { dist: 3.4, mouse: 1 });
const g = Object.assign(Object.create(Game.prototype), {
  world: w,
  player: p,
  sound: { play() {} },
  effect() {},
  save() {},
  checkpoint: new Vector3(),
  keys: { forward: false, left: false, right: false, back: false },
  clock: 0,
  time: 0,
  safe: 0,
  dead: 0,
  damage: 0,
  noteTime: 0,
  effects: [],
  stepTime: 0,
  autosave: 0,
});
const c = (g.combat = new Combat(g, defs, {}));
const tick = (n) => {
  for (let i = 0; i < n; i++) g.update(1 / 60);
};
for (let i = 0; i < 49; i++) w.stream(p.p, 1);
tick(3);
const [a, b, m, guard] = c.actors;
const x = m.p.x;
const wall = w.add(0, 1, -0.44, 0.65, 2, 0.13);
c.shoot();
assert.equal(a.hp, 36, "muzzle blocked despite clear view");
w.remove(wall);
tick(30);
assert.notEqual(m.p.x, x);
c.shoot();
assert(a.hp <= 0);
tick(156);
assert(a.hp > 0);
c.select(3);
c.shoot();
assert.equal(c.projectiles.length, 1);
tick(30);
assert.equal(c.projectiles.length, 0, "rocket detonation");
assert(a.hp <= 0, "rocket damage");
tick(28);
c.shoot(5);
tick(120);
assert.equal(c.projectiles.length, 1);
tick(40);
assert.equal(c.projectiles.length, 0, "grenade timed detonation");
guard.p.set(0, 0, -26);
guard.alert = 0;
guard.state = "idle";
guard.timer = 2;
const cover = w.add(0, 1, -6, 4, 3, 0.3);
tick(5);
assert.equal(guard.state, "idle", "line of sight blocked");
w.remove(cover);
tick(6);
assert.equal(guard.state, "chase");
guard.p.set(0, 0, -15);
tick(3);
assert.equal(guard.state, "attack");
c.select(4);
c.shoot();
tick(20);
assert.equal(c.projectiles.length, 1);
guard.p.set(0, 0, -2);
tick(1);
assert.equal(c.projectiles.length, 0, "mine triggers");
assert(guard.hp <= 0, "mine damage");
g.hurt(300);
assert(p.hp === 0);
tick(184);
assert.equal(p.hp, 100);
g.hurt(12);
assert.equal(p.hp, 100);
for (const [x, z] of bases) {
  const loc = new Vector3(x, sim.height(x, z), z);
  for (let i = 0; i < 50; i++) w.stream(loc, 1);
  assert.equal(w.chunks.size, 49);
  assert(!w.blocked(loc, 1.84), "blocked spawn");
}
console.log(
  "PASS camera vs muzzle, moving target, rifle, RPG, fuse, LOS, AI chase and attack, mine, death, respawn protection, seven streaming regions",
);
