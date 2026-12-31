// The foreground follows the soldier and rifle as a rigid layer. All control
// points are in the artwork's 680-unit-high reference viewport.
const screen = document.getElementById("rainfall"),
  menu = screen.parentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ctx = screen.getContext("2d"),
  art = new Image();
const drops = Array.from({ length: 335 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
]);
const plume = document.createElement("canvas");
plume.width = plume.height = 256;
const paint = plume.getContext("2d");
for (let i = 0; i < 75; i++) {
  const x = 128 + 160 * (Math.random() - 0.5),
    y = 128 + 92 * (Math.random() - 0.5);
  const g = paint.createRadialGradient(x, y, 0, x, y, 28 + Math.random() * 32);
  g.addColorStop(0, "#c9c9b017");
  g.addColorStop(1, "#99988600");
  paint.fillStyle = g;
  paint.fillRect(0, 0, 256, 256);
}
const outline = new Path2D(
  "M470 680 L470 571 L540 498 L658 404 L737 402 L760 365 L743 317 L796 282 L824 256 L796 225 L784 124 L835 58 L949 53 L1001 123 L1010 200 L1105 185 L1182 273 L1182 680Z",
);
let last = -100;
function render(now) {
  if (menu.hidden) return;
  requestAnimationFrame(render);
  if (now - last < 33 || document.hidden) return;
  last = now;
  const w = innerWidth,
    h = innerHeight,
    scale = Math.min(1.4, devicePixelRatio, 1920 / w);
  if (
    screen.width !== Math.round(w * scale) ||
    screen.height !== Math.round(h * scale)
  ) {
    screen.width = Math.round(w * scale);
    screen.height = Math.round(h * scale);
  }
  const t = now * 0.001,
    k = Math.max(w / art.width, h / art.height),
    width = art.width * k,
    height = art.height * k;
  const x = (w - width) * (w / h < 1 ? 0.62 : 0.5),
    y = (h - height) * 0.44;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.drawImage(art, x, y, width, height);
  const breath = Math.sin(t * 1.63) + 0.15 * Math.sin(t * 3.26);
  ctx.save();
  ctx.translate(x + width / 2, y);
  ctx.scale(height / 680, height / 680);
  ctx.translate(-576, 0);
  ctx.translate(951 + 0.65 * Math.sin(t * 0.85), 535 - breath * 1.6);
  ctx.rotate(0.0022 * Math.sin(t * 1.63 - 0.7));
  ctx.translate(-951, -535);
  ctx.clip(outline);
  ctx.drawImage(
    art,
    576 - (art.width * 340) / art.height,
    0,
    (art.width * 680) / art.height,
    680,
  );
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const f = (i * 0.37 + t * (0.018 + 0.002 * i)) % 1;
    ctx.globalAlpha =
      (0.18 + 0.08 * Math.sin(i + t * 0.57)) * Math.sin(f * Math.PI);
    ctx.drawImage(
      plume,
      w * (f * 1.6 - 0.65),
      h * (0.69 + 0.095 * Math.sin(t * 0.33 + i * 13) - 0.18 * f),
      w * 0.66,
      h * 0.41,
    );
  }
  const wind = 0.145 + 0.04 * Math.sin(t * 0.81);
  ctx.strokeStyle = "#dfebea";
  for (const [u, v, d] of drops) {
    const speed = 315 + 650 * d,
      len = 6 + d * d * 21;
    const px = (((u * w - t * speed * 0.155) % w) + w) % w,
      py = (v * h + t * speed) % (h + 30);
    ctx.globalAlpha = 0.045 + d * 0.135;
    ctx.lineWidth = 0.52 + 0.65 * d;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + wind * len, py - len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
if (ctx && !reduced.matches) {
  art.onload = () => requestAnimationFrame(render);
  art.src = new URL("./valley.png", import.meta.url);
}
