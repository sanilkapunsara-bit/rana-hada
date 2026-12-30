import { fortify, sites } from "./front.js";
import * as T from "three";
import { finish, palm, crown, fronds, leaves, sky } from "./forest.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V } from "./rig.js";
import { Collision } from "./collision.js";
const cube = new T.BoxGeometry(),
  stone = new T.IcosahedronGeometry(0.5, 1),
  trunk = new T.CylinderGeometry(0.31, 0.55, 1, 10);
const tile = 64,
  pi = Math.PI;

import { soil, Grass, breeze } from "./materials.js";
import { createWater } from "./water.js";
const wood = finish("rough_wood"),
  bark = finish("palm_bark"),
  rockMat = finish("mossy_rock"),
  plaster = finish("plastered_wall_02"),
  tiles = finish("clay_roof_tiles_02");
const sack = new RoundedBoxGeometry(1, 1, 1, 2, 0.22);
function seeded(n) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
class Batch {
  pts = [];
  uvs = [];
  quad(a, b, c, d, col, lo = 0, hi = 1) {
    this.tri(a, b, c, col);
    this.tri(a, c, d, col);
    this.uvs.push(0, lo, 1, lo, 1, hi, 0, lo, 1, hi, 0, hi);
  }
  colors = [];
  tri(a, b, c, color) {
    this.pts.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
  }
  put(geo, color, x, y, z, w, h, d, angle = 0, tilt = 0) {
    const tint = new T.Color(color);
    const m = new T.Matrix4().compose(
      new V(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(tilt, angle, 0, "YXZ")),
      new V(w, h, d),
    );
    const pos = geo.attributes.position,
      v = new V();
    for (let i = 0; i < (geo.index?.count || pos.count); i++) {
      v.fromBufferAttribute(
        pos,
        geo.index ? geo.index.array[i] : i,
      ).applyMatrix4(m);
      this.pts.push(v.x, v.y, v.z);
      this.colors.push(tint.r, tint.g, tint.b);
    }
  }
  build(parent, mat = wood) {
    if (!this.pts.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pts, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    if (this.uvs.length)
      g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    else {
      const uv = new Float32Array((this.pts.length / 3) * 2);
      for (let i = 0, j = 0; i < this.pts.length; i += 3) {
        const [x, y, z] = [this.pts[i], this.pts[i + 1], this.pts[i + 2]];
        const n = g.attributes.normal.array;
        const vertical = mat !== soil && Math.abs(n[i + 1]) < 0.7;
        const sz =
          mat === soil
            ? 3.25
            : mat === tiles
              ? 2.36
              : mat === plaster
                ? 3
                : 1.8;
        uv[j++] =
          (vertical && Math.abs(n[i]) > Math.abs(n[i + 2]) ? z : x) / sz;
        uv[j++] = (vertical ? y : -z) / sz;
        if (mat === wood) {
          for (let k = 0; k < 3; k++)
            this.colors[i + k] = Math.min(1.7, this.colors[i + k] * 3.2 + 0.16);
        }
        if (mat === plaster) {
          const ao = 0.57 + 0.43 * Math.min(1, Math.max(0, y * 0.5));
          for (let k = 0; k < 3; k++) this.colors[i + k] *= ao * 1.24;
        }
      }
      g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    }
    g.computeBoundingSphere();
    const o = new T.Mesh(g, mat);
    o.receiveShadow = o.castShadow = true;
    parent.add(o);
    return o;
  }
}
export const bases = [
  [0, 0],
  [97, -83],
  [-86, -143],
  [270, 29],
  [-261, 181],
  [96, 262],
  [-282, -293],
];
export const houses = bases.flatMap(([x, z], i) =>
  i
    ? [
        [x - 12, z - 9],
        [x + 11, z - 9],
        [x + 13, z + 10],
      ]
    : [
        [-14, -9],
        [17, -23],
      ],
);
export const zones = [
  "Gamunu",
  "Echo Outpost",
  "Hill Village",
  "East Station",
  "River Hamlet",
  "South Camp",
  "Summit Post",
];
export function region(p) {
  let nearest = 0,
    d = Infinity;
  bases.forEach(([x, z], i) => {
    let n = Math.hypot(x - p.x, z - p.z);
    if (n < d) {
      d = n;
      nearest = i;
    }
  });
  for (const s of sites)
    if (
      Math.hypot(s.x - p.x, s.z - p.z - (s.major ? 13 : 0)) <
      (s.major ? 40 : 18)
    )
      return { i: -1, d: 0, name: s.id };
  return { i: nearest, d, name: d > 56 ? "Highland Forest" : zones[nearest] };
}
export class World extends Collision {
  constructor(sim, scene) {
    super(sim);
    this.scene = scene;
    this.chunks = new Map();
    this.queue = [];
    this.brush = [];
    this.sun = new T.DirectionalLight(0xffdda1, 2.45);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -32,
      right: 32,
      top: 32,
      bottom: -32,
      near: 0.5,
      far: 210,
    });
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.026;
    this.hemi = new T.HemisphereLight(0xdceaff, 0xd3c6ac, 1.68);
    scene.fog = new T.FogExp2(0xc9dfdc, 0.007);

