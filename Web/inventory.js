import { model } from "./weapons.js";
import { V } from "./rig.js";

// Slot order is independent of weapon IDs so each rifle keeps its own magazine.
const kg = [
  3.5, 3.65, 7.5, 5.8, 1, 0.42, 0.42, 3.6, 5.3, 5.5, 4.2, 3.8, 1, 3.4, 2.8, 2.6,
  0.12, 0.1, 0.55, 0.08,
];
const round = [
  0.016, 0.016, 0.022, 2.1, 1, 0.42, 0, 0.29, 0.025, 0.025, 0.021, 0.016, 0.01,
  0.012, 0.01, 0.01,
];
export function itemWeight(item) {
  if (!item) return 0;
  const { i, ammo } = item;
  if (i >= 16) return kg[i];
  return (i === 4 || i === 5 ? 0 : kg[i]) + round[i] * (ammo[0] + ammo[1]);
}
export function setupInventory(c, save) {
  c.maxWeight = 32;
  c.mission = save.mission ?? 1;
  c.defs = [
    ...c.defs,
    {
      title: "Field knife",
      capacity: 1,
      reserve: 0,
      delay: 0.55,
      range: 2.08,
      damage: 80,
    },
    {
      title: "Grenade launcher",
      capacity: 1,
      reserve: 5,
      delay: 0.76,
      damage: 120,
      range: 6,
      spread: 0.003,
      kick: 0.068,
      reload: 2.23,
    },
  ];
  // The original eight IDs are stable for existing saves.
  for (const [
    title,
    capacity,
    reserve,
    delay,
    damage,
    range,
    spread,
    kick,
    reload,
    automatic,
  ] of [
    ["AWP · Ember Drake", 5, 25, 1.32, 145, 360, 0.001, 0.086, 3, false],
    ["AWM", 5, 30, 1.12, 128, 350, 0.0012, 0.081, 2.92, false],
    ["SVD", 10, 50, 0.32, 82, 260, 0.003, 0.054, 2.3, false],
    ["AK-47", 30, 120, 0.102, 41, 145, 0.011, 0.034, 2.25, true],
    ["Service pistol", 15, 60, 0.19, 29, 75, 0.017, 0.024, 1.6, false],
    ["M16A4", 30, 120, 0.086, 34, 175, 0.006, 0.022, 2.1, true],
    ["MP4", 30, 120, 0.076, 26, 95, 0.012, 0.018, 2, true],
    ["Uzi", 32, 128, 0.071, 24, 74, 0.018, 0.023, 2.15, true],
  ])
    c.defs.push({
      title,
      capacity,
      reserve,
      delay,
      damage,
      range,
      spread,
      kick,
      reload,
      automatic,
    });
  for (let j = 0; j < 3; j++) c.defs[j].automatic = true;
  for (const [title, heal, si] of [
    ["Morphine", 30, "මෝෆීන්"],
    ["Bandages", 18, "වෙළුම් පටි"],
    ["First aid kit", 60, "ප්‍රථමාධාර කට්ටලය"],
    ["Painkiller pills", 12, "වේදනා නාශක"],
  ])
    c.defs.push({ title, heal, si });
  c.meds = save.meds || [0, 0, 0, 0];
  const old = save.drops ?? [];
  const defaults = [0, 1, 6, null, 4, 5];
  if (save.index === 2) defaults[0] = 2;
  const items =
    save.slots ??
    defaults.map((i) =>
      i === null || old.some((t) => t.i === i)
        ? null
        : {
            i,
            ammo: save.ammo?.[i] ?? [c.defs[i].capacity, c.defs[i].reserve],
          },
    );
  c.slots = items.map((t) =>
    t
      ? { i: t.i, ammo: [...t.ammo], mode: t.mode, gun: model(c.w.scene, t.i) }
      : null,
  );
  for (const t of old)
    c.ground(
      t.i,
      t.ammo ?? save.ammo?.[t.i] ?? [c.defs[t.i].capacity, 0],
      new V(...t.xyz),
    );
  if (!save.slots) {
    if (!old.some((t) => t.i === 3))
      c.ground(3, [1, 1], new V(1.36, 0.14, -0.55));
    c.ground(7, [1, 5], new V(-1.52, 0.12, -0.45));
    if (!old.some((t) => t.i === 2) && save.index !== 2)
      c.ground(2, [40, 40], new V(1.3, 0.14, 0.6));
  }
  if (!save.armory) {
    for (let i = 8; i < 16; i++) {
      const d = c.defs[i];
      c.ground(
        i,
        [d.capacity, d.reserve],
        new V(-3.9 + (i - 8) * 0.94, 0.15, 3.7),
      );
    }
    for (const [x, z] of [
      [2.45, -1.3],
      [97, -84],
      [52, -57],
    ])
      for (let k = 0; k < 4; k++) {
        const u = x + (k % 2) * 0.38,
          v = z + Math.floor(k / 2) * 0.38;
        c.ground(16 + k, [1, 0], new V(u, c.w.sim.height(u, v) + 0.09, v));
      }
  }
  const slot =
    save.slot ?? (save.index === -1 ? -1 : defaults.indexOf(save.index ?? 0));
  c.select(c.slots[slot] ? slot : -1);
}
