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
  const ground = node(box, "section", "locker"),
    preview = node(box, "section", "operator"),
    load = node(box, "section", "locker");
  node(ground, "h3", "", si ? "බිම ඇති දෑ" : "Ground");
  const list = node(ground, "div", "groundList");
  const reasons = {
    "Slot occupied": "ඉඩ නැත",
    "Too heavy": "බර වැඩියි",
    "Move closer": "ළඟට යන්න",
  };
  for (const t of c.nearby) {
    const reason = c.canTake(t);
    const take = node(list, "button", "take");
    take.append(game.portrait(t.g));
    node(take, "b", "", c.defs[t.i].title);
    node(take, "span", "", game.mass(t).toFixed(1) + " kg");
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
  if (!list.children.length)
    node(list, "p", "", si ? "අසල භාණ්ඩ නැත" : "No items nearby");
  node(
    ground,
    "p",
    "hint",
    si
      ? "ඉඩ ලබාගැනීමට ආයුධයක් බිම තබන්න."
      : "Drop a weapon to free its slot. Move within 2 m to pick up an item.",
  );
  node(preview, "h3", "", si ? "සෙබළා" : "Operator");
  preview.append(game.portrait());
  const loadbar = node(preview, "div", "burden");
  node(loadbar, "b", "", si ? "බර" : "Carried weight");
  node(loadbar, "span", "", c.weight.toFixed(1) + " / " + c.maxWeight + " kg");
  const progress = node(loadbar, "progress", "");
  progress.max = c.maxWeight;
  progress.value = c.weight;
  node(load, "h3", "", si ? "රැගෙන යන දෑ" : "Equipment");
  const names = si
    ? ["ප්‍රධාන", "අමතර", "පිහිය", "රොකට් විදිනය", "බිම් බෝම්බ", "අත් බෝම්බ"]
    : ["Primary", "Secondary", "Knife", "Launcher", "Mine", "Grenades"];
  for (const [j, item] of c.slots.entries()) {
    const row = node(load, "div", "slot" + (j === c.slot ? " equipped" : ""));
    const use = node(row, "button", "equip");
    const label = node(use, "div", "");
    node(
      label,
      "small",
      "",
      pretty(game.cfg.keys["slot" + (j + 1)]) + "  /  " + names[j],
    );
    node(label, "b", "", item ? c.defs[item.i].title : si ? "හිස්" : "Empty");
    use.disabled = !item;
    if (!item) continue;
    use.append(game.portrait(item.gun));
    node(
      use,
      "span",
      "",
      (item.i === 6 ? "" : item.ammo.join(" / ") + "\n") +
        game.mass(item).toFixed(1) +
        " kg",
    );
    use.onclick = () => {
      c.select(j);
      resume();
    };
    const drop = node(row, "button", "discard", si ? "තබන්න" : "Drop");
    drop.setAttribute(
      "aria-label",
      drop.textContent + " " + c.defs[item.i].title,
    );
    drop.onclick = () => {
      c.drop(j);
      redraw();
    };
  }
  game.save();
}
