import { Vector3 as V, CylinderGeometry, MathUtils as M } from "three";
import { joint, part } from "./rig.js";

const marks = [
  [97, -84, 1.9, "Bunker", "බංකරය"],
  [103, -98, 10, "Radio tower", "කුලුන"],
  [85, -89, 3, "Command", "මූලස්ථානය"],
];
const dialogue = {
  flight: [
    [
      "Ravin",
      "Raven Two vanished three days ago. His code came through last night.",
      "රේවන් ටූ අතුරුදන් වෙලා දවස් තුනයි. ඊයේ රෑ ඔහුගේ කේතය ලැබුණා.",
    ],
    ["Kavi", "Could he still be alive?", "ඔහු තාම ජීවතුන් අතරද?"],
    ["Ravin", "That's what we're here to find out.", "අපි ආවේ ඒක සොයන්නයි."],
  ],
  truck: [
    [
      "Kavi",
      "That's one of ours. Look at the radio.",
      "මේ අපේ වාහනයක්. රේඩියෝව බලන්න.",
    ],
    ["Dev", "The signal is coming from the ridge.", "සංඥාව එන්නේ කඳු මුදුනෙන්."],
  ],
  evidence: [
    [
      "Kavi",
      "That's my brother's tag. I gave it to him myself.",
      "ඒ මගේ සහෝදරයාගේ හැඳුනුම් තහඩුව. ඒක දුන්නේ මමයි.",
    ],
    [
      "Raven Two",
      "If anyone can hear this… we're still alive.",
      "කාට හරි මේක ඇහෙනවා නම්… අපි තවමත් ජීවතුන් අතර.",
    ],
    [
      "Ravin",
      "Command, we have evidence of survivors.",
      "මූලස්ථානය, දිවි ගලවා ගත් අය ඉන්න බවට සාක්ෂි හමු වුණා.",
    ],
  ],
  outro: [
    [
      "Raven Two",
      "Kavi… can you hear me? They're moving us tonight.",
      "කවී… මාව ඇහෙනවද? අද රෑ අපිව ගෙනියනවා.",
    ],
    ["Kavi", "Raven Two? Is that you?", "රේවන් ටූ? ඒ ඔයාද?"],
    ["Dev", "Captain, that was live.", "කැප්ටන්, ඒක සජීවී පණිවිඩයක්."],
    ["Ravin", "Get Command on the radio. Now.", "දැන්ම මූලස්ථානය අමතන්න."],
  ],
};
export function props(c) {
  const truck = joint(c.g.scene);
  truck.position.copy(c.point(92, -48));
  const box = (color, ...args) => part(truck, color, ...args);
  box(0x343627, 0, 0.65, 0, 2, 0.43, 4.28);
  box(0x5c5d40, 0, 1.1, -1.61, 2, 0.57, 1.1);
  box(0x233338, 0, 1.55, -0.32, 1.96, 1.26, 1.5);
  box(0x535940, 0, 2.23, -0.32, 2.08, 0.13, 1.64);
  box(0x46482f, 0, 1, 1.3, 2, 0.37, 1.6);
  const tire = new CylinderGeometry(0.5, 0.5, 1, 16);
  for (const s of [-1, 1]) {
    box(0x575941, 0.99 * s, 1.2, 1.32, 0.13, 0.6, 1.6);
    box(0x4a5236, s, 1.25, -0.29, 0.1, 0.7, 1.62);
    for (const z of [-1.42, 1.42])
      box(0x22211c, s, 0.48, z, 0.93, 0.31, 0.93, tire).rotation.z =
        Math.PI / 2;
    for (const z of [-1, 0.39]) box(0x46482f, s, 1.7, z, 0.08, 0.99, 0.1);
  }
  box(0x232a23, 0.7, 1.32, 1.81, 0.36, 0.27, 0.22);
  box(0x22221f, 0.81, 1.61, 1.81, 0.018, 0.48, 0.018);
  c.g.world.add(92, truck.position.y + 1, -48, 2.25, 2.4, 4.28);
  const table = joint(c.g.scene);
  table.position.copy(c.point(85, -92));
  const put = (color, ...args) => part(table, color, ...args);
  put(0x705039, 0, 0.86, 0, 1.7, 0.11, 0.82);
  for (const x of [-0.7, 0.7]) put(0x483322, x, 0.39, 0, 0.1, 0.88, 0.69);
  put(0x303429, 0.41, 1.03, 0, 0.41, 0.23, 0.28);
  put(0xb1b3a2, -0.02, 0.93, 0.1, 0.079, 0.018, 0.129);
  put(0xe4d1a6, -0.37, 0.93, 0.06, 0.31, 0.012, 0.27).rotation.y = 0.16;
  put(0x665a41, -0.37, 0.94, 0.06, 0.24, 0.012, 0.21).rotation.y = 0.16;
  c.g.world.add(85, table.position.y + 0.45, -92, 1.7, 0.92, 0.82);
}
export function fresh() {
  return {
    time: 0,
    found: [],
    shots: 0,
    hits: 0,
    damage: 0,
    alerts: 0,
    eliminated: 0,
    intel: 0,
    truck: false,
  };
}
export function objective(c) {
  const s = c.story;
  switch (c.stage) {
    case 8:
      return !s.truck
        ? [94, -47, "Investigate the vehicle · E", "වාහනය බලන්න · E"]
        : [97, -58, "Reach the observation point", "නිරීක්ෂණ ස්ථානයට යන්න"];
    case 9:
      return [97, -85, "Scan the three landmarks · N", "ඉලක්ක තුන හඳුනාගන්න · N"];
    case 10:
      return [
        85,
        -90.5,
        "Search the command building · E",
        "මූලස්ථානය පරීක්ෂා කරන්න · E",
      ];
    case 11:
      return [
        97,
        -82.5,
        "Bunker   /   Hold E    ·    C4 × 2",
        "බංකරය   /   E ඔබාගෙන සිටින්න · C4 × 2",
      ];
    case 12:
      return [
        103,
        -96.5,
        "Tower   /   Hold E    ·    C4 × 1",
        "කුලුන   /   E ඔබාගෙන සිටින්න · C4 × 1",
      ];
    case 13:
      return [97, -37, "Board Eagle One · E", "හෙලිකොප්ටරයට නගින්න · E"];
  }
}
export function context(c) {
  const g = c.g,
    s = c.story;
  if (c.stage === 7 && c.distance < 2.6) {
    c.story = fresh();
    c.interact();
    return true;
  }
  if (!s || c.distance > 2.6) return false;
  if (c.stage === 8 && !s.truck) {
    s.truck = true;
    s.intel++;
    c.line = "truck";
    c.lineStart = c.elapsed;
    g.save();
    return true;
  }
  if (c.stage === 10 && g.player.p.z < -89.2) {
    s.intel += 3;
    c.film = "evidence";
    c.elapsed = 0;
    for (const k in g.keys) g.keys[k] = false;
    return true;
  }
  if (c.stage === 13) {
    c.interact();
    return true;
  }
  return c.stage === 11 || c.stage === 12;
}
export function advance(c, dt) {
  const s = c.story,
    g = c.g,
    p = g.player;
  s.time += dt;
  if (g.combat.detected && !c.detected) s.alerts++;
  c.detected = g.combat.detected;
  if (c.stage === 8 && s.truck && c.distance < 4) c.go(9);
  if (c.stage === 9) {
    let watching = -1;
    if (g.binoculars)
      marks.forEach(([x, z, h], i) => {
        const delta = c
            .point(x, z)
            .add(new V(0, h, 0))
            .sub(g.camera.position),
          len = delta.length();
        if (
          !s.found.includes(i) &&
          delta.normalize().dot(p.forward) > 0.995 &&
          g.world.trace(g.camera.position, delta, len).d > len - 4
        )
          watching = i;
      });
    c.progress = watching === -1 || c.mark !== watching ? 0 : c.progress + dt;
    c.mark = watching;
    if (c.progress > 1.1) {
      s.found.push(watching);
      c.progress = 0;
      g.sound.play("handle");
      g.save();
    }
    if (s.found.length === 3) c.go(10);
  }
  if (c.stage === 11 || c.stage === 12) {
    if (c.countdown > 0) {
      c.countdown -= dt;
      if (c.countdown <= 0) {
        c.destroy(true);
        c.go(13);
      }
      return;
    }
    const hold = g.keys.leanRight && c.distance < 2.6 && !g.mapOpen;
    c.progress = hold ? c.progress + dt : 0;
    if (hold) {
      p.rig.arms[0].arm.rotation.x = 1.22 + 0.15 * Math.sin(c.progress * 5);
      p.rig.arms[0].fore.rotation.x = 0.38;
    }
    if (c.progress >= 2.4) {
      g.sound.play("handle");
      c.progress = 0;
      if (c.stage === 11) c.go(12);
      else c.countdown = 5;
    }
  }
}
export function overlay(c, label, W, H, si) {
  const g = c.g,
    s = c.story;
  if (!s) return;
  const pick = (en, local) => (si ? local : en);
  let key = c.film || c.line,
    t = c.film ? c.elapsed : c.elapsed - c.lineStart;
  const line = dialogue[key]?.[Math.floor(t / (key === "flight" ? 2.25 : 3))];
  if (c.film === "flight" && t < 2) {
    const ctx = g.hud;
    ctx.fillStyle = "rgba(4,7,8," + (1 - M.smoothstep(t, 0.8, 2)) + ")";
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = M.smoothstep(t, 0, 0.5) * (1 - M.smoothstep(t, 1.4, 2));
    label("OPERATION SILENT DAWN", W / 2, H * 0.47, 36);
    label(
      "SECTOR 07    /    EASTERN JUNGLE    /    05:30",
      W / 2,
      H * 0.54,
      16,
      "#dabe86",
    );
    ctx.globalAlpha = 1;
  }
  if (line)
    label(line[0] + "    /    " + line[si ? 2 : 1], W / 2, H - 73, 17, "#fff");
  if (key === "flight" && t >= 7 && !c.rappel)
    label(
      "E    /    " + pick("Rappel", "පහළට බසින්න"),
      W / 2,
      H * 0.65,
      22,
      "#ffcf70",
    );
  if (c.stage === 10) {
    const level = Math.max(...c.guards.map((a) => a.suspicion || 0));
    if (level)
      label(
        pick("Awareness  ", "අවධානය  ") + Math.round(level * 100) + "%",
        W / 2,
        89,
        14,
        "#ffd98a",
      );
  }
  if (c.stage === 9) {
    let u = 0;
    for (const [i, [x, z, h, en, local]] of marks.entries()) {
      const done = s.found.includes(i);
      label(
        (done ? "✓  " : "□  ") + pick(en, local),
        W / 2 + u - 108,
        86,
        14,
        done ? "#ade697" : "#fff",
      );
      if (g.binoculars && !done) {
        const v = c.point(x, z);
        v.y += h;
        v.project(g.camera);
        if (v.z < 1)
          label("◇", (W * (1 + v.x)) / 2, (H * (1 - v.y)) / 2, 19, "#ffe69e");
      }
      u += 108;
    }
  }
  if (c.countdown > 0)
    label(
      pick("Fall back", "ආපසු යන්න") + "   " + Math.ceil(c.countdown),
      W / 2,
      102,
      24,
      "#fdb157",
    );
  if (c.film === "results") {
    const ctx = g.hud;
    ctx.fillStyle = "#0c1214ee";
    ctx.fillRect(0, 0, W, H);
    const score = Math.round(
      M.clamp(
        1000 - s.alerts * 90 - s.damage * 2 + (s.alerts === 0 ? 100 : 0),
        100,
        1100,
      ),
    );
    label("01    /    OPERATION SILENT DAWN", W / 2, 65, 24, "#e9c486");
    label(
      pick(
        "They are still alive.   /   To be continued…",
        "ඔවුන් තවමත් ජීවතුන් අතර.   /   මතු සම්බන්ධයි…",
      ),
      W / 2,
      102,
      20,
    );
    label(
      (score >= 1000 ? "S" : score >= 820 ? "A" : score >= 620 ? "B" : "C") +
        "     " +
        score +
        "   pts",
      W / 2,
      165,
      42,
      "#ffcd7e",
    );
    const rows = [
      ["Time", Math.floor(s.time / 60) + "m " + Math.floor(s.time % 60) + "s"],
      ["Objectives", "6 / 6"],
      ["Enemies down", s.eliminated],
      ["Detected", s.alerts],
      ["Accuracy", Math.round((100 * s.hits) / Math.max(1, s.shots)) + "%"],
      ["Damage", Math.round(s.damage)],
      ["Intel", s.intel + " / 4"],
      ["Squad", "Ravin   Kavi   Dev   •   3/3"],
      ["Stealth bonus", s.alerts ? 0 : 100],
    ];
    rows.forEach(([k, v], i) => {
      label(k, W / 2 - 174, 206 + i * 25, 16, "#bec7cb", "left");
      label(String(v), W / 2 + 174, 206 + i * 25, 16, "#fff", "right");
    });
    label(
      "Enter   /   Free patrol        R   /   Replay        M   /   Menu",
      W / 2,
      H - 45,
      17,
      "#e9c486",
    );
  }
}
