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
  if (game.campaign?.film) {
    game.campaign.draw(c, W, H);
    c.restore();
    return;
  }
  if (game.mapOpen) {
    chart(game, c, W, H);
    c.restore();
    return;
  }
  if (game.binoculars || game.scoped) {
    game.campaign.draw(c, W, H);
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
  c.shadowColor = "#000";
  c.shadowBlur = 3;
  if (cfg.fps) text(game.fps + " FPS", W - 28, 32, 13, white, "right");
  const r = 55;
  c.save();
  c.translate(W / 2, H - r - 10);
  dot(0, 0, r + 1.5, b.detected ? "#ffda32" : "#17171883");
  dot(0, 0, r, b.detected ? "#dab54b90" : "#c7bfb578");
  c.clip();
  c.shadowBlur = 0;
  c.strokeStyle = "#211d1fab";
  c.lineWidth = 0.8;
  for (let n of [0.3, 0.63, 0.99]) {
    c.beginPath();
    c.arc(0, 0, n * r, 0, Math.PI * 2);
    c.stroke();
  }
  rect(-r, 0, r * 2, 0.85, "#211d1fa3");
  rect(0, -r, 0.85, r * 2, "#211d1fa3");
  for (const ally of [
    ...(game.campaign?.solo ? [] : b.friends),
    ...b.front.allies,
  ]) {
    if (ally.sentry && ally.hp <= 0) continue;
    const dx = (ally.p.x - p.p.x) * 4.5,
      dz = (ally.p.z - p.p.z) * 4.5;
    dot(dx, dz, 4.9, "#143957");
    dot(dx, dz, 3.8, "#1683d0");
  }
  text("N", 0, -42, 10, white, "center");
  c.rotate(p.yaw);
  c.fillStyle = b.detected ? amber : "#49c9ff";
  c.beginPath();
  c.moveTo(0, -8);
  c.lineTo(5, 6);
  c.lineTo(0, 3);
  c.lineTo(-5, 6);
  c.closePath();
  c.lineWidth = 2.3;
  c.strokeStyle = "#0b4260";
  c.stroke();
  c.fill();
  c.restore();
  if (b.detected)
    text(si ? "හඳුනාගෙන ඇත" : "DETECTED", W / 2, H - 129, 12, amber, "center");
  text(
    zoneName(region(p.p).name, si).toUpperCase(),
    23,
    31,
    15,
    white,
    "left",
    "Barlow",
  );
  rect(17, H - 60, 139, 48, "#10151866");
  text("+", 24, H - 39, 18, green);
  text(Math.ceil(p.hp), 43, H - 39, 17);
  rect(24, H - 30, 124, 5, "#0a1410aa");
  rect(24, H - 30, p.hp * 1.24, 5, p.hp < 34 ? "#e86e55" : green);
  rect(24, H - 21, p.energy * 1.24, 2, white);
  const i = p.busy ? -1 : b.index,
    a = b.equipped?.ammo,
    right = W - 23;
  // Silhouettes stay readable over both sky and foliage.
  c.save();
  c.translate(right - 13, H - 72);
  if (p.stance === 2) c.rotate(-Math.PI / 2);
  if (p.stance === 1) c.translate(0, 4);
  c.fillStyle = "#ecebe1ce";
  const pose = new Path2D(
    "M-5 -8Q-5 -15 2 -13L4 -9L3 -5L6 -4L7 5L1 6L-3 3L-9 0L-8 -3L-3 -4L-3 -7Z",
  );
  c.fill(pose);
  rect(-14, -5, 17, 2, c.fillStyle);
  c.strokeStyle = c.fillStyle;
  c.lineWidth = 3.6;
  c.lineCap = "round";
  c.stroke(
    new Path2D(
      [
        "M1 5L-3 10L-4 15M4 5L7 15",
        "M2 4L-6 5L-5 11M3 4L6 11L12 11",
        "M1 4L0 16M4 3L6 16",
      ][p.stance],
    ),
  );
  c.restore();
  const ink = "#f4f3e6df";
  text(
    p.swimming
      ? si
        ? "පිහිනීම"
        : "Swimming"
      : i < 0
        ? si
          ? "නිරායුධ"
          : "Unarmed"
        : b.defs[i].title,
    right,
    H - 43,
    13,
    ink,
    "right",
    "Barlow",
  );
  if (a && i >= 0 && i !== 6) {
    const mode =
      b.reload > 0
        ? si
          ? "පුරවමින්"
          : "RELOAD"
        : b.defs[i].automatic
          ? b.mode
          : i === 4
            ? "PLACE"
            : i === 5
              ? "THROW"
              : "SINGLE";
    text(
      mode + "   " + a[0] + " / " + a[1],
      right,
      H - 28,
      11,
      b.reload > 0 ? amber : ink,
      "right",
      "Barlow",
    );
    const segments = Math.min(20, b.defs[i].capacity),
      step = 72 / segments;
    for (let j = 0; j < segments; j++)
      rect(
        right - 72 + j * step,
        H - 22,
        step - 0.8,
        4,
        j * b.defs[i].capacity < a[0] * segments ? "#f5e7bcde" : "#151515aa",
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
  if (
    !msg &&
    pickup &&
    p.aim < 0.1 &&
    !(
      game.campaign.distance < 2.6 &&
      [7, 11, 12, 13].includes(game.campaign.stage)
    )
  ) {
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
  if (p.healing) {
    const { j, time, duration } = p.healing,
      def = b.defs[16 + j],
      fraction = Math.min(1, time / duration);
    text(
      (si ? def.si : def.title) + "   " + Math.round(fraction * 100) + "%",
      W / 2,
      H - 159,
      13,
      white,
      "center",
    );
    rect(W / 2 - 96, H - 151, 192, 5, "#303638aa");
    rect(W / 2 - 96, H - 151, 192 * fraction, 5, "#c1df90");
  } else if (msg) {
    text(msg.toUpperCase(), W / 2, H - 145, 11, white, "center");
  }
  game.campaign?.draw(c, W, H);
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
