import { Box3, Ray, Vector3 as V } from "three";
export class Collision {
  constructor(sim) {
    this.sim = sim;
    this.cells = new Map();
    this.solids = new Set();
  }
  add(x, y, z, w, h, d) {
    const b = new Box3(
      new V(x - w / 2, y - h / 2, z - d / 2),
      new V(x + w / 2, y + h / 2, z + d / 2),
    );
    this.solids.add(b);
    this.each(b.min, b.max, (key) => {
      if (!this.cells.has(key)) this.cells.set(key, new Set());
      this.cells.get(key).add(b);
    });
    return b;
  }
  remove(b) {
    this.solids.delete(b);
    this.each(b.min, b.max, (key) => this.cells.get(key).delete(b));
  }
  each(a, b, fn) {
    for (let x = Math.floor(a.x / 10); x <= Math.floor(b.x / 10); x++)
      for (let z = Math.floor(a.z / 10); z <= Math.floor(b.z / 10); z++)
        fn(x * 1000 + z);
  }
  nearby(p, r, fn) {
    this.each({ x: p.x - r, z: p.z - r }, { x: p.x + r, z: p.z + r }, (k) =>
      this.cells.get(k)?.forEach(fn),
    );
  }
  blocked(p, h, r = 0.28) {
    let hit = false;
    this.nearby(p, r, (b) => {
      if (
        b.max.y > p.y + 0.04 &&
        b.min.y < p.y + h &&
        b.max.x > p.x - r &&
        b.min.x < p.x + r &&
        b.max.z > p.z - r &&
        b.min.z < p.z + r
      )
        hit = true;
    });
    return hit;
  }
  floor(p) {
    let y = this.sim.height(p.x, p.z);
    this.nearby(p, 0.27, (b) => {
      if (
        b.max.y <= p.y + 0.055 &&
        b.max.x > p.x - 0.27 &&
        b.min.x < p.x + 0.27 &&
        b.max.z > p.z - 0.27 &&
        b.min.z < p.z + 0.27
      )
        y = Math.max(y, b.max.y);
    });
    return y;
  }
  trace(p, dir, max, r = 0) {
    const ray = new Ray(p, dir),
      out = new V(),
      tmp = new Box3();
    let d = max;
    // Query only cells touched by the swept segment, including camera radius.
    const end = ray.at(max, new V());
    this.each(
      { x: Math.min(p.x, end.x) - r, z: Math.min(p.z, end.z) - r },
      { x: Math.max(p.x, end.x) + r, z: Math.max(p.z, end.z) + r },
      (key) =>
        this.cells.get(key)?.forEach((b) => {
          if (!d || b.distanceToPoint(p) > d + r) return;
          const box = r ? tmp.copy(b).expandByScalar(r) : b;
          if (box.containsPoint(p)) {
            d = 0;
            return;
          }
          if (ray.intersectBox(box, out)) d = Math.min(d, p.distanceTo(out));
        }),
    );
    for (let s = 0; s < d; s += 0.24) {
      ray.at(s, out);
      if (out.y - r < this.sim.height(out.x, out.z)) {
        d = s;
        break;
      }
    }
    return { d, point: ray.at(d, out) };
  }
}