    this.fill = new T.DirectionalLight(0xfff1da, 0.54);
    this.fill.position.set(-2, 3, 4);
    scene.add(this.fill);
    this.sky = sky(scene.fog.color);
    scene.add(this.sky, this.sun, this.sun.target, this.hemi);
    this.water = createWater();
    scene.add(this.water);
    this.structures();
    fortify(this, Batch, plaster);
  }
  structures() {
    const b = new Batch(),
      walls = new Batch(),
      roofs = new Batch();
    const beacon = new T.MeshStandardMaterial({
      emissive: 0xff4412,
      emissiveIntensity: 9,
    });
    const wall = (col, x, y, z, w, h, d) => {
      const bag = col === 0x948663;
      const masonry = [
        0x97917a, 0xe0be89, 0xc9c6ab, 0x595e54, 0x858773,
      ].includes(col);
      (masonry ? walls : b).put(
        bag ? sack : cube,
        bag ? 0x938768 : col,
        x,
        y,
        z,
        w,
        h,
        d,
        bag ? 0.06 * Math.sin(x * 7 + y * 11) : 0,
      );
      this.add(x, y, z, w, h, d);
    };
    for (const [x, z] of houses) {
      let y = this.sim.height(x, z);
      const abandoned = x < -40;
      const tint = abandoned ? 0x97917a : x > 0 ? 0xe0be89 : 0xc9c6ab;
      for (const i of [-1, 1]) {
        wall(tint, x + 3.5 * i, y + 0.88, z, 0.22, 4.4, 6);
        wall(tint, x + 2.25 * i, y + 0.88, z + 3, 2.5, 4.4, 0.22);
        wall(tint, x + 2.7 * i, y + 0.88, z - 3, 1.6, 4.4, 0.22);
        b.put(
          cube,
          0x533e2e,
          x + 1.01 * i,
          y + 1.08,
          z + 3.13,
          0.14,
          2.32,
          0.14,
        );
        if (!abandoned || i === 1)
          roofs.put(
            cube,
            0xf8e8d6,
            x,
            y + 3.52,
            z + 1.77 * i,
            8,
            0.19,
            3.85,
            0,
            i * 0.251,
          );
      }

      for (const side of [-1, 1]) {
        for (const end of [-1, 1])
          b.put(
            cube,
            0x594637,
            x + 3.53 * side,
            y + 1.45,
            z + 3.06 * end,
            0.17,
            3.22,
            0.17,
          );
        for (let j = 0; j < 8; j++)
          b.put(
            cube,
            0x684e35,
            x - 3.5 + j,
            y + 3.33,
            z + 1.77 * side,
            0.083,
            0.16,
            3.89,
            0,
            0.251 * side,
          );
        b.put(cube, 0x564430, x, y + 2.87, z + 3.61 * side, 8.06, 0.24, 0.15);
        b.put(
          cube,
          0x594831,
          x + 2.23 * side,
          y + 0.18,
          z + 3.1,
          2.55,
          0.23,
          0.1,
        );
        b.put(
          cube,
          0x69523a,
          x + 2.7 * side,
          y + 1.03,
          z - 3.13,
          1.74,
          0.12,
          0.25,
        );
        for (let j = 0; j < 4; j++)
          b.put(
            cube,
            0x443b2a,
            x + side * (2.08 + j * 0.397),
            y + 1.66,
            z - 3.06,
            0.052,
            1.21,
            0.069,
          );
      }
      b.put(cube, 0x453422, x, y + 2.24, z + 3.14, 2.22, 0.151, 0.155);
      wall(tint, x, y - 0.23, z - 3, 4, 2.55, 0.22);
      wall(tint, x, y + 2.65, z - 3, 4, 0.8, 0.22);
      wall(tint, x, y + 2.65, z + 3, 2, 0.8, 0.22);
      if (!abandoned) wall(0x4c3e2c, x, y + 3.05, z, 8, 0.14, 7);
      else
        for (let j = -3; j <= 3; j++)
          b.put(cube, 0x54402e, x + j, y + 3, z, 0.15, 0.25, 6.4);
    }
    for (const [x, z] of bases) {
      for (let i = 0; i < 11; i++) {
        const a = x - 8.7,
          y = this.sim.height(a, z - i * 2);
        wall(0x745539, a, y + 0.49, z - i * 2, 0.18, 1.21, 0.18);
        if (i !== 10)
          for (let k = 0; k < 2; k++)
            wall(
              0x987453,
              a,
              y + 0.46 + k * 0.46,
              z - i * 2 - 1,
              0.11,
              0.14,
              2.1,
            );
      }
      // Raised sentry posts, radio aerials and striped gate arms.
      if (x >= 0) {
        const u = x - 6.2,
          v = z - 23,
          h = this.sim.height(u, v);
        for (const dx of [-1.25, 1.25])
          for (const dz of [-1.25, 1.25]) {
            wall(0x514b37, u + dx, h + 2.8, v + dz, 0.185, 7.2, 0.185);
            b.put(
              cube,
              0x5d543d,
              u + dx,
              h + 1.91,
              v,
              0.115,
              4.44,
              0.178,
              0,
              Math.sign(dz) * 0.607,
            );
          }
        wall(0x64583c, u, h + 4, v, 3.4, 0.2, 3.4);
        for (const side of [-1, 1]) {
          wall(0x66623e, u, h + 4.55, v + 1.32 * side, 2.83, 1, 0.16);
          wall(0x595b38, u + 1.32 * side, h + 4.55, v, 0.16, 1, 2.83);
        }
        wall(0x444a30, u, h + 6.4, v, 3.8, 0.22, 3.8);
        b.put(cube, 0x403e34, u + 0.79, h + 7.9, v, 0.064, 3.5, 0.064);
        for (let j = 0; j < 4; j++)
          b.put(
            cube,
            0x302d23,
            u + 0.79,
            h + 8.6 + j * 0.28,
            v,
            1.25 - j * 0.24,
            0.05,
            0.06,
          );
        const lamp = new T.Mesh(cube, beacon);
        lamp.scale.set(0.18, 0.22, 0.18);
        lamp.position.set(u + 0.79, h + 9.72, v);
        this.scene.add(lamp);
        if (x > 0)
          for (let j = 0; j < 12; j++)
            wall(
              j % 2 ? 0xe7d7a6 : 0xab492c,
              x - 3 + j * 0.55,
              this.sim.height(x, z + 14) + 0.86,
              z + 14,
              0.55,
              0.15,
              0.16,
            );
      }
      const yy = this.sim.height(x + 7, z + 4);
      for (let i = 0; i < 2; i++)
        wall(0x545c39, x + 6.6 + i, yy + 0.55, z + 4, 1, 1.1, 1);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++)
          wall(
            0x948663,
            x + 5 + i * 0.94 + j * 0.08,
            this.sim.height(x + 5 + i * 0.94, z - 7) + 0.15 + j * 0.29,
            z - 7,
            0.93,
            0.29,
            0.57,
          );
    }
    // Low practice tunnel
    for (const x of [-5.85, -4.15]) wall(0x595e54, x, 0.55, 1, 0.17, 1.1, 4);
    wall(0x858773, -5, 1.04, 1, 1.9, 0.19, 4);
    b.build(this.scene);
    walls.build(this.scene, plaster);
    roofs.build(this.scene, tiles);
  }
  make(cx, cz, detail) {
    const rnd = seeded(38417 + cx * 2221 + cz * 37),
      x0 = cx * tile - 32,
      z0 = cz * tile - 32;
    const leaf = new Batch(),
      trees = new Batch(),
      rocks = new Batch(),
      floras = new Batch(),
      flora = seeded(2389 + cx * 127 + cz * 41),
      ground = new Batch(),
      blocks = [],
      cover = [],
      group = new T.Group();
    const h = this.sim.height,
      step = detail ? 2 : 4;
    const pt = (x, z) => [x, h(x, z), z];

    const tint = new T.Color(0xffffff);
    for (let x = x0; x < x0 + tile; x += step)
      for (let z = z0; z < z0 + tile; z += step) {
        const a = pt(x, z),
          c = pt(x + step, z + step);
        ground.tri(a, pt(x, z + step), c, tint);
        ground.tri(a, c, pt(x + step, z), tint);
      }
    const terrain = ground.build(group, soil);
    terrain.castShadow = false;
    for (let j = 0; j < 48; j++) {
      const landmark = cx === 0 && cz === 0 && j < 6;
      const x = landmark ? [-8, 7, -10, 8, -19, 17][j] : x0 + rnd() * tile,
        z = landmark ? [-7, -13, -19, -26, -12, -7][j] : z0 + rnd() * tile,
        y = h(x, z),
        s = landmark ? 8 + j * 0.99 : 4 + rnd() * 7,
        type = landmark ? 1 : rnd();
      if (
        !landmark &&
        (this.sim.water(x, z) < 1 ||
          (Math.abs(x - 97) < 7 && z > -81 && z < -27) ||
          Math.abs(x - 11) < 4.4 ||
          Math.abs(z - 14) < 3 ||
          sites.some(
            (s) =>
              Math.abs(s.x - x) < (s.major ? 21 : 10) &&
              z - s.z > (s.major ? -20 : -10) &&
              z - s.z < (s.major ? 50 : 14),
          ) ||
          bases.some(
            ([a, b]) =>
              (Math.abs(x - a) < 19 && Math.abs(z - b) < 29) ||
              (Math.abs(x) < 6 && Math.abs(z) < 52),
          ))
      )
        continue;
      const rock = type < 0.14,
        isPalm = type > 0.54;
      const w = rock ? 2.18 : 0.43;
      blocks.push(
        this.add(x, y + (rock ? 0.51 : s / 2), z, w, rock ? 1.44 : s + 0.2, w),
      );
      if (rock) {
        rocks.put(stone, 0xffffff, x, y + 0.4, z, 3.35, 2.3, 3.18, x);
        continue;
      }
      trees.put(
        trunk,
        isPalm ? 0xeeeadd : 0x998d77,
        x,
        y + s * 0.48,
        z,
        isPalm ? 0.43 : 0.64,
        s * 1.04,
        isPalm ? 0.43 : 0.64,
        x,
      );
      if (isPalm) {
        palm(leaf, x, y, z, s, flora, detail);
        if (detail)
          for (let i = 0; i < 8; i++)
            trees.put(
              stone,
              0x928a58,
              x + Math.sin(i * 2.4) * 0.22,
              y + s - 0.19 + flora() * 0.24,
              z + 0.19 * Math.cos(i * 2.4),
              0.23,
              0.37,
              0.22,
              i,
            );
      } else {
        for (let i = 0; i < 5; i++) {
          const a = i * 2.4 + z;
          trees.put(
            trunk,
            0xb1a894,
            x + Math.sin(a) * 0.69,
            y + s - 1.1,
            z + Math.cos(a) * 0.69,
            0.23,
            2.6,
            0.23,
            a,
            0.68,
          );
          crown(
            floras,
            x + Math.sin(a) * 1.39,
            y + s - 1.15 + flora() * 0.9,
            z + Math.cos(a) * 1.39,
            2.84,
            flora,
            detail ? 17 : 7,
          );
        }
      }
      if (!isPalm)
        crown(floras, x, y + s - 0.85, z, 3.25, flora, detail ? 16 : 7);
      if (detail) crown(floras, x, y - 0.2, z, 1.13, flora, 13);
    }
    if (detail) {
      for (let j = 0; j < 180; j++) {
        const x = x0 + flora() * tile,
          z = z0 + flora() * tile;
        if (
          Math.abs(x - 11) < 3.55 ||
          Math.abs(z - 14) < 3 ||
          this.sim.water(x, z) < 0.5 ||
          houses.some(([a, b]) => Math.abs(x - a) < 4 && Math.abs(z - b) < 4)
        )
          continue;
        const nearRange = Math.abs(x) < 6 && Math.abs(z + 12) < 17;
        if (nearRange) continue;
        const spot = new V(x, h(x, z), z);
        cover.push(spot);
        this.brush.push(spot);
        crown(floras, x, h(x, z) - 0.13, z, 0.38 + flora() * 0.77, flora, 7);
      }
      if (cx === 0 && cz === 0)
        for (const [x, z] of [
          [-7, -5],
          [-9, -13],
          [6, -8],
          [7, -12],
          [15, -16],
          [-8, 2],
          [8, -20],
          [-4, -29],
          [5, -32],
        ]) {
          crown(floras, x, h(x, z) - 0.19, z, 1.23, flora, 19);
          rocks.put(stone, 0xb9b8b3, x, h(x, z) - 0.13, z, 1.65, 1.2, 1.41, z);
        }
    }
    const grass = detail ? new Grass(group, 3100) : null;
    if (detail)
      for (let j = 0; j < 3100; j++) {
        const x = x0 + rnd() * tile,
          z = z0 + rnd() * tile;
        if (
          Math.abs(x - 11) < 3.4 ||
          Math.abs(z - 14) < 2.6 ||
          (Math.abs(x) < 5.8 && Math.abs(z + 12) < 17) ||
          this.sim.water(x, z) < 1 ||
          houses.some(([u, v]) => Math.abs(u - x) < 4 && Math.abs(v - z) < 4)
        )
          continue;
        const y = h(x, z) - 0.08,
          size = rnd() * 0.44 + 0.15,
          col = new T.Color(rnd() < 0.5 ? 0x969557 : 0x536633);
        grass.add(x, y, z, size, col);
      }
    trees.build(group, bark);
    rocks.build(group, rockMat);
    leaf.build(group, fronds);
    floras.build(group, leaves);
    this.scene.add(group);
    return { group, blocks, detail, cx, cz, cover };
  }
  free(key) {
    const c = this.chunks.get(key);
    if (!c) return;
    const old = new Set(c.cover);
    this.brush = this.brush.filter((p) => !old.has(p));
    for (const b of c.blocks) this.remove(b);
    this.scene.remove(c.group);
    c.group.children.forEach((o) =>
      o.isInstancedMesh ? o.dispose() : o.geometry.dispose(),
    );
    this.chunks.delete(key);
  }
  stream(p, quality) {
    const cx = Math.round(p.x / tile),
      cz = Math.round(p.z / tile),
      key = [cx, cz, quality].join();
    if (key !== this.last) {
      this.last = key;
      this.queue = [];
      const far = [2, 3, 4][quality];
      this.scene.fog.density = [0.014, 0.009, 0.007][quality];
      for (const [k, c] of this.chunks)
        if (Math.max(Math.abs(cx - c.cx), Math.abs(cz - c.cz)) > far)
          this.free(k);
      for (let i = -far; i <= far; i++)
        for (let j = -far; j <= far; j++) {
          let a = cx + i,
            b = cz + j,
            k = a + "," + b,
            d = Math.hypot(i, j),
            detail = d < 1.5;
          if (this.chunks.get(k)?.detail !== detail)
            this.queue.push({ k, a, b, d, detail });
        }
      this.queue.sort((a, b) => a.d - b.d);
    }
    if (this.queue.length) {
      const { k, a, b, detail } = this.queue.shift();
      this.free(k);
      this.chunks.set(k, this.make(a, b, detail));
    }
  }
  tick(p, time, quality, cam) {
    this.stream(p, quality);
    for (const { site, mesh } of this.posts)
      mesh.visible =
        Math.hypot(site.x - p.x, site.z - p.z) < (site.major ? 215 : 167);
    breeze.value = time;
    const a = time * 0.0026 + 1,
      day = T.MathUtils.clamp(Math.sin(a) * 1.7, 0, 1);
    this.fill.intensity = 0.055 + day * 0.61;
    this.hemi.intensity = 0.54 + day * 1.47;
    this.sun.intensity = 0.12 + day * 2.84;
    this.sun.target.position.copy(p);
    this.sun.position
      .set(Math.cos(a) * 86, Math.max(0.14, Math.sin(a)) * 45, -98)
      .add(p);
    this.sky.position.copy(p);
    this.scene.fog.color.set(0x304461).lerp(new T.Color(0xabbec0), day);
    this.sky.material.uniforms.day.value = day;
    this.sky.material.uniforms.sun.value
      .copy(this.sun.position)
      .sub(p)
      .normalize();
    // Only cull a chunk if the entire bounds lie in one wall's shadow cone.
    for (const c of this.chunks.values()) {
      c.group.visible = true;
      if (c.detail) continue;
      const x = c.cx * tile,
        z = c.cz * tile,
        eye = cam.position;
      this.nearby(eye, 5, (b) => {
        if (!c.group.visible || b.max.y < eye.y || b.min.y > eye.y) return;
        for (const dx of [-32, 32])
          for (const dz of [-32, 32])
            for (const y of [
              -3,
              24 + Math.max(0, Math.abs(x) - 310, Math.abs(z) - 310) * 0.4,
            ]) {
              const dir = new V(x + dx, y, z + dz).sub(eye).normalize();
              if (!new T.Ray(eye, dir).intersectsBox(b)) return;
            }
        c.group.visible = false;
      });
    }
  }
}
