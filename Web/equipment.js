import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = T.Vector3,
  pi = Math.PI;
const profiles = {
  3: ["rpg", -pi / 2, 1.29, 0.74],
  5: ["frag", 0, 0.126, 0.5],
  6: ["m9", 0, 0.32, 0.21],
  9: ["awm", pi / 2, 1.23, 0.29],
  10: ["svd", 0, 1.2, 0.29],
  11: ["ak", pi / 2, 0.89, 0.35],
  12: ["nine", -pi / 2, 0.215, 0.19],
  13: ["m16", 0, 1.01, 0.34],
  14: ["mp5", pi, 0.66, 0.48],
  15: ["uzi", -pi / 2, 0.47, 0.37],
};
function unpack(o) {
  const geo = o.geometry.clone(),
    pos = geo.attributes.position;
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: pos.count * 3 }, (_, i) =>
        pos.getComponent(Math.floor(i / 3), i % 3),
      ),
      3,
    ),
  );
  return geo;
}
const weapons = new Map(),
  uniforms = [];
export const equipmentNames = [
  "guard",
  "ranger",
  "forest",
  "ghillie",
  "sentry",
  "militia",
  "scout",
  ...Object.values(profiles).map((a) => a[0]),
];
export function equipment(i) {
  const result = weapons.get(i === 0 ? 11 : i)?.clone();
  if (i === 0 && result) result.scale.set(0.97, 1, 0.97);
  return result;
}
export async function fitEquipment(library) {
  const print = await new T.TextureLoader().loadAsync("./Models/cammo.png");
  print.wrapS = print.wrapT = T.RepeatWrapping;
  print.colorSpace = T.SRGBColorSpace;
  print.anisotropy = 8;
  for (const [i, [name, yaw, length, stock]] of Object.entries(profiles)) {
    const scene = library.get(name),
      item = new T.Group(),
      parts = [],
      bounds = new T.Box3();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (
        !o.isMesh ||
        (name === "uzi" && o.name.includes("Bullet") && !o.isSkinnedMesh) ||
        (name === "mp5" && !/Low0(06|10|11|13)/.test(o.name))
      )
        return;
      const geo = unpack(o);
      if (o.isSkinnedMesh) {
        const v = new V();
        for (let n = 0; n < geo.attributes.position.count; n++) {
          o.getVertexPosition(n, v);
          geo.attributes.position.setXYZ(n, v.x, v.y, v.z);
        }
      }
      geo.applyMatrix4(o.matrixWorld).rotateY(yaw);
      if (name === "mp5") geo.rotateX(-0.275);
      if (name === "rpg" && o.name.includes("missile"))
        geo.translate(0, -0.052, 0);
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox);
      parts.push([geo, o.material, o.name + " " + (o.parent?.name || "")]);
    });
    const size = bounds.getSize(new V()),
      center = bounds.getCenter(new V()),
      scale = length / (i == 5 ? Math.max(...size.toArray()) : size.z);
    const tip = new V(),
      group = new Map();
    let count = 0;
    for (const [geo] of parts) {
      const p = geo.attributes.position;
      for (let n = 0; n < p.count; n++)
        if (p.getZ(n) < bounds.min.z + size.z * 0.006) {
          tip.add(new V().fromBufferAttribute(p, n));
          count++;
        }
    }
    tip.divideScalar(count);
    const shift = new V(
      i == 5 ? -center.x : -tip.x,
      i == 5 ? -center.y : (i == 6 ? 0 : 0.044) / scale - tip.y,
      -bounds.max.z + size.z * stock,
    );
    for (const [geo, mat, label] of parts) {
      geo.translate(...shift.toArray()).scale(scale, scale, scale);
      geo.computeBoundingBox();
      const cm = geo.boundingBox.getCenter(new V());
      const tag =
        /magazine|_mag_|mag_low/i.test(label) ||
        (name === "uzi" && /Magazine/.test(mat.name)) ||
        (name === "ak" && cm.y < -0.065 && cm.z < -0.03) ||
        (name === "mp5" && /Low011/.test(label))
          ? "magazine"
          : /ring|pin_/i.test(label)
            ? "ring"
            : "body";
      const key =
        mat.uuid + tag + Object.keys(geo.attributes).join() + !!geo.index;
      if (!group.has(key)) group.set(key, { mat, tag, geos: [] });
      group.get(key).geos.push(geo);
    }
    for (const { mat, tag, geos } of group.values()) {
      const m = new T.Mesh(
        geos.length === 1 ? geos[0] : mergeGeometries(geos),
        mat,
      );
      m.castShadow = m.receiveShadow = true;
      m.name = tag;
      item.add(m);
    }
    const muzzle = new T.Group();
    muzzle.name = "muzzle";
    muzzle.position.set(0, i == 6 ? 0 : 0.044, -length * (1 - stock));
    item.add(muzzle);
    const port = new T.Group();
    port.name = "shell_eject";
    port.position.set(0.033, 0.046, -0.04);
    item.add(port);
    if (name === "awm" || name === "svd") {
      const wrap = new T.MeshStandardMaterial({
        map: print,
        roughness: 0.89,
        color: 0xbac2ae,
      });
      for (const [z, r, len] of name === "awm"
        ? [
            [-0.245, 0.041, 0.086],
            [-0.015, 0.034, 0.058],
          ]
        : [
            [-0.194, 0.038, 0.082],
            [-0.027, 0.032, 0.061],
          ]) {
        const band = new T.Mesh(
          new T.CylinderGeometry(r, r, len, 24, 1, true).rotateX(Math.PI / 2),
          wrap,
        );
        band.position.set(0, name === "awm" ? 0.131 : 0.115, z);
        item.add(band);
      }
    }
    weapons.set(+i, item);
  }
  for (const name of [
    "scout",
    "ranger",
    "forest",
    "ghillie",
    "guard",
    "sentry",
    "militia",
  ]) {
    uniforms[name] = tailor(
      library.get(name),
      ["guard", "sentry", "militia"].includes(name),
      print,
      name,
    );
  }
}
// Bake the source bind pose into the gameplay skeleton once. Preserve the
// original shoulder weights and place each elbow on the IK hinge.
function tailor(scene, enemy, print, name) {
  scene.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(scene, true),
    center = bounds.getCenter(new V()),
    scale = 1.84 / bounds.getSize(new V()).y;
  const pieces = [];
  scene.traverse((o) => {
    if (!o.isMesh || /dummy|Eye_Water|Eye_Occlusion/.test(o.material.name))
      return;
    const geo = unpack(o),
      { position: p, skinIndex: ids, skinWeight: weights } = geo.attributes;
    if (
      name === "ranger" &&
      (/Headphones/.test(o.material.name) || p.getY(0) < -1e6)
    )
      return;
    if (name === "ranger") {
      geo.computeBoundingBox();
      const size = geo.boundingBox.getSize(new V());
      if (size.y > 2e5 && size.y < 2.5e5 && size.x > 1e6) return;
    }
    if (!ids) {
      geo.setAttribute(
        "skinIndex",
        new T.Uint16BufferAttribute(new Uint16Array(p.count * 4), 4),
      );
      geo.setAttribute(
        "skinWeight",
        new T.Float32BufferAttribute(new Float32Array(p.count * 4), 4),
      );
    }
    const cut = [],
      sleeve = [],
      body = [],
      armFlags = [],
      v = new V(),
      cloth = [];
    const mat = o.material.clone();
    if (/Eyelashes|Knit|Head_White/.test(mat.name)) {
      mat.transparent = false;
      mat.alphaTest = 0;
      mat.opacity = 1;
    }
    for (let j = 0; j < p.count; j++) {
      o.localToWorld(o.getVertexPosition(j, v))
        .sub(center)
        .multiplyScalar(scale);
      let x = -v.x,
        y = v.y + 0.92,
        z = -v.z + (enemy ? 0.055 : 0);
      if (name === "ranger") {
        x = -p.getX(j) * 0.000000907;
        y = p.getY(j) * 0.000000907;
        z = -p.getZ(j) * 0.000000907;
      }
      const side = x > 0 ? 1 : -1;
      let arm = 0;
      if (o.isSkinnedMesh)
        for (let k = 0; k < 4; k++) {
          const name = o.skeleton.bones[ids.getComponent(j, k)]?.name || "";
          if (
            /arm|elbow|hand|wrist|finger|thumb|pinky|index|ring|middle/i.test(
              name,
            ) &&
            !/shoulder_1|head|spine/i.test(name)
          )
            arm += weights.getComponent(j, k);
        }
      const flat = ["sentry", "militia", "ghillie"].includes(name);
      if (flat)
        arm =
          y > 1.12 && y < 1.6
            ? T.MathUtils.smoothstep(Math.abs(x), 0.177, 0.26)
            : 0;
      if (name === "guard" && Math.abs(x) > 0.245 && y > 0.78 && y < 1.54)
        arm = 1;
      if (name === "ranger" && Math.abs(x) > 0.275 && y > 0.81 && y < 1.49)
        arm = 1;
      if (name === "forest")
        arm =
          y > 1.01 && y < 1.57
            ? T.MathUtils.smoothstep(Math.abs(x), 0.19, 0.29)
            : 0;
      arm = T.MathUtils.clamp(arm, 0, 1);
      let trim = false;
      let a = 0,
        b = 1,
        t = T.MathUtils.smoothstep(y, 0.91, 1.08);
      if (arm > 0.001) {
        const upper = side > 0 ? 5 : 3,
          shoulder = new V(
            side * (enemy ? 0.186 : 0.171),
            enemy ? 1.451 : 1.416,
            enemy ? 0.055 : 0.075,
          ),
          elbow = new V(
            side * (enemy ? 0.366 : 0.361),
            enemy ? 1.237 : 1.205,
            enemy ? 0.068 : 0.087,
          ),
          hand = new V(
            side * (enemy ? 0.542 : 0.496),
            1.03,
            enemy ? 0.06 : -0.076,
          );
        if (name === "forest") {
          shoulder.set(side * 0.212, 1.435, 0.06);
          elbow.set(side * 0.364, 1.252, 0.067);
          hand.set(side * 0.522, 1.131, -0.024);
        }
        if (name === "ranger") {
          shoulder.set(side * 0.203, 1.49, 0);
          elbow.set(side * 0.356, 1.195, 0.016);
          hand.set(side * 0.485, 1.022, -0.098);
        }
        if (flat) {
          const wide = name === "sentry" ? 0.89 : 0.81;
          shoulder.set(side * 0.21, 1.45, 0);
          elbow.set(side * 0.49, name === "militia" ? 1.36 : 1.442, 0);
          hand.set(side * wide, name === "militia" ? 1.29 : 1.43, 0);
        }
        const local = new V(x, y, z),
          down = new V(0, -1, 0);
        function segment(from, to, h) {
          const axis = to.clone().sub(from).normalize();
          return local
            .clone()
            .sub(from)
            .applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, down))
            .add(new V(0.221 * side, h, 0));
        }
        const f = flat
          ? T.MathUtils.smoothstep(Math.abs(x), 0.44, 0.54)
          : 1 - T.MathUtils.smoothstep(y, elbow.y - 0.055, elbow.y + 0.055);
        const aligned = segment(shoulder, elbow, 1.399).lerp(
          segment(elbow, hand, 1.109),
          f,
        );
        const along = 1.109 - aligned.y;
        if (f > 0.95 && arm > 0.9 && along > 0.155) {
          const taper = T.MathUtils.smoothstep(along, 0.155, 0.248);
          aligned.x = T.MathUtils.lerp(aligned.x, 0.221 * side, taper * 0.68);
          aligned.z *= 1 - 0.71 * taper;
          trim =
            along > 0.263 ||
            (name === "guard" && Math.abs(x) > 0.51) ||
            (name === "ranger" && y < 1.05);
        }
        local.lerp(aligned, arm);
        x = local.x;
        y = local.y;
        z = local.z;
        a = arm < 0.99 && f < 0.1 ? 1 : upper;
        b = a === 1 ? upper : upper + 1;
        t = a === 1 ? arm : f;
      } else if (y > 1.46) {
        a = 1;
        b = 2;
        t = T.MathUtils.smoothstep(y, 1.47, 1.54);
      } else if (y < 0.94) {
        const thigh = side > 0 ? 10 : 7;
        x -=
          side *
          (enemy ? 0 : 0.07) *
          (1 - T.MathUtils.smoothstep(y, 0.1, 0.92));
        if (y > 0.76) {
          a = thigh;
          b = 0;
          t = T.MathUtils.smoothstep(y, 0.76, 0.92);
        } else if (y < 0.23) {
          a = thigh + 1;
          b = thigh + 2;
          t = 1 - T.MathUtils.smoothstep(y, 0.08, 0.22);
        } else {
          a = thigh;
          b = thigh + 1;
          t = 1 - T.MathUtils.smoothstep(y, 0.4, 0.55);
        }
      }
      p.setXYZ(j, x, y, z);
      cut.push(trim);
      geo.attributes.skinIndex.setXYZW(j, a, b, 0, 0);
      geo.attributes.skinWeight.setXYZW(j, 1 - t, t, 0, 0);
      armFlags.push(arm > 0.5);
      cloth.push(
        /Type_II|Material7[56]_/.test(mat.name)
          ? 1
          : /Carrier/.test(mat.name)
            ? 0.42
            : 0,
      );
    }
    geo.setAttribute("fabric", new T.Float32BufferAttribute(cloth, 1));
    geo.deleteAttribute("normal");
    geo.computeVertexNormals();
    const normal = geo.attributes.normal;
    for (let n = 0; n < normal.count; n++)
      if (!new V().fromBufferAttribute(normal, n).lengthSq())
        normal.setXYZ(n, 0, 1, 0);
    const idx =
      geo.index?.array || Array.from({ length: p.count }, (_, j) => j);
    for (let j = 0; j < idx.length; j += 3) {
      const a = idx[j],
        b = idx[j + 1],
        c = idx[j + 2];
      if (cut[a] || cut[b] || cut[c]) continue;
      if (
        (armFlags[a] || armFlags[b] || armFlags[c]) &&
        !(armFlags[a] && armFlags[b] && armFlags[c]) &&
        Math.min(p.getY(a), p.getY(b), p.getY(c)) < 1.28
      )
        continue;
      (armFlags[a] && armFlags[b] && armFlags[c] ? sleeve : body).push(a, b, c);
    }
    mat.onBeforeCompile = (s) => {
      s.uniforms.camo = { value: print };
      s.uniforms.tint = { value: new T.Color(enemy ? 0xb58368 : 0xf7ffed) };
      s.vertexShader =
        "attribute float fabric; varying vec4 cloth;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncloth=vec4(position,fabric);",
        );
      s.fragmentShader =
        "uniform sampler2D camo;uniform vec3 tint;varying vec4 cloth;\n" +
        s.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
 vec3 ink=texture2D(camo,(cloth.xy+vec2(.84,.33)*cloth.z)*2.7).rgb;
 float folds=clamp(pow(max(.01,dot(diffuseColor.rgb,vec3(.23,.65,.12)))*10.,.65),.42,1.65);
 diffuseColor.rgb=mix(diffuseColor.rgb,ink*folds*tint,cloth.w*.93);`,
        );
    };
    for (const indices of [body, sleeve])
      if (indices.length) {
        const geometry = indices === body ? geo : geo.clone();
        geometry.setIndex(indices);
        pieces.push({ geometry, mat, sleeve: indices === sleeve });
      }
  });
  return pieces;
}
export function skinOperator(rig, enemy, variant) {
  rig.variant = variant || (enemy ? "guard" : "scout");
  const pieces = uniforms[rig.variant];
  if (!pieces) return;
  rig.root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton([
    rig.hips,
    rig.chest,
    rig.head,
    ...rig.arms.flatMap((a) => [a.arm, a.fore]),
    ...rig.legs.flatMap((l) => [l.thigh, l.shin, l.ankle]),
  ]);
  rig.skin = new T.Group();
  rig.sleeves = new T.Group();
  rig.root.add(rig.skin, rig.sleeves);
  for (const { geometry, mat, sleeve } of pieces) {
    const mesh = new T.SkinnedMesh(geometry, mat);
    mesh.bind(skeleton, new T.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.boundingSphere = new T.Sphere(new V(0, 0.9, 0), 2.2);
    (sleeve ? rig.sleeves : rig.skin).add(mesh);
  }
}
