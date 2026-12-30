import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { uniform, surface } from "./materials.js";

const V = T.Vector3,
  tau = 2 * Math.PI;
const cloth = [uniform(false), uniform(true)],
  kit = surface(0xffffff);
kit.vertexColors = true;
const cache = new Map();
// Build each rigid part of the skeleton once. Details share draw calls with
// the underlying fabric or hardware, even on the fully equipped player.
export function dress(soldier, enemy) {
  const dark = 0x242823,
    olive = 0x54583d,
    edge = 0x777359,
    strap = 0x444732,
    rubber = 0x20231f,
    trim = 0x88836a;
  const cam = cloth[Number(enemy)];
  function section(parent, name, build) {
    if (soldier.skin && name !== "fieldPack") return;
    const key = Number(enemy) + name;
    if (!cache.has(key)) {
      const batches = [[], []];
      function add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
        if (g.index) g = g.toNonIndexed();
        const col = new T.Color(c ?? 0xffffff),
          { position: p, normal: n, uv } = g.attributes;
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          const ao =
            0.77 +
            0.22 * n.getY(i) +
            0.09 * Math.cos(31 * p.getY(i) + 7 * p.getX(i));
          colors.push(col.r * ao, col.g * ao, col.b * ao);
          if (c == null && !g.userData.wrap) {
            const x = p.getX(i),
              y = p.getY(i),
              z = p.getZ(i);
            uv.setXY(i, (x + z * 0.67) * 2.3, (y + z * 0.22) * 2.3);
          }
        }
        g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
        batches[c == null ? 0 : 1].push(g);
      }
      const box = (c, x, y, z, w, h, d, r = 0.01, rx = 0, ry = 0, rz = 0) =>
        add(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, rx, ry, rz);
      const line = (c, r, ...pts) =>
        add(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(pts.map((p) => new V(...p))),
            pts.length * 3,
            r,
            6,
          ),
          c,
        );
      // Elliptical garment cross sections. Offset the rings and bunch the fabric
      // at cuffs and joints. UVs follow the circumference and the length of cloth.
      function loft(c, rows, fold = 0.0, segments = 20) {
        const pts = [],
          uv = [],
          idx = [];
        for (let j = 0; j < rows.length; j++) {
          const [y, w, d, z = 0] = rows[j];
          for (let i = 0; i <= segments; i++) {
            const a = (tau * i) / segments;
            const ripple =
              fold *
              (0.53 * Math.sin(5 * a + 12 * y) +
                0.32 * Math.cos(9 * a - 21 * y) +
                0.45 * Math.sin(65 * y + Math.sin(3 * a) * 2));
            pts.push(
              Math.sin(a) * (w + ripple),
              y + Math.sin(a * 3 + j * 0.6) * fold * 0.46,
              z + Math.cos(a) * (d + ripple),
            );
            uv.push(
              (i / segments - 0.5) *
                Math.max(
                  1,
                  Math.round(
                    rows.reduce((mx, r) => Math.max(mx, r[1]), 0) * 14,
                  ),
                ),
              y * 2.36,
            );
            if (j && i) {
              const k = pts.length / 3 - 1,
                t = k - segments - 1;
              idx.push(t - 1, t, k, k, t - 1 + segments + 1, t - 1);
            }
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        const flat = g.toNonIndexed();
        flat.userData.wrap = true;
        add(flat, c);
      }
      build(box, loft, line);
      cache.set(
        key,
        batches.flatMap((list, i) =>
          list.length ? [[mergeGeometries(list), i ? kit : cam]] : [],
        ),
      );
    }
    for (const [g, m] of cache.get(key)) {
      const o = new T.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      o.name = name;
      parent.add(o);
    }
  }
  section(soldier.hips, "belt", (box, loft) => {
    loft(
      null,
      [
        [-0.12, 0.134, 0.082],
        [-0.084, 0.181, 0.124],
        [-0.02, 0.196, 0.139],
        [0.08, 0.178, 0.127],
        [0.12, 0.162, 0.113],
      ],
      0.008,
    );
    loft(strap, [
      [0.018, 0.2, 0.15],
      [0.03, 0.205, 0.151],
      [0.091, 0.194, 0.144],
      [0.094, 0.18, 0.131],
    ]);
    for (let s of [-1, 1]) {
      box(olive, s * 0.198, 0.022, 0.018, 0.086, 0.141, 0.16, 0.021);
      box(strap, s * 0.237, 0.043, 0.018, 0.021, 0.063, 0.158);
      box(dark, s * 0.242, 0.03, 0.018, 0.023, 0.029, 0.035);
    }
  });
  section(soldier.chest, "carrier", (box, loft, line) => {
    loft(
      null,
      [
        [-0.032, 0.158, 0.12],
        [0.06, 0.177, 0.132],
        [0.15, 0.16, 0.119],
        [0.29, 0.195, 0.141],
        [0.405, 0.206, 0.137],
        [0.466, 0.211, 0.117],
        [0.498, 0.19, 0.104],
        [0.54, 0.093, 0.089],
        [0.584, 0.082, 0.081],
      ],
      0.008,
    );
    loft(olive, [
      [0.06, 0.18, 0.142],
      [0.09, 0.19, 0.158],
      [0.283, 0.205, 0.166],
      [0.393, 0.201, 0.154],
      [0.44, 0.18, 0.133],
    ]);
    box(strap, 0, 0.302, -0.142, 0.318, 0.288, 0.079, 0.035);
    for (let s of [-1, 1]) {
      box(
        olive,
        0.137 * s,
        0.46,
        0.006,
        0.073,
        0.118,
        0.279,
        0.03,
        0,
        0,
        0.18 * s,
      );
      box(dark, 0.137 * s, 0.44, -0.128, 0.066, 0.06, 0.024);
      box(olive, 0.085 * s, 0.228, -0.194, 0.153, 0.17, 0.061, 0.015);
      box(strap, 0.085 * s, 0.264, -0.229, 0.149, 0.052, 0.023);
      box(strap, 0.14 * s, 0.331, 0.157, 0.069, 0.399, 0.066, 0.021);
    }
  });
  section(soldier.chest, "fieldPack", (box, loft, line) => {
    // Compact field pack with gussets, double zips, compression straps and radio.
    box(strap, 0, 0.287, 0.2, 0.34, 0.403, 0.142, 0.046);
    box(null, 0, 0.288, 0.24, 0.337, 0.398, 0.171, 0.047);
    box(null, 0, 0.236, 0.324, 0.304, 0.242, 0.084, 0.032);
    box(null, 0, 0.406, 0.311, 0.302, 0.105, 0.08, 0.028);
    for (const y of [0.164, 0.209, 0.254, 0.299]) {
      box(olive, 0, y, 0.367, 0.285, 0.026, 0.007, 0.003);
      for (let i = -3; i <= 3; i++)
        box(strap, i * 0.038, y, 0.371, 0.003, 0.024, 0.002, 0.001);
    }
    for (let s of [-1, 1]) {
      const x = 0.105 * s;
      line(
        strap,
        0.006,
        [s * 0.153, 0.111, 0.274],
        [s * 0.162, 0.357, 0.277],
        [s * 0.138, 0.463, 0.268],
        [s * 0.078, 0.48, 0.259],
      );
      box(olive, x, 0.278, 0.373, 0.029, 0.336, 0.012, 0.005);
      box(rubber, x, 0.336, 0.382, 0.04, 0.055, 0.017, 0.006);
      box(edge, x, 0.336, 0.391, 0.026, 0.01, 0.004);
      box(null, s * 0.173, 0.213, 0.228, 0.074, 0.204, 0.141, 0.023);
      box(strap, s * 0.177, 0.24, 0.229, 0.079, 0.027, 0.146);
      box(dark, s * 0.183, 0.24, 0.305, 0.032, 0.04, 0.015);
      box(edge, s * 0.183, 0.24, 0.314, 0.02, 0.01, 0.003);
    }
    line(
      strap,
      0.012,
      [-0.057, 0.469, 0.235],
      [-0.042, 0.5, 0.225],
      [0.04, 0.5, 0.225],
      [0.057, 0.469, 0.235],
    );
    box(olive, 0, 0.41, 0.354, 0.142, 0.055, 0.008);
    for (let i = -1; i < 2; i++)
      box(dark, i * 0.022, 0.41, 0.36, 0.01, 0.034, 0.006);
    box(dark, -0.185, 0.327, 0.214, 0.064, 0.137, 0.088);
    line(
      rubber,
      0.008,
      [-0.182, 0.37, 0.22],
      [-0.192, 0.506, 0.219],
      [-0.22, 0.699, 0.21],
    );
    line(
      dark,
      0.005,
      [-0.17, 0.348, 0.24],
      [-0.207, 0.43, 0.22],
      [-0.18, 0.503, 0.11],
      [-0.105, 0.516, 0.082],
    );
  });
  section(soldier.head, "helmet", (box, loft, line) => {
    loft(0x744730, [
      [-0.044, 0.066, 0.063],
      [0.05, 0.078, 0.077],
      [0.139, 0.099, 0.111, -0.015],
      [0.227, 0.09, 0.096, -0.012],
      [0.25, 0.02, 0.03],
    ]);
    loft(0x373a2e, [
      [-0.016, 0.044, 0.071, -0.038],
      [0.018, 0.078, 0.101, -0.034],
      [0.067, 0.095, 0.118, -0.025],
      [0.094, 0.099, 0.109, -0.018],
      [0.111, 0.091, 0.098],
    ]);
    box(dark, 0, 0.128, -0.114, 0.198, 0.069, 0.057, 0.027);
    for (let s of [-1, 1]) {
      box(
        0x494439,
        s * 0.047,
        0.128,
        -0.142,
        0.079,
        0.044,
        0.015,
        0.007,
        0,
        -s * 0.23,
      );
      box(rubber, s * 0.11, 0.101, 0.002, 0.047, 0.131, 0.101, 0.021);
      box(olive, s * 0.132, 0.101, 0.006, 0.033, 0.105, 0.086, 0.016);
      line(
        dark,
        0.006,
        [s * 0.139, 0.095, 0.039],
        [s * 0.149, 0.144, 0.049],
        [s * 0.121, 0.209, 0.019],
      );
    }
    loft(
      null,
      [
        [0.113, 0.123, 0.143],
        [0.126, 0.143, 0.166],
        [0.158, 0.147, 0.169],
        [0.202, 0.136, 0.16],
        [0.247, 0.119, 0.137],
        [0.279, 0.088, 0.104],
        [0.293, 0.042, 0.057],
        [0.296, 0, 0],
      ],
      0.002,
      32,
    );
    loft(
      strap,
      [
        [0.11, 0.13, 0.153],
        [0.117, 0.147, 0.171],
        [0.132, 0.148, 0.173],
        [0.141, 0.145, 0.168],
        [0.145, 0.139, 0.16],
      ],
      0,
      32,
    );
    loft(
      olive,
      [
        [0.17, 0.146, 0.17],
        [0.19, 0.144, 0.169],
        [0.192, 0.137, 0.161],
      ],
      0,
      32,
    );
    box(olive, 0, 0.166, 0.169, 0.089, 0.049, 0.012);
    for (let s of [-1, 1]) {
      box(dark, 0.019 * s, 0.166, 0.176, 0.009, 0.029, 0.004);
      line(
        strap,
        0.002,
        [s * 0.063, 0.138, 0.149],
        [s * 0.064, 0.233, 0.13],
        [s * 0.054, 0.283, 0.063],
        [s * 0.056, 0.292, -0.016],
        [s * 0.06, 0.264, -0.102],
      );
    }
  });
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      { arm, fore } = soldier.arms[i],
      { thigh, shin } = soldier.legs[i];
    section(arm, "sleeve" + s, (box, loft) => {
      loft(
        null,
        [
          [-0.337, 0.001, 0.001],
          [-0.319, 0.049, 0.05],
          [-0.278, 0.073, 0.074],
          [-0.246, 0.075, 0.077],
          [-0.229, 0.083, 0.085],
          [-0.199, 0.072, 0.081],
          [-0.158, 0.086, 0.09],
          [-0.088, 0.092, 0.098],
          [-0.012, 0.094, 0.097],
          [0.04, 0.078, 0.084],
          [0.072, 0.047, 0.053],
          [0.076, 0, 0],
        ],
        0.008,
      );
      box(null, s * 0.081, -0.104, 0.005, 0.042, 0.148, 0.127, 0.017, -0.12);
      box(olive, s * 0.102, -0.071, 0, 0.012, 0.069, 0.091, 0.005);
      box(
        enemy ? 0xb64832 : 0x716238,
        s * 0.11,
        -0.07,
        0,
        0.007,
        0.046,
        0.072,
        0.002,
      );
    });
    section(fore, "forearm", (box, loft) => {
      loft(
        null,
        [
          [-0.266, 0.05, 0.047],
          [-0.229, 0.062, 0.054],
          [-0.193, 0.057, 0.061],
          [-0.18, 0.071, 0.067],
          [-0.15, 0.068, 0.064],
          [-0.102, 0.074, 0.073],
          [-0.061, 0.079, 0.073],
          [0, 0.065, 0.071],
          [0.033, 0.034, 0.038],
          [0.045, 0, 0],
        ],
        0.007,
      );
      box(strap, 0, -0.018, 0.044, 0.12, 0.128, 0.057, 0.028);
      box(dark, 0, -0.269, 0, 0.105, 0.059, 0.108, 0.018);
      box(strap, 0, -0.329, -0.005, 0.091, 0.102, 0.11, 0.028);
      for (let f = 0; f < 4; f++)
        box(dark, 0, -0.367, -0.043 + f * 0.026, 0.083, 0.059, 0.023, 0.01);
    });
    section(thigh, "cargo" + s, (box, loft) => {
      loft(
        null,
        [
          [-0.43, 0.06, 0.064],
          [-0.401, 0.086, 0.087],
          [-0.356, 0.089, 0.094],
          [-0.319, 0.099, 0.101],
          [-0.284, 0.092, 0.092],
          [-0.178, 0.098, 0.107],
          [-0.098, 0.102, 0.117],
          [-0.028, 0.103, 0.126],
          [0.042, 0.095, 0.111],
          [0.089, 0.058, 0.068],
        ],
        0.008,
      );
      box(null, s * 0.088, -0.194, 0.007, 0.054, 0.19, 0.163, 0.019);
      box(null, s * 0.113, -0.134, 0.006, 0.026, 0.062, 0.173, 0.01);
      box(strap, s * 0.126, -0.138, 0.042, 0.008, 0.015, 0.018);
    });
    section(shin, "boot", (box, loft) => {
      loft(
        null,
        [
          [-0.317, 0.061, 0.069],
          [-0.271, 0.08, 0.086],
          [-0.239, 0.09, 0.1],
          [-0.209, 0.074, 0.081],
          [-0.156, 0.081, 0.094, 0.012],
          [-0.092, 0.088, 0.099, 0.012],
          [-0.05, 0.082, 0.085],
          [0, 0.085, 0.088],
          [0.045, 0.056, 0.061],
        ],
        0.007,
      );
      box(strap, 0, 0, -0.079, 0.146, 0.153, 0.061, 0.026);
      box(olive, 0, 0, -0.11, 0.107, 0.11, 0.027, 0.013);
    });
    section(soldier.legs[i].ankle, "sole", (box, loft) => {
      loft(
        0x39372d,
        [
          [-0.093, 0.071, 0.092],
          [-0.029, 0.069, 0.083],
          [0.027, 0.071, 0.085],
          [0.056, 0.08, 0.093],
          [0.082, 0.074, 0.088],
        ],
        0.004,
      );
      box(0x36342a, 0, -0.053, -0.053, 0.143, 0.099, 0.269, 0.039);
      box(rubber, 0, -0.102, -0.052, 0.146, 0.037, 0.282, 0.016);
      for (let j = 0; j < 4; j++)
        box(dark, 0, 0.055 - j * 0.024, -0.085, 0.096, 0.009, 0.014);
    });
  }
}
