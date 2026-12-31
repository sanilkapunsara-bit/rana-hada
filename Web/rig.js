import { fall, movePose } from "./motion.js";
import { glove, socket } from "./gloves.js";
import { skinOperator } from "./models.js";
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
  constructor(scene, enemy = false, variant) {
    this.root = joint(scene);
    this.hips = joint(this.root, 0, 0.9);
    this.chest = joint(this.hips, 0, 0.06);
    this.head = joint(this.chest, 0, 0.55, -0.046);
    this.legs = [];
    this.arms = [];
    for (const side of [-1, 1]) {
      const thigh = joint(this.hips, side * 0.109, -0.015);
      const shin = joint(thigh, 0, -0.394);
      this.legs.push({ thigh, shin, ankle: joint(shin, 0, -0.344) });
      const arm = joint(this.chest, side * 0.221, 0.439);
      this.arms.push({ arm, fore: joint(arm, 0, -0.29) });
    }
    this.grip = joint(this.chest, 0.149, 0.421, -0.201);
    this.rack = joint(this.chest);
    this.sheath = joint(this.legs[1].thigh);
    part(
      this.legs[1].thigh,
      0x35392a,
      0.122,
      -0.264,
      0.033,
      0.037,
      0.215,
      0.068,
    );
    for (const y of [-0.189, -0.304])
      part(this.legs[1].thigh, 0x292b23, 0.124, y, 0.033, 0.047, 0.024, 0.081);
    this.weapon = 0;
    skinOperator(this, enemy, variant);
    this.arms.forEach(({ fore }, i) => {
      const hand = glove(i);
      this.arms[i].hand = hand;
      this.chest.add(hand);
      part(
        fore,
        0x424237,
        0,
        -0.241,
        0,
        0.087,
        0.137,
        0.088,
        new T.CylinderGeometry(0.57, 0.39, 1, 12),
      );
      part(
        fore,
        0x272b24,
        0,
        -0.25,
        0,
        0.098,
        0.039,
        0.098,
        new T.CylinderGeometry(0.5, 0.5, 1, 12),
      );
    });
    this.aid = part(
      this.arms[1].fore,
      0xaaa876,
      0,
      -0.314,
      0,
      0.095,
      0.143,
      0.097,
      new T.CylinderGeometry(0.45, 0.46, 1, 14),
    );
    this.aid.material = this.aid.material.clone();
    this.aid.visible = false;
    dress(this, enemy);
    this.phase = 0;
  }
  pose(dt, speed, stance, aim, armed, falling, pitch, dead = false, back = 1) {
    this.aid.visible = false;
    if (dead) {
      fall(this, dt);
      return;
    }
    if (this.fall) {
      this.grip.visible = true;
      this.hips.position.z = 0;
      this.head.rotation.z = 0;
      this.fall = null;
    }
    const ease = (a, b) => T.MathUtils.lerp(a, b, 1 - Math.exp(-dt * 13));
    const run = T.MathUtils.smoothstep(speed, 1.8, 6.5);
    const cadence = Math.min(15.6, speed * 4.85, 5.55 + speed * 1.29);
    this.phase += dt * cadence * back;
    this.slash = Math.max(0, (this.slash || 0) - dt);
    this.gait = ease(
      this.gait || 0,
      Math.min(1, speed / (stance === 2 ? 0.75 : 1.6)),
    );
    const stride = this.gait,
      wave = Math.sin(this.phase) * stride;
    const low = stance === 2,
      crouch = stance === 1;
    this.hips.position.y = ease(
      this.hips.position.y,
      (dead ? 0.15 : low ? 0.235 : crouch ? 0.568 : 0.865 - stride * 0.055) +
        (low ? 0.009 : 0.019 + 0.023 * run) *
          stride *
          Math.cos(2 * this.phase) +
        Math.sin(performance.now() * 0.002) * 0.006,
    );
    this.hips.position.x = (low ? 0.052 : 0.022) * wave;
    this.hips.rotation.y = 0.11 * wave;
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
    this.chest.rotation.y = -(low ? 0.26 : 0.12) * wave;
    this.chest.rotation.z = -(this.lean || 0) * (low ? 0.23 : 0.46);
    this.grip.rotation.set(
      pitch - this.chest.rotation.x - this.hips.rotation.x - (aim ? 0 : 0.12),
      0.06,
      0,
    );
    this.grip.position.set(0.18, 0.43, -0.406);
    this.motion = wave;
    this.crawl = low && stride > 0.12 && !aim;

    this.head.rotation.y =
      -this.chest.rotation.y + 0.035 * Math.sin(this.phase * 0.38);
    this.hips.rotation.z = 0.035 * wave;
    this.legs.forEach(({ thigh, shin, ankle }, i) => {
      const w = i ? wave : -wave;
      if (low || falling || dead) {
        ankle.rotation.z = 0;
        thigh.rotation.x = ease(
          thigh.rotation.x,
          falling ? (i ? 0.9 : 0.34) : low ? 0.14 + Math.max(w, 0) * 0.39 : 0,
        );
        thigh.rotation.z = ease(
          thigh.rotation.z,
          low ? (i ? 1 : -1) * (0.25 + w * 0.2) : 0,
        );
        shin.rotation.x = ease(
          shin.rotation.x,
          falling ? -0.86 : low ? -0.24 - Math.max(w, 0) * 0.58 : 0,
        );
        ankle.rotation.x = ease(ankle.rotation.x, low ? -0.8 : 0);
        return;
      }
      // A planted foot travels backwards relative to the pelvis. The return
      // phase raises the heel, swings the knee and levels the sole for contact.
      const phase = this.phase + (i ? 0 : Math.PI);
      const u = T.MathUtils.euclideanModulo(phase / (2 * Math.PI) + 0.25, 1);
      const contact = 0.5 - 0.23 * run;
      const t = Math.max(0, (u - contact) / (1 - contact));
      const lift = Math.sin(t * Math.PI) * stride;
      const reach =
        Math.min(
          crouch ? 0.24 : 0.39,
          (Math.PI * speed * contact) / Math.max(0.01, cadence),
        ) * Math.min(1, speed / 0.85);
      const travel =
        reach * (u < contact ? 1 - (2 * u) / contact : -Math.cos(Math.PI * t));
      const lateral = this.strafe || 0;
      const forward =
        travel * Math.sqrt(Math.max(0, 1 - lateral * lateral)) - 0.023;
      const height = Math.max(
        0.2,
        this.hips.position.y - 0.135 - lift * (0.078 + run * 0.143),
      );
      const cross = travel * lateral * back + (i ? 1 : -1) * 0.024;
      const down = Math.hypot(height, cross);
      const span = T.MathUtils.clamp(Math.hypot(down, forward), 0.12, 0.737);
      const angle = (a, b, c) =>
        Math.acos(
          T.MathUtils.clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1),
        );
      const hip = Math.atan2(forward, down) + angle(0.394, span, 0.344);
      const knee = angle(0.394, 0.344, span) - Math.PI;
      thigh.rotation.order = "ZXY";
      const legEase = (from, to) =>
        T.MathUtils.lerp(from, to, 1 - Math.exp(-dt * (19 + run * 16)));
      thigh.rotation.x = legEase(thigh.rotation.x, hip);
      thigh.rotation.z = ease(thigh.rotation.z, Math.atan2(cross, height));
      shin.rotation.x = legEase(shin.rotation.x, knee);
      ankle.rotation.x =
        -shin.rotation.x - thigh.rotation.x - lift * (0.43 + run * 0.42);
      ankle.rotation.z = -thigh.rotation.z;
    });
    movePose(this, dt, speed, stance, falling, back);
    this.solveArms(armed, low);
  }
  shoulder() {
    return this.chest.localToWorld(new V(0.17, 0.426, -0.124));
  }
  align(point) {
    const grip = this.grip,
      c = this.chest;
    const anchor = this.shoulder(),
      v = point.clone().sub(anchor);
    const ahead = new V(0, 0, -1).applyQuaternion(this.root.quaternion);
    if (this.view) {
      const a = this.zoom;
      anchor
        .set(
          0.157 * (1 - a),
          -0.171 + (this.weapon === 1 ? 0.022 : 0.09) * a,
          -0.064,
        )
        .applyQuaternion(this.view.quaternion)
        .add(this.view.position);
      v.copy(point).sub(anchor);
      ahead.set(0, 0, -1).applyQuaternion(this.view.quaternion);
    }
    if (v.dot(ahead) < 0.35) v.copy(ahead);
    const q = c.getWorldQuaternion(new T.Quaternion()).invert();
    const look = new T.Matrix4().lookAt(
      anchor,
      anchor.clone().add(v),
      new V(0, 1, 0),
    );
    grip.quaternion
      .copy(q)
      .multiply(new T.Quaternion().setFromRotationMatrix(look));
    // Keep the butt planted on the shoulder as pitch changes.
    const depth = this.weapon === 3 ? 0.33 : this.weapon === 12 ? 0.37 : 0.262;
    grip.position
      .copy(c.worldToLocal(anchor))
      .add(new V(0, 0, -depth).applyQuaternion(grip.quaternion));
    if (this.drawTime > 0) {
      grip.rotateX(-this.drawTime * 0.82);
      grip.rotateZ(-this.drawTime * 0.4);
      grip.position.y -= 0.14 * this.drawTime;
    }
    this.solveArms(true, false);
  }
  freeHand(i) {
    const { fore, hand } = this.arms[i];
    if (hand.parent !== fore) fore.add(hand);
    fore.scale.y = 1;
    hand.position.set(0, -0.323, 0);
    hand.rotation.set(i ? -0.12 : 1.4, 0, i ? 0.13 : -0.13);
    hand.visible = true;
  }
  solveArms(armed, low) {
    if (this.weapon === 6) {
      const f = Math.sin(((this.slash || 0) / 0.38) * Math.PI);
      this.grip.position.set(0.226, 0.31 + f * 0.096, -0.352 - f * 0.21);
      this.grip.rotation.set(-0.21 + f * 0.4, 0.25 * f, 0);
    }
    this.arms.forEach(({ arm, fore, hand }, i) => {
      fore.scale.y = 1;
      hand.visible = true;
      const w = i ? this.motion : -this.motion;
      if (!armed || (!i && (this.weapon === 5 || this.weapon === 6))) {
        arm.rotation.set(low ? 1.9 : -w * 0.78, 0, i ? 0.1 : -0.1);
        fore.rotation.set(0.29, 0, 0);
        this.freeHand(i);
        return;
      }
      if (hand.parent !== this.chest) this.chest.add(hand);
      // Solve both arms from the weapon in chest space, with elbows out.
      const down = new V(0, -1, 0);
      const target = socket(this.weapon, i)
        .applyQuaternion(this.grip.quaternion)
        .add(this.grip.position)
        .sub(arm.position);
      if (!i && this.crawl)
        target.add(new V(-0.12, -0.16, 0.22 + 0.13 * this.motion));
      if (!i && this.reloadMotion) {
        const { t, travel } = this.reloadMotion;
        const mag = new V(-0.077, -0.135 - 0.195 * travel, -0.105)
          .applyQuaternion(this.grip.quaternion)
          .add(this.grip.position)
          .sub(arm.position);
        target.lerp(mag, Math.min(1, t * 2.8));
      }
      hand.position.copy(target).add(arm.position);
      hand.quaternion.copy(this.grip.quaternion);
      const reach = target.length();
      // The forward hand needs extra reach as the camera moves to eye level.
      if (this.skin)
        fore.scale.y = T.MathUtils.clamp((reach - 0.255) / 0.323, 0.85, 1.66);
      const lower = 0.315 * fore.scale.y;
      const length = T.MathUtils.clamp(reach, 0.072, 0.286 + lower);
      const axis = target.normalize();
      const pole = new V(i ? 0.6 : -0.57, -1, 0.42);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const along =
        (length * length + 0.29 * 0.29 - lower * lower) / (2 * length);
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
