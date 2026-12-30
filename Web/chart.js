import { sites } from "./front.js";
import { bases, zones, houses } from "./world.js";
export const namesSI = [
  "ගැමුණු කඳවුර",
  "එකෝ මුරපොළ",
  "කඳු ගම්මානය",
  "නැගෙනහිර කඳවුර",
  "ගං ඉවුර",
  "දකුණු කඳවුර",
  "මුදුන් මුරපොළ",
];
export function zoneName(name, si) {
  if (/^(HQ|P[0-9])/.test(name)) return name;
  return si ? (namesSI[zones.indexOf(name)] ?? "කඳුකර වනාන්තරය") : name;
}
function terrain(sim) {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 1000;
  const ctx = paper.getContext("2d"),
    img = ctx.createImageData(1000, 1000);
  let n = 145;
  const rand = () =>
    (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
  const heights = new Float32Array(1000000);
  for (let j = 0; j < 1000000; j++)
    heights[j] = sim.height((j % 1000) - 500, Math.floor(j / 1000) - 500);
  for (let j = 0; j < 1000000; j++) {
    const x = (j % 1000) - 500,
      z = Math.floor(j / 1000) - 500,
      h = heights[j];
    const slope = h - heights[Math.max(0, j - 1001)];
    const contour = Math.floor(h / 3) !== Math.floor((h - slope) / 3);
    const trees =
      Math.sin(x * 0.061 + Math.cos(z * 0.045 + x * 0.026) * 3) +
      Math.cos(z * 0.071 + x * 0.037) +
      0.53 * Math.sin(x * 0.21 + Math.cos(z * 0.159) * 3) +
      0.52 * Math.cos(z * 0.23 + x * 0.32);
    const wet = sim.water(x, z) < 0;
    // Stagger agricultural plots in the lowlands, keeping the simulation's
    // elevation contours and shorelines visible across parcel boundaries.
    const u = x + z * 0.135 + Math.sin(z * 0.039) * 1.5 + 640;
    const v = z - x * 0.11 + Math.sin(x * 0.018) * 4 + 640;
    const band = Math.floor(v / 31);
    const width = 23 + (band % 4) * 8;
    const fieldX = u + ((band * 17) % 37);
    const parcel =
      (Math.imul(Math.floor(fieldX / width) + band * 97, 2654435761) >>> 0) /
      4294967296;
    const field =
      trees < 0.87 && Math.abs(slope) < 0.5 + parcel * 0.26 + trees * 0.17;
    const edge = field && (fieldX % width < 1.2 || v % 31 < 1.2);
    let shade =
      (rand() - 0.5) * (wet ? 13 : field ? 35 : 58) +
      Math.tanh(slope * 2) * 24 -
      (contour ? 26 : 0) -
      trees * 6;
    if (!wet && edge) shade -= 32;
    if (field && !wet) shade += Math.sin(u * 1.74) * 4 + parcel * 30;
    const rgb = wet
      ? [47, 97, 114]
      : !field
        ? [88, 119, 73]
        : parcel > 0.52
          ? [166, 148, 84]
          : [137, 147, 83];
    for (let k = 0; k < 3; k++) img.data[4 * j + k] = rgb[k] + shade;
    img.data[4 * j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.translate(500, 500);
  for (const w of [7, 4]) {
    ctx.strokeStyle = w === 7 ? "#504a31" : "#efd372";
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(11, -500);
    ctx.lineTo(11, 500);
    ctx.moveTo(-500, 14);
    ctx.lineTo(500, 14);
    ctx.stroke();
  }
  for (const [x, z] of houses) {
    ctx.fillStyle = "#beae77";
    ctx.fillRect(x - 7, z - 6, 14, 12);
    ctx.fillStyle = "#423b30";
    ctx.fillRect(x - 5, z - 4, 10, 8);
    ctx.fillStyle = "#9a6341";
    ctx.fillRect(x - 4, z - 3, 8, 3);
    ctx.fillStyle = "#cf9f67";
    ctx.fillRect(x - 4, z, 8, 3);
  }
  for (let i = -500; i <= 500; i += 100) {
    ctx.fillStyle = "#152316a8";
    ctx.fillRect(i, -500, 1.4, 1000);
    ctx.fillRect(-500, i, 1000, 1.4);
  }
  return paper;
}
export function chart(game, c, W, H) {
  const b = game.combat,
    p = game.player,
    si = game.cfg.lang === "si";
  const side = Math.min(W * 0.72, H - 42),
    x = (W - side - 201) / 2,
    y = (H - side) / 2;
  game.paper ??= terrain(game.world.sim);
  c.save();
  c.shadowBlur = 0;
  c.fillStyle = "#071111ba";
  c.fillRect(0, 0, W, H);
  c.translate(x, y);
  c.fillStyle = "#121b19f5";
  c.fillRect(-4, -4, side + 210, side + 8);
  c.drawImage(game.paper, 0, 0, side, side);
  function label(str, x, y, size = 13, color = "#fff", align = "left") {
    c.font = size + "px " + (si ? "Sinhala" : "Barlow");
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(str, x, y, y === 98 ? 212 : W);
  }
  const pt = (a) => side * (0.5 + a / 1000);
  for (let j = 0; j < 10; j++) {
    label(
      String.fromCharCode(65 + j),
      (side * (j + 0.5)) / 10,
      14,
      12,
      "#252d21",
      "center",
    );
    label(j + 1, 8, (side * (j + 0.55)) / 10, 12, "#252d21", "center");
  }
  c.shadowColor = "#101812";
  c.shadowBlur = 3;
  for (const s of sites) {
    const u = pt(s.x),
      v = pt(s.z);
    c.strokeStyle = s.major ? "#ffb27e" : "#fff6d3";
    c.lineWidth = s.major ? 2 : 1;
    c.strokeRect(u - 4, v - 4, 8, 8);
    if (s.major) {
      label(s.id, u, v - 9, 12, "#ffdfad", "center");
      for (const [dz, color] of [
        [11, "#b94c29"],
        [23, "#ed8754"],
        [40, "#69caff"],
      ]) {
        c.fillStyle = color;
        c.fillRect(u - side * 0.019, pt(s.z + dz), side * 0.038, 2);
      }
      const drone = b.front.sectors.find((q) => q.id === s.id)?.drone;
      if (drone)
        label(
          "✣",
          pt(drone.position.x),
          pt(drone.position.z),
          14,
          "#ffe2bd",
          "center",
        );
    }
  }
  bases.forEach(([a, z], i) => {
    const u = pt(a),
      v = pt(z);
    c.fillStyle = "#fff";
    c.fillRect(u - 2, v - 2, 4, 4);
    label(zoneName(zones[i], si), u, v - 12, 13, "#fff", "center");
  });
  const { x: a, z } = game.campaign.target,
    gold = "#ffd15b";
  c.save();
  c.translate(pt(a), pt(z));
  c.rotate(Math.PI / 4);
  c.strokeStyle = gold;
  c.lineWidth = 3;
  c.strokeRect(-7, -7, 14, 14);
  c.restore();
  for (const ally of [
    ...(game.campaign.solo ? [] : b.friends),
    ...b.front.allies,
  ]) {
    if (ally.sentry && ally.hp <= 0) continue;
    c.beginPath();
    const dx = ally.p.x - p.p.x,
      dz = ally.p.z - p.p.z;
    const radius = Math.max(
      side / 1000,
      13 / Math.max(0.5, Math.hypot(dx, dz)),
    );
    c.arc(pt(p.p.x) + radius * dx, pt(p.p.z) + radius * dz, 4, 0, 7);
    c.fillStyle = "#59c5ff";
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = "#163556";
    c.stroke();
  }
  c.save();
  c.translate(pt(p.p.x), pt(p.p.z));
  c.rotate(p.yaw);
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(0, -9);
  c.lineTo(6, 7);
  c.lineTo(0, 4);
  c.lineTo(-6, 7);
  c.closePath();
  c.fill();
  c.restore();
  c.translate(side + 17, 0);
  label(si ? "උපාය සිතියම" : "TACTICAL MAP", 0, 31, 21);
  label(
    game.campaign.stage < 8 ? "GAMUNU" : si ? "මෙහෙයුම  01" : "MISSION  01",
    0,
    74,
    14,
    gold,
  );
  c.save();
  c.scale(0.82, 1);
  label(game.campaign.label, 0, 98, 13);
  c.restore();
  label(
    b.mission === 2
      ? si
        ? "සම්පූර්ණයි"
        : "COMPLETE"
      : Math.round(Math.hypot(a - p.p.x, z - p.p.z)) + " m",
    0,
    120,
    16,
    gold,
  );
  function coordinate(v) {
    return (
      String.fromCharCode(65 + Math.floor((v.x + 500) / 100)) +
      (1 + Math.floor((v.z + 500) / 100)) +
      "   " +
      Math.round(v.x) +
      " / " +
      Math.round(v.z)
    );
  }
  label(si ? "ඔබේ ස්ථානය" : "YOUR POSITION", 0, 172, 14);
  label(coordinate(p.p), 0, 195, 17);
  label(si ? "මිතුරු කණ්ඩායම" : "FRIENDLY TEAM", 0, 248, 14, "#69caff");
  if (game.campaign.solo) label(si ? "තනි මෙහෙයුම" : "SOLO", 0, 273, 15);
  else
    b.friends.forEach((f, i) =>
      label(f.id + "    " + coordinate(f.p), 0, 273 + i * 24, 15, "#69caff"),
    );
  if (side > 475) {
    label(
      si ? "□ මුරපොළ   HQ බලකොටුව" : "□  Post     HQ  Stronghold",
      0,
      363,
      14,
    );
    label(
      si ? "නිල්  /  මිතුරු ආරක්ෂාව" : "Blue  /  Friendly line",
      0,
      384,
      13,
      "#69caff",
    );
    label(
      si ? "රතු  /  සතුරු ආරක්ෂාව" : "Red   /  Defence belts",
      0,
      405,
      13,
      "#ffb27e",
    );
  }
  label("N ↑   /   100 m", 0, side - 62, 14);
  label(
    game.cfg.keys.map.replace("Key", "") + "    " + (si ? "වසන්න" : "CLOSE MAP"),
    0,
    side - 22,
    17,
    gold,
  );
  c.restore();
}
