import { dress } from "./operator.js";
import * as T from "three";
import { surface } from "./materials.js";
export const V = T.Vector3;
export function joint(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const cube = new T.BoxGeometry(),
  mats = new Map();
export function part(parent, c, x, y, z, w, h, d, shape = cube) {
  if (!mats.has(c)) mats.set(c, surface(c));
  const o = new T.Mesh(shape, mats.get(c));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
export class Soldier {
  constructor(scene, enemy = false) {
    this.root = joint(scene);
    this.hips = joint(this.root, 0, 0.9);
    this.chest = joint(this.hips, 0, 0.06);
    this.head = joint(this.chest, 0, 0.55, -0.046);
    this.legs = [];
    this.arms = [];
    for (const side of [-1, 1]) {
      const thigh = joint(this.hips, side * 0.109, -0.015);
      this.legs.push({ thigh, shin: joint(thigh, 0, -0.394) });
      const arm = joint(this.chest, side * 0.221, 0.439);
      this.arms.push({ arm, fore: joint(arm, 0, -0.29) });
    }
    this.grip = joint(this.chest, 0.149, 0.421, -0.201);
    dress(this, enemy);
    this.phase = 0;
  }
  pose(dt, speed, stance, aim, armed, falling, pitch, dead = false, back = 1) {
    const ease = (a, b) => T.MathUtils.lerp(a, b, 1 - Math.exp(-dt * 13));
    this.phase += dt * (speed * 1.6 + 1.4) * back;
    const stride = Math.min(1, speed / 2.5),
      wave = Math.sin(this.phase) * stride;
    const low = stance === 2,
      crouch = stance === 1;
    this.hips.position.y = ease(
      this.hips.position.y,
      (dead ? 0.15 : low ? 0.19 : crouch ? 0.568 : 0.884) +
        Math.abs(wave) * 0.041 +
        Math.sin(performance.now() * 0.002) * 0.006,
    );
    this.hips.rotation.x = ease(
      this.hips.rotation.x,
      dead ? 1.55 : low ? -1.47 : 0,
    );
    this.chest.rotation.x = ease(
      this.chest.rotation.x,
      low
        ? 0.17
        : (crouch ? -0.28 : -0.063) - speed * 0.027 + (aim ? pitch * 0.5 : 0),
    );
    this.head.rotation.x = ease(
      this.head.rotation.x,
      low ? 1.11 : -this.chest.rotation.x + pitch * 0.35,
    );
    this.grip.rotation.x = low
      ? 1.31
      : pitch - this.chest.rotation.x - (aim ? 0 : 0.27) + wave * 0.036;

    this.grip.rotation.y = aim ? 0 : 0.51;
    this.grip.position.x = aim ? 0.149 : 0.121;
    this.grip.position.y = aim ? 0.451 : 0.402;
    this.chest.rotation.y = 0.065 * wave;
    this.head.rotation.y =
      -this.chest.rotation.y + 0.035 * Math.sin(this.phase * 0.38);
    this.hips.rotation.z = 0.035 * wave;
    this.legs.forEach(({ thigh, shin }, i) => {
      const w = i ? wave : -wave;
      thigh.rotation.x = ease(
        thigh.rotation.x,
        falling
          ? i
            ? 0.9
            : 0.34
          : (crouch ? 1.05 : low ? 0.19 : 0.08) + w * (low ? 0.31 : 0.72),
      );
      thigh.rotation.z = ease(
        thigh.rotation.z,
        low ? (i ? 1 : -1) * (0.25 + w * 0.2) : 0,
      );
      shin.rotation.x = ease(
        shin.rotation.x,
        falling
          ? -0.86
          : (crouch ? -1.86 : low ? -0.34 : -0.13) - Math.max(0, w) * 0.56,
      );
      const { arm, fore } = this.arms[i];

      if (!armed) {
        arm.rotation.set(low ? 1.9 : -w * 0.78, 0, i ? 0.1 : -0.1);
        fore.rotation.set(0.29, 0, 0);
        return;
      }
      // Solve both arms from the weapon in chest space, with elbows out.
      const down = new V(0, -1, 0);
      const target = new V(
        i ? 0.015 : -0.017,
        i ? -0.087 : -0.052,
        i ? -0.027 : -0.342,
      )
        .applyQuaternion(this.grip.quaternion)
        .add(this.grip.position)
        .sub(arm.position);
      const length = T.MathUtils.clamp(target.length(), 0.072, 0.636);
      const axis = target.normalize();
      const pole = new V(i ? 0.6 : -0.57, -1, 0.42);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const along =
        (length * length + 0.29 * 0.29 - 0.35 * 0.35) / (2 * length);
      const elbow = pole
        .multiplyScalar(Math.sqrt(Math.max(0, 0.29 * 0.29 - along * along)))
        .addScaledVector(axis, along);
      arm.quaternion.setFromUnitVectors(down, elbow.clone().normalize());
      const local = axis
        .multiplyScalar(length)
        .sub(elbow)
        .normalize()
        .applyQuaternion(arm.quaternion.clone().invert());
      fore.quaternion.setFromUnitVectors(down, local);
    });
  }
}
