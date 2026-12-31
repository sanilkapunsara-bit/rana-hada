import clips from "./motions.json" with { type: "json" };
import { MathUtils as M } from "three";
const clamp = (t) => M.clamp(t, 0, 1);
export function sample(key, t) {
  const a = clips[key],
    f = clamp(t) * (a.length - 1),
    i = Math.floor(f);
  return a[i].map((x, k) =>
    M.lerp(x, a[Math.min(a.length - 1, i + 1)][k], f - i),
  );
}
export function movePose(r, dt, speed, stance, falling, back) {
  const low = stance === 2,
    key = low ? "prone" : stance ? "crouch" : speed > 3.1 ? "sprint" : "walk";
  r.time = (r.time || 0) + dt;
  r.cycle = M.euclideanModulo(
    (r.cycle || 0) +
      (dt * back * speed) / (stance ? 1.52 : speed > 3.1 ? 3.36 : 1.56),
    1,
  );
  r.shot = Math.max(0, (r.shot || 0) - dt);
  if (falling) return;
  const u = low ? (r.time * 0.5) % 1 : r.cycle;
  const a = sample(key, u),
    mix = low
      ? 1 - r.gait * 0.9
      : clamp(speed * 2) * (1 - Math.abs(r.strafe || 0));
  if (!mix) return;
  const blend = (x, y) => M.lerp(x, y, mix);
  if (key === "walk") {
    r.hips.position.y = blend(r.hips.position.y, 0.81 + (a[1] - 76) * 0.009);
    r.chest.rotation.y += a[3] * 0.53;
  } else {
    r.hips.position.y = blend(
      r.hips.position.y,
      low ? 0.225 : Math.min(0.88, a[0] - 0.04),
    );
    r.chest.rotation.x = blend(
      r.chest.rotation.x,
      low ? a[1] + 1.47 : a[1] * 0.74,
    );
  }
  r.legs.forEach(({ thigh, shin, ankle }, i) => {
    const k = 6 + i * 2;
    const flex =
      key === "walk" ? M.clamp(a[k + 1] - 2.66, -1.2, -0.08) : a[4 + 2 * i];
    const angle =
      key === "walk"
        ? M.clamp(-a[k] / 78 - flex * 0.5, -0.58, 1.04)
        : a[3 + 2 * i] + (low ? 1.47 : 0);
    thigh.rotation.x = blend(thigh.rotation.x, angle);
    shin.rotation.x = blend(shin.rotation.x, flex);
    ankle.rotation.x = blend(
      ankle.rotation.x,
      low ? -0.7 : -angle - flex - Math.max(0, -flex - 0.72) * 0.52,
    );
  });
  if (low && r.shot > 0) {
    const kick = sample("fire", 1 - r.shot / 0.8);
    r.chest.rotation.x +=
      0.032 * Math.sin(r.shot * 22) + (kick[4] - clips.fire[0][4]) * 0.4;
  }
}
export function fall(r, dt) {
  if (!r.fall) {
    const key = ["front", "back", "high", "low"][Math.floor(Math.random() * 4)];
    r.fall = { key, time: 0, height: r.hips.position.y };
  }
  const d = r.fall,
    clip = clips[d.key],
    t = clamp(((d.time += dt) * 30) / (clip.length - 1));
  const [x, y, z, q, l, h, lf, lk, rf, rk] = sample(d.key, t),
    first = clip[0],
    last = clip.at(-1);
  const amount = clamp((first[1] - y) / (first[1] - last[1])),
    f = M.smoothstep(t, 0, 0.72);
  r.hips.position.set(
    (x - first[0]) * 0.005,
    M.lerp(d.height, 0.179, amount),
    (z - first[2]) * 0.0045,
  );
  const tilt = d.key === "back" ? 1 : d.key === "front" ? -1 : 0;
  r.hips.rotation.set(
    tilt * f * 1.48,
    q * 0.55,
    tilt ? 0.18 * f : (d.key === "low" ? -1 : 1) * 1.51 * f,
  );
  r.chest.rotation.set(-0.05, q * 0.24, 0.06);
  r.head.rotation.set(0.17, 0, 0.26 * f);
  r.legs.forEach(({ thigh, shin }, i) => {
    thigh.rotation.set((i ? rf : lf) * 0.004, 0, (i ? 1 : -1) * f * 0.13);
    shin.rotation.x = -(Math.PI - (i ? rk : lk)) * 0.29;
  });
  r.arms.forEach(({ arm, fore, hand }, i) => {
    r.freeHand(i);
    arm.rotation.set(0.18, 0, (i ? 1 : -1) * (i ? h : l) * 0.38);
    fore.rotation.x = 0.25;
  });
  r.grip.visible = false;
}
export function stroke(r, phase, speed) {
  r.hips.position.set(0, 0.52 + Math.sin(phase * 2) * 0.037, 0);
  r.hips.rotation.set(-1.14, 0.12 * Math.sin(phase), 0);
  r.chest.rotation.set(0.24, 0, 0.12 * Math.cos(phase));
  r.head.rotation.x = 0.84;
  r.arms.forEach(({ arm, fore, hand }, i) => {
    const k = phase + i * Math.PI;
    arm.rotation.set(
      1.65 + 1.37 * Math.cos(k),
      0,
      (i ? 1 : -1) * (0.48 + 0.41 * Math.sin(k)),
    );
    fore.rotation.x = 0.54;
    r.freeHand(i);
    r.legs[i].thigh.rotation.x = 0.18 * Math.sin(k * 3);
    r.legs[i].shin.rotation.x = -0.26 + 0.19 * Math.cos(k * 3);
  });
}
export function traversePose(r, t) {
  const a = sample("vault", t),
    k = Math.sin(Math.PI * t);
  r.chest.rotation.x -= 0.38 * k;
  r.legs.forEach(({ thigh, shin }, i) => {
    thigh.rotation.x = k * (i ? 0.7 : 1.34) - a[6 + 2 * i] * 0.003;
    shin.rotation.x = -k * (Math.PI - a[7 + 2 * i]);
    r.arms[i].arm.rotation.x = k * a[4 + i];
    r.arms[i].fore.rotation.x = 0.48 * k;
    r.freeHand(i);
  });
}
export function treatment(r, j, t) {
  const a = r.arms[0],
    b = r.arms[1],
    wave = Math.sin(t * 17);
  r.head.rotation.x = -0.43;
  r.chest.rotation.x = -0.19;
  const mouth = j === 3;
  a.arm.rotation.set(0.58, 0.27, -0.15);
  a.fore.rotation.set(0.97, 0, 0.75);
  b.arm.rotation.set((mouth ? 0.99 : 0.61) + 0.04 * wave, -0.28, 0.08);
  b.fore.rotation.set(mouth ? 1.64 : 0.91, 0.2, -0.77);
  r.freeHand(0);
  r.freeHand(1);
  r.aid.visible = true;
  const width = [0.033, 0.104, 0.142, 0.064][j],
    height = [0.144, 0.083, 0.115, 0.091][j];
  r.aid.scale.set(width, height, width);
  r.aid.position.z = -0.048;
  r.aid.material.color.set([0xa2a68b, 0xeee6c9, 0x66734b, 0xcf803d][j]);
}
