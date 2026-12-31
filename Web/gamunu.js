import * as T from "three";
import footprints from "./gamunu.json" with { type: "json" };
import { baseModel } from "./models.js";
import { part, joint } from "./rig.js";
export const insideBase = (x, z) => Math.abs(x) < 52 && z > -56 && z < 49;
export function gamunu(w) {
  const base = baseModel();
  if (!base) return;
  base.position.y = -0.058;
  w.scene.add(base);
  base.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (/barb|grill|fence/i.test(m.name)) {
      m.side = T.DoubleSide;
      m.alphaTest = 0.43;
      m.transparent = false;
    }
    m.roughness = 0.85;
    m.metalness = 0.04;
  });
  for (const [x, z, width, depth, h] of footprints)
    w.add(x, h / 2, z, width, h, depth);
  for (const [x, z, width, depth] of [
    [34, -44, 31, 19],
    [33, -15, 32, 31],
  ])
    w.add(x, 4, z, width, 8, depth);
  // Keep the obstacle course clear through the central apron.
  const doors = [];
  for (const side of [-1, 1]) {
    const gate = joint(w.scene);
    for (let n = 0; n < 16; n++)
      part(gate, 0x374135, -2.36 + n * 0.315, 1.46, 0, 0.21, 2.85, 0.11);
    for (const y of [0.21, 1.09, 2.68])
      part(gate, 0x495140, 0, y, 0, 5.06, 0.12, 0.17);
    part(gate, 0x505e4c, 0, 1.43, 0, 5.45, 0.13, 0.16).rotation.z = side * 0.48;
    for (let i = 0; i < 12; i++)
      part(
        gate,
        i % 2 ? 0x292921 : 0xd19e36,
        -2.31 + i * 0.42,
        0.91,
        -0.113,
        0.415,
        0.24,
        0.048,
      );
    doors.push({ side, gate });
  }
  const pole = joint(w.scene, 6.6, 0, 15);
  part(
    pole,
    0x706f60,
    0,
    5.25,
    0,
    0.16,
    10.5,
    0.16,
    new T.CylinderGeometry(0.41, 0.53, 1, 16),
  );
  part(
    pole,
    0xd8bc72,
    0,
    10.55,
    0,
    0.25,
    0.25,
    0.25,
    new T.SphereGeometry(0.5),
  );
  part(pole, 0x787564, 0, 0.24, 0, 1.35, 0.47, 1.35);
  w.add(6.6, 5, 15, 0.4, 10, 0.4);
  const flag = new T.Mesh(
    new T.PlaneGeometry(4.6, 2.3, 32, 12).translate(2.3, 0, 0),
    new T.MeshStandardMaterial({
      map: new T.TextureLoader().load("./TemplateData/crest.svg", (t) => {
        t.colorSpace = T.SRGBColorSpace;
      }),
      side: T.DoubleSide,
      roughness: 0.85,
    }),
  );
  flag.position.y = 9.1;
  flag.castShadow = true;
  pole.add(flag);
  let open = 0,
    last = -1;
  w.baseTick = (p, time, dt) => {
    const near = Math.hypot(p.x - 0.4, p.z - 46.7) < 10;
    const a = T.MathUtils.clamp(open + (near ? 1 : -1) * dt * 0.78, 0, 1);
    if (a !== last) {
      for (const d of doors) {
        if (d.box) w.remove(d.box);
        const x = 0.4 + d.side * (2.5 + 5.1 * T.MathUtils.smoothstep(a, 0, 1));
        d.gate.position.set(x, 0, 46.7);
        d.box = w.add(x, 1.49, 46.7, 5, 3, 0.22);
      }
      last = open = a;
    }
    if (p.lengthSq() < 26000) {
      const pos = flag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(
          i,
          x *
            (0.095 * Math.sin(x * 3.3 - time * 4 + pos.getY(i) * 0.36) +
              0.045 * Math.sin(x * 6 - time * 5)),
        );
      }
      pos.needsUpdate = true;
      flag.geometry.computeVertexNormals();
    }
  };
  w.baseTick(new T.Vector3(), 0, 0);
}
