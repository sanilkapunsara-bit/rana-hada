import { region, bases } from "./world.js";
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
    c.font = size + "px " + font;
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
  const r = 72;
  c.save();
  c.translate(103, 100);
  dot(0, 0, r + 2, "#b9c6a8");
  dot(0, 0, r, "#26372bdd");
  c.clip();
  const x = p.p.x,
    z = p.p.z;
  c.save();
  c.scale(0.83, 0.83);
  c.translate(-x, -z);
  for (let i = -500; i <= 500; i += 25) {
    rect(i, -500, 0.65, 1000, "#fff2");
    rect(-500, i, 1000, 0.65, "#fff2");
  }
  for (let i = z - 90; i <= z + 90; i += 2)
    rect(game.world.sim.river(i) - 8, i, 16, 2.4, "#467684");
  dot(215, 143, 54, "#467684");
  rect(8, -500, 6, 1000, "#6c7064");
  rect(-500, 12, 1000, 4, "#97805d");
  for (const [a, d] of bases) {
    rect(a - 16, d - 12, 8, 6, "#babc9f");
    rect(a + 8, d - 12, 8, 6, "#babc9f");
    text("+", a + 2, d, 20, green);
  }
  for (const a of b.actors)
    if (a.hp > 0)
      dot(a.p.x, a.p.z, a.guard ? 3.8 : 2.6, a.guard ? "#ff7352" : amber);
  for (const o of b.projectiles)
    if (o.i === 4) dot(o.g.position.x, o.g.position.z, 2, green);
  c.restore();
  text("N", 0, -54, 11, white, "center");
  c.rotate(p.yaw);
  c.fillStyle = white;
  c.beginPath();
  c.moveTo(0, -10);
  c.lineTo(7, 7);
  c.lineTo(0, 4);
  c.lineTo(-7, 7);
  c.fill();
  c.restore();
  text(region(p.p).name.toUpperCase(), 103, 195, 16, white, "center", "Barlow");
  c.shadowBlur = 0;
  rect(27, H - 101, 232, 74, dark);
  text("+", 41, H - 69, 23, green);
  text(Math.ceil(p.hp), 68, H - 69, 23);
  text(
    ["STANDING", "CROUCHED", "PRONE"][p.stance],
    242,
    H - 72,
    12,
    white,
    "right",
  );
  rect(42, H - 58, 200, 7, "#565e53");
  rect(42, H - 58, p.hp * 2, 7, p.hp < 34 ? "#e86e55" : green);
  rect(42, H - 44, p.energy * 2, 3, white);
  const i = b.index,
    a = b.ammo[i],
    left = W - 274;
  rect(left, H - 120, 247, 93, dark);
  text(
    i < 0 ? "UNARMED" : b.defs[i].title.toUpperCase(),
    left + 16,
    H - 92,
    21,
    white,
    "left",
    "Barlow",
  );
  text(
    cfg.keys.grenade.replace("Key", "") + "  ×" + b.ammo[5][0],
    W - 44,
    H - 92,
    13,
    amber,
    "right",
  );
  if (a) {
    text(
      String(a[0]).padStart(2, "0"),
      left + 15,
      H - 46,
      36,
      white,
      "left",
      "Anton",
    );
    text("/ " + a[1], left + 69, H - 47, 16);
    text(
      b.reload > 0
        ? "RELOADING"
        : i < 3
          ? i === 2 || b.mode
            ? "AUTO"
            : "SEMI"
          : i === 4
            ? "PLACE"
            : i === 5
              ? "THROW"
              : "SINGLE",
      W - 44,
      H - 43,
      11,
      amber,
      "right",
    );
    c.save();
    c.translate(W - 91, H - 69);
    if (i <= 3) {
      rect(-38, -4, 46, 8, white);
      rect(4, -2, 34, 3, white);
      rect(-18, 0, 5, 12, white);
      rect(-6, 2, 9, 8, white);
    } else if (i === 4) {
      rect(-11, -6, 22, 12, white);
      rect(-8, 4, 2, 6, white);
      rect(6, 4, 2, 6, white);
    } else dot(0, 0, 7, white);
    c.restore();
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
  let msg = b.nearest
    ? "[" +
      cfg.keys.use.replace("Key", "") +
      "]  " +
      (b.nearest.g
        ? "Pick up " + b.defs[b.nearest.i].title
        : "Resupply & save checkpoint")
    : game.noteTime > 0
      ? game.note
      : "";
  if (msg) {
    let ww = Math.max(245, msg.length * 8 + 36);
    rect((W - ww) / 2, H - 154, ww, 36, dark);
    text(msg.toUpperCase(), W / 2, H - 131, 13, white, "center");
  }
  if (p.hp <= 0) {
    rect(0, 0, W, H, "#10060491");
    text("REDEPLOYING", W / 2, H / 2 - 40, 43, white, "center", "Anton");
  }
  c.restore();
}
