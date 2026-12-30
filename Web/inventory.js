import { model } from "./weapons.js";
import { V } from "./rig.js";

// Slot order is independent of weapon IDs so each rifle keeps its own magazine.
const kg = [3.5, 3.65, 7.5, 5.8, 1, 0.42, 0.42, 3.6];
const round = [0.016, 0.016, 0.022, 2.1, 1, 0.42, 0, 0.29];
export function itemWeight(item) {
  if (!item) return 0;
  const { i, ammo } = item;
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
    t ? { i: t.i, ammo: [...t.ammo], gun: model(c.w.scene, t.i) } : null,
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
  const slot =
    save.slot ?? (save.index === -1 ? -1 : defaults.indexOf(save.index ?? 0));
  c.select(c.slots[slot] ? slot : -1);
}
