// SI units. Shared by terrain generation, movement and collision samples.
export function river(z: f64): f64 {
  return -180 + 42 * Math.sin(z * 0.018);
}
export function water(x: f64, z: f64): f64 {
  return Math.min(
    Math.abs(x - river(z)) - 8,
    Math.sqrt((x - 215) ** 2 + (z - 143) ** 2) - 54,
  );
}
export function height(x: f64, z: f64): f64 {
  const d = water(x, z);
  if (d < 0) return Math.max(-1.65, d * 0.25);
  const border = Math.max(Math.abs(x), Math.abs(z));
  if (border <= 57) return 0;
  const k = Math.min(1, Math.max(0, (border - 57) / 103));
  let h =
    k *
    (6 +
      3 * Math.sin(x * 0.03 + z * 0.014) +
      3 * Math.sin(z * 0.035) +
      0.85 * Math.cos(x * 0.11) * Math.sin(z * 0.087));
  h += Math.max(0, border - 345) * (0.23 + 0.105 * Math.sin((x + z) * 0.034));
  return h * Math.min(1, d / 42);
}
export function approach(v: f64, target: f64, rate: f64, dt: f64): f64 {
  return target + (v - target) * Math.exp(-rate * dt);
}
export function speed(
  stance: i32,
  walking: bool,
  sprint: bool,
  aim: bool,
): f64 {
  if (stance == 2) return 0.92;
  if (stance == 1) return aim ? 1.24 : 2.18;
  return aim ? 1.88 : walking ? 1.65 : sprint ? 7.9 : 4.35;
}
export function stamina(value: f64, running: bool, dt: f64): f64 {
  return Math.min(100, Math.max(0, value + dt * (running ? -11 : 7.5)));
}
