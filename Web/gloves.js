import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const cache = [],
  cloth = new T.MeshStandardMaterial({
    color: 0x454436,
    roughness: 0.91,
    vertexColors: true,
  });
// Glove space follows the weapon socket independently of elbow rotation.
export function glove(i) {
  if (!cache[i]) {
    const parts = [];
    function pad(x, y, z, w, h, d, angle = 0, shade = 1) {
      const geo = new T.SphereGeometry(1, 10, 7)
        .scale(w, h, d)
        .rotateZ(angle)
        .translate(x, y, z);
      const color = new Float32Array(geo.attributes.position.count * 3).fill(
        shade,
      );
      geo.setAttribute("color", new T.BufferAttribute(color, 3));
      parts.push(geo);
    }
    if (i) {
      pad(0.009, 0, 0, 0.032, 0.05, 0.045, -0.2);
      pad(0.017, -0.013, 0.032, 0.033, 0.04, 0.044, 0, 0.66);
      for (let k = 0; k < 4; k++) {
        const y = 0.029 - k * 0.019;
        pad(0.003, y, -0.028, 0.029, 0.011, 0.018, 0, 0.74);
        pad(-0.018, y, -0.036, 0.02, 0.01, 0.012, 0.17, 0.54);
      }
      pad(-0.028, 0.017, 0.013, 0.014, 0.018, 0.039, 0.34, 0.85);
    } else {
      pad(0.009, 0, 0, 0.05, 0.026, 0.056, 0.32);
      pad(-0.009, -0.004, 0.036, 0.04, 0.028, 0.04, 0, 0.65);
      for (let k = 0; k < 4; k++) {
        const z = 0.027 - k * 0.02;
        pad(0.038, 0.012, z, 0.017, 0.024, 0.011, -0.37, 0.76);
        pad(0.046, 0.033, z, 0.011, 0.018, 0.011, 0.2, 0.51);
      }
      pad(-0.021, 0.026, -0.007, 0.013, 0.023, 0.041, -0.2, 0.77);
    }
    cache[i] = mergeGeometries(parts);
  }
  return new T.Mesh(cache[i], cloth);
}
export function socket(id, right) {
  const sidearm = id === 12 || id === 15;
  if (id >= 4 && id <= 6) return new T.Vector3(0.01, 0, 0.015);
  if (right)
    return new T.Vector3(
      0.021,
      id === 3 ? -0.08 : -0.045,
      sidearm ? 0.01 : 0.024,
    );
  return new T.Vector3(
    -0.019,
    sidearm ? -0.045 : -0.012,
    id === 12
      ? -0.024
      : sidearm
        ? -0.105
        : id === 3
          ? -0.125
          : id === 7
            ? -0.22
            : -0.207,
  );
}
