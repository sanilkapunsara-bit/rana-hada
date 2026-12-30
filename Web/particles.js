import * as T from "three";
const V = T.Vector3;
export class Particles {
  constructor(w) {
    this.w = w;
    this.pool = [];
    this.cursor = 0;
    const brass = new T.CylinderGeometry(0.006, 0.007, 0.035, 9),
      drop = new T.IcosahedronGeometry(0.016, 0);
    const metal = new T.MeshStandardMaterial({
      color: 0xd1a454,
      metalness: 0.56,
      roughness: 0.36,
    });
    for (let i = 0; i < 176; i++) {
      const shell = i < 48,
        m = new T.Mesh(
          shell ? brass : drop,
          shell ? metal : new T.MeshBasicMaterial(),
        );
      m.visible = false;
      w.scene.add(m);
      this.pool.push({ m, v: new V(), shell });
    }
    this.shellIndex = 0;
  }
  emit(at, v, color, size = 1) {
    const a =
      this.pool[color ? 48 + (this.cursor++ % 128) : this.shellIndex++ % 48];
    a.m.position.copy(at);
    a.m.visible = true;
    a.m.scale.setScalar(size);
    a.v.copy(v);
    if (color) a.m.material.color.setHex(color);
    a.life = color ? 0.35 + Math.random() * 0.42 : 9;
  }
  shot(gun) {
    const port = gun.getObjectByName("shell_eject") || gun;
    const pt = port.getWorldPosition(new V());
    const vel = new V(
      1.3 + Math.random(),
      1.45 + Math.random(),
      0.5 + Math.random(),
    ).applyQuaternion(gun.getWorldQuaternion(new T.Quaternion()));
    this.emit(pt, vel);
  }
  hit(point, blood = false, blast = false) {
    for (let i = 0; i < (blast ? 56 : 10); i++) {
      const v = new V(
        Math.random() - 0.5,
        Math.random() * 0.87,
        Math.random() - 0.5,
      ).multiplyScalar(blast ? 11 : 2.25);
      this.emit(
        point,
        v,
        blood
          ? i % 2
            ? 0x73140c
            : 0x4b1110
          : blast && i % 4 === 0
            ? 0xf19444
            : 0x90795a,
        blast ? 2 + Math.random() * 6 : 0.45 + Math.random() * 0.68,
      );
    }
  }
  tick(dt) {
    for (const a of this.pool) {
      const { m, v } = a;
      if (!m.visible) continue;
      if ((a.life -= dt) <= 0) {
        m.visible = false;
        continue;
      }
      const p = m.position;
      v.y -= 9.81 * dt;
      p.addScaledVector(v, dt);
      const floor = this.w.sim.height(p.x, p.z) + 0.008;
      if (p.y < floor) {
        if (!a.shell) {
          m.visible = false;
          continue;
        }
        p.y = floor;
        v.multiplyScalar(0.32);
        v.y *= -1;
        if (v.y < 0.2) {
          v.set(0, 0, 0);
          m.rotation.x = Math.PI / 2;
          continue;
        }
      }
      if (a.shell) {
        m.rotation.x += dt * 18;
        m.rotation.y += dt * 11;
      } else m.scale.multiplyScalar(1 - dt * 1.25);
    }
  }
}
