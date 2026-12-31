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
assert.equal(p.rig.rack.children.length, 1);
assert.equal(p.rig.sheath.children[0], c.slots[2].gun);
c.select(1);
assert.equal(p.rig.rack.children[0], c.slots[0].gun);
c.select(0);
const pk = c.nearby.find((t) => t.i === 2),
  rocket = c.nearby.find((t) => t.i === 3),
  gl = c.nearby.find((t) => t.i === 7);
assert.equal(c.canTake(pk), "Slot occupied");
assert(c.interact(rocket));
assert.equal(c.canTake(gl), "Slot occupied");
c.drop(1);
assert.equal(c.canTake(pk), "Too heavy");
assert.equal(c.interact(pk), false);
assert(c.nearby.includes(pk));
c.drop(3);
assert(c.interact(pk));
assert.equal(c.slots[1].i, 2);
c.drop(1);
assert(c.interact(c.nearby.find((t) => t.i === 1)));
assert(c.interact(gl));
c.shoot();
assert.equal(c.projectiles[0].i, 7);
assert(
  c.projectiles[0].g.position.distanceTo(
    c.equipped.gun.getObjectByName("muzzle").getWorldPosition(new Vector3()),
  ) < 1e-6,
);
tick(180);
assert(!c.projectiles.length);
c.drop(3);
c.select(0);
let tracer;
g.effect = (from, to, color) => {
  if (color === 0xffdb84) tracer = from.clone();
};

const x = m.p.x;
const wall = w.add(0, 1, -0.44, 0.65, 2, 0.13);
c.shoot();
assert.equal(a.hp, 36, "muzzle blocked despite clear view");
assert(!tracer);
w.remove(wall);
tick(30);
assert.notEqual(m.p.x, x);
c.shoot();
assert(a.hp <= 0);
assert(
  tracer.distanceTo(
    c.equipped.gun.getObjectByName("muzzle").getWorldPosition(new Vector3()),
  ) < 1e-6,
);
tick(156);
assert(a.hp > 0);
assert.equal(c.interact(c.nearby.find((t) => t.i === 3)), true);
c.select(3);
c.shoot();
assert.equal(c.projectiles.length, 1);
tick(30);
assert.equal(c.projectiles.length, 0, "rocket detonation");
assert(a.hp <= 0, "rocket damage");
tick(28);
c.shoot(5);
assert(c.throwing);
tick(28);
assert(!c.throwing);
tick(120);
assert.equal(c.projectiles.length, 1);
tick(40);
assert.equal(c.projectiles.length, 0, "grenade timed detonation");
// Isolate guard perception from other actors' gunfire and radio calls.
const squad = c.friends.splice(0);
for (const other of c.actors)
  if (other.guard && other !== guard) {
    other.p.set(310, 0, 310);
  }
guard.hp = 100;
guard.gun.visible = true;
guard.p.set(0, 0, -26);
guard.alert = 0;
guard.rig.root.rotation.y = Math.PI;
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
// Keep the looter alive through the mine blast. Death is tested separately below.
g.safe = 1;
tick(1);
g.safe = 0;
assert(p.hp > 0);
assert.equal(c.projectiles.length, 0, "mine triggers");
assert(guard.hp <= 0, "mine damage");
assert(!guard.gun.visible);
const dropped = c.drops.at(-1);
assert.equal(dropped.i, guard.weapon);
assert.equal(dropped.ammo[0], guard.mag);
p.p.copy(guard.p);
assert.equal(c.canTake(dropped), "Slot occupied");
c.drop(1);
assert(c.interact(dropped));
assert(!c.drops.includes(dropped));
assert.equal(c.equipped.gun, dropped.g);
assert(c.weight <= c.maxWeight);
p.p.set(0, 0, 0);
g.hurt(300);
assert(p.hp === 0);
tick(184);
assert.equal(p.hp, 100);
g.hurt(12);
assert.equal(p.hp, 100);
// Restore the team and verify a real cover destination and shared combat.
c.friends.push(...squad);
p.p.set(-12, 0, -2);
for (const a of squad) {
  a.cover = null;
  a.hold = 0;
  a.path = [];
  a.p.copy(p.p);
  a.p.z += 1;
}
tick(360);
assert(
  squad[0].cover && squad[0].p.distanceTo(squad[0].cover) < 1.5,
  "ally reached cover inside a building",
);
guard.hp = 100;
guard.gun.visible = true;
guard.p.set(-12, 0, -3);
const random = Math.random;
try {
  Math.random = () => 0.2;
  g.safe = 20;
  tick(300);
  assert(guard.hp <= 0, "squad defeated a visible threat");
} finally {
  Math.random = random;
}
for (const [x, z] of bases) {
  const loc = new Vector3(x, sim.height(x, z), z);
  for (let i = 0; i < 50; i++) w.stream(loc, 1);
  assert.equal(w.chunks.size, 49);
  assert(!w.blocked(loc, 1.84), "blocked spawn");
}
console.log(
  "PASS camera vs muzzle, moving target, rifle, RPG, fuse, LOS, AI chase and attack, mine, death, respawn protection, seven streaming regions",
);

const sectors = c.front.sectors;
assert.equal(sectors.filter((s) => s.major).length, 5);
assert.equal(sectors.filter((s) => !s.major).length, 32);
const originalActors = c.actors.filter((a) => !a.sector).length;
for (const sector of sectors) {
  const { x, z, major } = sector;
  assert(sim.water(x, z) > 8, "dry post " + sector.id);
  p.p.set(x, sim.height(x, z + 30), z + 30);
  c.front.tick(0.5);
  assert.equal(sector.team.length, major ? 22 : 4, sector.id);
  assert.equal(sector.team.filter((a) => a.sentry).length, major ? 5 : 0);
  for (const a of sector.team)
    assert(!w.blocked(a.p, 1.85), sector.id + " blocked " + a.rank);
}
p.p.set(489, sim.height(489, 489), 489);
c.front.tick(1);
assert.equal(c.actors.length, originalActors);
assert.equal(c.front.allies.length, 0);
console.log("PASS 32 posts, five strongholds, defenders and sector unloading");
