import { chart, zoneName } from "./chart.js";
import { region } from "./world.js";
export function draw(game) {
  const { hud: c, player: p, combat: b, keys: k, cfg } = game,
    w = innerWidth,
    h = innerHeight;
  c.clearRect(0, 0, w, h);
  c.save();
  const scale = Math.min(1.35, w / 950, h / 560),
    W = w / scale,
    H = h / scale;
  c.scale(scale, scale);
  const si = cfg.lang === "si";
  if (game.mapOpen) {
    chart(game, c, W, H);
    c.restore();
    return;
  }
  const white = "#faf8eb",
    amber = "#f2b849",
    green = "#acc97d",
    dark = "#09100bd6";
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function text(
    s,
    x,
    y,
    size = 13,
    color = white,
    align = "left",
    font = "Plex",
  ) {
    c.fillStyle = color;
    c.font = size + "px " + font + ", Sinhala";
    c.textAlign = align;
    c.fillText(s, x, y);
  }
  function dot(x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  if (game.damage > 0) {
    const g = c.createRadialGradient(
      W / 2,
      H / 2,
      H * 0.18,
      W / 2,
      H / 2,
      W * 0.57,
    );
    g.addColorStop(0, "transparent");
    g.addColorStop(1, "rgba(195,32,12," + game.damage + ")");
    rect(0, 0, W, H, g);
  }
  const dir = (p.yaw * 180) / Math.PI;
  c.shadowColor = "#000";
  c.shadowBlur = 4;
  for (let n = Math.round(dir / 5) - 10; n <= Math.round(dir / 5) + 10; n++) {
    let a = ((n % 72) + 72) % 72,
      x = W / 2 + (n * 5 - dir) * 4;
    rect(x, 18, 1, n % 3 ? 4 : 8, white);
    if (a % 3 === 0)
      text(
        ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][a / 9] || a * 5,
        x,
        43,
        13,
        white,
        "center",
      );
  }
  text("▲", W / 2, 57, 13, amber, "center");
  if (cfg.fps) text(game.fps + " FPS", W - 28, 32, 13, white, "right");
  const r = 49;
  c.save();
  c.translate(W / 2, H - r - 15);
  dot(0, 0, r + 1, b.detected ? amber : "#e0e7de98");
  dot(0, 0, r, "#182721a3");
  c.clip();
  c.shadowBlur = 0;
  c.strokeStyle = "#ffffff54";
  c.lineWidth = 0.8;
  for (let n of [0.33, 0.67, 0.98]) {
    c.beginPath();
    c.arc(0, 0, n * r, 0, Math.PI * 2);
    c.stroke();
  }
  rect(-r, 0, r * 2, 0.85, "#ffffff52");
  rect(0, -r, 0.85, r * 2, "#ffffff52");
  for (const ally of b.friends) {
    const dx = (ally.p.x - p.p.x) * 4.5,
      dz = (ally.p.z - p.p.z) * 4.5;
    dot(dx, dz, 4.4, "#0b2533");
    dot(dx, dz, 3.3, "#5fcbff");
  }
  text("N", 0, -35, 10, white, "center");
  c.rotate(p.yaw);
  c.fillStyle = b.detected ? amber : white;
  c.beginPath();
  c.moveTo(0, -8);
  c.lineTo(5, 6);
  c.lineTo(0, 3);
  c.lineTo(-5, 6);
  c.closePath();
  c.fill();
  c.restore();
  if (b.detected)
    text(si ? "හඳුනාගෙන ඇත" : "DETECTED", W / 2, H - 123, 12, amber, "center");
  text(
    zoneName(region(p.p).name, si).toUpperCase(),
    23,
    31,
    15,
    white,
    "left",
    "Barlow",
  );
  text("+", 24, H - 39, 18, green);
  text(Math.ceil(p.hp), 43, H - 39, 17);
  rect(24, H - 30, 124, 5, "#0a1410aa");
  rect(24, H - 30, p.hp * 1.24, 5, p.hp < 34 ? "#e86e55" : green);
  rect(24, H - 21, p.energy * 1.24, 2, white);
  const i = b.index,
    a = b.equipped?.ammo,
    right = W - 23;
  const stance = (
    si ? ["සිටගෙන", "නැමී", "බිම වැතිරී"] : ["STAND", "CROUCH", "PRONE"]
  )[p.stance];
  text(
    stance + "   /   " + (p.firstPerson ? "1P" : "3P"),
    right,
    H - 86,
    10,
    white,
    "right",
  );
  text(
    i < 0 ? (si ? "නිරායුධ" : "UNARMED") : b.defs[i].title.toUpperCase(),
    right,
    H - 66,
    16,
    white,
    "right",
    "Barlow",
  );
  if (a && i !== 6) {
    text(a[0] + " / " + a[1], right, H - 38, 23, white, "right", "Barlow");
    const mode =
      b.reload > 0
        ? si
          ? "පුරවමින්"
          : "RELOAD"
        : i < 3
          ? i === 2 || b.mode
            ? "AUTO"
            : "SEMI"
          : i === 4
            ? "PLACE"
            : i === 5
              ? "THROW"
              : "SINGLE";
    text(
      mode + "   G ×" + (b.slots[5]?.ammo[0] ?? 0),
      right,
      H - 20,
      11,
      amber,
      "right",
    );
  }
  c.save();
  c.translate(W / 2, H / 2);
  if (i >= 0) {
    const gap = 6 + p.speed * 1.17 + p.kick * 103 - p.aim * 3;
    c.shadowColor = "#000";
    c.shadowBlur = 3;
    for (let n = 0; n < 4; n++) {
      rect(-1, gap, 2, 8, white);
      c.rotate(Math.PI / 2);
    }
    dot(0, 0, 1.6, white);
    if (b.hit > 0) {
      c.rotate(0.7854);
      for (let n = 0; n < 4; n++) {
        rect(-1, 7, 2, 10, amber);
        c.rotate(Math.PI / 2);
      }
    }
  }
  c.restore();
  const pickup = b.nearest;
  const key = cfg.keys.use.replace("Key", "");
  let msg = game.noteTime > 0 ? game.note : "";
  if (!msg && pickup && p.aim < 0.1) {
    if (!pickup.g)
      msg =
        "[" +
        key +
        "]  " +
        (si ? "සැපයුම් ලබා ගන්න" : "Resupply & save checkpoint");
    else if (!b.canTake(pickup))
      msg =
        "[" +
        key +
        "]  " +
        (si ? "ගන්න" : "Pick up") +
        " " +
        b.defs[pickup.i].title;
    else
      msg =
        "[Tab]  " +
        b.defs[pickup.i].title +
        "  /  " +
        (si ? "ඉඩ නැත" : b.canTake(pickup));
  }
  if (msg) {
    let ww = Math.max(160, msg.length * 6.8 + 28);
    rect((W - ww) / 2, H - 162, ww, 25, dark);
    text(msg.toUpperCase(), W / 2, H - 145, 11, white, "center");
  }
  if (p.hp <= 0) {
    rect(0, 0, W, H, "#10060491");
    text(
      si ? "යළි පිවිසෙමින්" : "REDEPLOYING",
      W / 2,
      H / 2 - 40,
      43,
      white,
      "center",
      "Anton",
    );
  }
  c.restore();
}
