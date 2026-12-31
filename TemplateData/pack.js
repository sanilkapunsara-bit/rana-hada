export function inventory(game, box, redraw, resume, pretty) {
  const c = game.combat,
    si = game.cfg.lang === "si";
  function node(parent, tag, name, str) {
    const el = document.createElement(tag);
    el.className = name;
    if (str != null) el.textContent = str;
    parent.append(el);
    return el;
  }
  const ground = node(box, "section", "ground"),
    load = node(box, "section", "loadout");
  node(ground, "h3", "", si ? "බිම ඇති දෑ" : "Ground");
  const filter = node(ground, "select", "filter");
  filter.setAttribute("aria-label", si ? "වර්ගය" : "Ground items");
  const categories = si
    ? ["සියල්ල", "රයිෆල්", "විදින", "වෙනත්"]
    : ["All", "Rifles", "Launchers", "Other"];
  for (const title of categories) node(filter, "option", "", title);
  ground.append(game.portrait());
  const list = node(ground, "div", "groundList");
  const reasons = {
    "Slot occupied": "ඉඩ නැත",
    "Too heavy": "බර වැඩියි",
    "Move closer": "ළඟට යන්න",
  };
  for (const t of c.nearby) {
    const reason = c.canTake(t),
      take = node(list, "button", "take");
    take.dataset.group =
      t.i < 3 || (t.i >= 8 && t.i <= 15) ? 1 : t.i === 3 || t.i === 7 ? 2 : 3;
    take.append(game.portrait(t.g));
    node(
      take,
      "span",
      "",
      ((si && c.defs[t.i].si) || c.defs[t.i].title) +
        "   ·   " +
        game.mass(t).toFixed(1) +
        " kg",
    );
    node(
      take,
      "small",
      "",
      reason ? (si ? reasons[reason] : reason) : si ? "ගන්න" : "Take  +",
    );
    take.disabled = !!reason;
    take.onclick = () => {
      c.interact(t);
      redraw();
    };
  }
  const hint = node(ground, "div", "groundHint");
  filter.onchange = () => {
    for (const row of list.children)
      row.hidden =
        filter.selectedIndex !== 0 &&
        Number(row.dataset.group) !== filter.selectedIndex;
    hint.textContent = list.querySelector(".take:not([hidden])")
      ? si
        ? "ඉඩ ලබාගැනීමට ආයුධයක් බිම තබන්න"
        : "Drop a weapon to free its slot"
      : si
        ? "අසල භාණ්ඩ නැත"
        : "No items nearby";
  };
  filter.onchange();
  const gear = node(load, "div", "gear");
  for (const [key, title] of Object.entries({
    uniform: "Uniform",
    vest: "Vest",
    pack: "Carrier",
    helmet: "Helmet",
    optics: "Optics",
    night: "Night vision",
    empty: "",
  })) {
    const cell = node(gear, "div", "gearCell " + key);
    cell.title = title;
    if (["uniform", "vest", "pack", "helmet"].includes(key))
      cell.append(game.portrait(key));
  }
  const supplies = node(load, "div", "supplies"),
    weapons = node(load, "div", "weapons");
  const names = si
    ? ["ප්‍රධාන", "අමතර", "පිහිය", "විදිනය", "බිම් බෝම්බ", "අත් බෝම්බ"]
    : ["Primary", "Secondary", "Knife", "Launcher", "Mine", "Grenades"];
  function slot(parent, j, style) {
    const item = c.slots[j],
      row = node(
        parent,
        "div",
        "slot " + style + (j === c.slot ? " equipped" : ""),
      );
    const use = node(row, "button", "equip");
    const key = pretty(game.cfg.keys["slot" + (j + 1)]);
    const title = item ? c.defs[item.i].title : names[j];
    use.title = key + "   " + names[j] + "   " + title;
    use.disabled = !item;
    node(use, "span", "itemName", title);
    if (item) {
      use.append(game.portrait(item.gun));
      use.title += "   ·   " + game.mass(item).toFixed(1) + " kg";
      if (j !== 2)
        node(
          use,
          "span",
          "quantity",
          j > 3 ? item.ammo[0] : item.ammo.join(" / "),
        );
      use.onclick = () => {
        c.select(j);
        resume();
      };
      const drop = node(row, "button", "discard", "↓");
      drop.title = (si ? "තබන්න" : "Drop") + " " + title;
      drop.setAttribute("aria-label", drop.title);
      drop.onclick = () => {
        c.drop(j);
        redraw();
      };
    }
    if (style === "weapon") {
      const strip = node(row, "div", "fittings");
      for (const kind of ["muzzle", "light", "sight", "rail", "magazine"]) {
        const cell = node(strip, "div", kind);
        if (!item || j === 3) continue;
        if (kind === "magazine") {
          cell.style.setProperty(
            "--fill",
            (item.ammo[0] / c.defs[item.i].capacity) * 100 + "%",
          );
          cell.title = item.ammo[0] + " / " + c.defs[item.i].capacity;
          node(cell, "i", "mag");
        } else if (kind === "sight" && item.i === 1) node(cell, "i", "scope");
        else if (kind === "muzzle") node(cell, "i", "tube");
      }
    }
  }
  for (const j of [0, 3, 1]) slot(weapons, j, "weapon");
  for (const j of [4, 5]) slot(supplies, j, "utility");
  for (const j of [0, 1, 3]) {
    const item = c.slots[j];
    if (!item) continue;
    const row = node(supplies, "div", "reserve");
    node(row, "i", "mag");
    node(
      row,
      "span",
      "",
      c.defs[item.i].title + "   ·   " + (si ? "අමතර පතොරම්" : "Reserve rounds"),
    );
    node(row, "span", "", item.ammo[1]);
  }
  if (c.meds.some(Boolean)) {
    node(
      supplies,
      "div",
      "medTitle",
      (si ? "සෞඛ්‍යය" : "Health") + "   " + Math.ceil(game.player.hp) + " / 100",
    );
    c.meds.forEach((n, j) => {
      if (!n) return;
      const def = c.defs[16 + j],
        button = node(supplies, "button", "medUse");
      node(button, "span", "", "✚   " + (si ? def.si : def.title) + "  × " + n);
      node(button, "span", "", (si ? "භාවිතය" : "Use") + "  +" + def.heal);
      button.disabled =
        !!game.player.busy || game.player.hp >= 100 || game.player.hp <= 0;
      button.onclick = () => {
        if (c.useMed(j)) resume();
        else redraw();
      };
    });
  }
  const kit = node(load, "div", "kit");
  const chart = node(kit, "button", "mapItem");
  chart.title = si ? "උපාය සිතියම" : "Tactical map";
  chart.setAttribute("aria-label", chart.title);
  chart.onclick = () => {
    resume();
    if (!game.mapOpen) game.action("map", true);
  };
  node(chart, "span", "miniChart");
  node(kit, "div", "radio");
  node(kit, "div", "compass");
  slot(kit, 2, "blade");
  const bar = node(load, "div", "burden");
  const progress = node(bar, "progress", "");
  progress.max = c.maxWeight;
  progress.value = c.weight;
  node(bar, "span", "", c.weight.toFixed(1) + " / " + c.maxWeight + " kg");
  game.inventoryView();
  game.save();
}
