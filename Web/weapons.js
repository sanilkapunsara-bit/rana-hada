import { importedGun } from "./models.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const softBox = new RoundedBoxGeometry(1, 1, 1, 2, 0.11);
const barrel = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2);
import * as T from "three";
import { joint, part, V } from "./rig.js";

export function model(parent, i) {
  const g = joint(parent),
    metal = 0x262822,
    wood = i === 0 ? 0x70432b : i === 1 ? 0x63422b : 0x49503c;
  if (i >= 16) {
    const color = [0x616449, 0xeee9cf, 0x596540, 0xb0702e][i - 16];
    part(g, color, 0, 0, 0, 0.19, 0.145, 0.105, softBox);
    for (const side of [-1, 1]) {
      part(g, 0xffffff, 0, 0, side * 0.054, 0.088, 0.027, 0.006);
      part(g, 0xffffff, 0, 0, side * 0.054, 0.027, 0.088, 0.006);
    }
    return g;
  }
  const asset = importedGun(i);
  if (asset) {
    g.add(asset);
    if (i === 1) {
      const sight = new T.TorusGeometry(0.034, 0.006, 10, 32);
      part(g, metal, 0, 0.154, -0.098, 1, 1, 1, sight);
      part(g, metal, 0, 0.103, -0.098, 0.071, 0.037, 0.085, softBox);
    }
    if (i === 2) {
      part(g, 0x474937, 0, -0.143, -0.16, 0.143, 0.123, 0.163, softBox);
      part(g, metal, 0, 0.044, -0.816, 0.049, 0.049, 0.096, barrel);
    }
    const end = asset.getObjectByName("assetTip");
    const point = new V(0, 0.043, -0.574);
    if (end) {
      g.updateMatrixWorld(true);
      point.copy(g.worldToLocal(end.getWorldPosition(new V())));
    }
    if (i === 6) point.set(0, 0, -0.257);
    if (i === 2) point.set(0, 0.044, -0.864);
    if (i >= 8 && i <= 10) {
      for (const z of [-0.19, -0.045])
        part(g, metal, 0, 0.113, z, 0.046, 0.073, 0.027, softBox);
      part(g, metal, 0, 0.154, -0.11, 0.068, 0.068, 0.335, barrel);
      for (const z of [0.046, -0.285])
        part(g, 0x181c1c, 0, 0.154, z, 0.098, 0.098, 0.098, barrel);
      part(g, 0x1a4154, 0, 0.154, 0.097, 0.077, 0.077, 0.004, barrel);
      part(g, metal, 0, point.y, point.z - 0.106, 0.035, 0.035, 0.228, barrel);
      point.z -= 0.22;
      if (i === 8) {
        // An original sinuous copper-and-gold relief along the handguard.
        for (const side of [-1, 1])
          for (let n = 0; n < 38; n++) {
            const y = 0.045 + Math.sin(n * 0.44) * 0.017;
            part(
              g,
              n % 4 ? 0xf2b54b : 0xac3012,
              0.035 * side,
              y,
              -0.235 - n * 0.008,
              0.012,
              0.017,
              0.012,
              softBox,
            ).rotation.x = n * 0.45;
          }
      }
    }
    if (i === 11) {
      const mag = g.getObjectByName("magazine");
      if (mag) mag.visible = false;
      const curved = joint(g);
      curved.name = "curvedMag";
      for (let k = 0; k < 9; k++)
        part(
          curved,
          0x37352c,
          0,
          -0.036 - 0.019 * k,
          -0.12 - k * k * 0.0012,
          0.04,
          0.038,
          0.082,
          softBox,
        ).rotation.x = 0.12 * k;
    }
    if (i === 15) {
      part(g, metal, 0, 0.068, -0.08, 0.075, 0.091, 0.325, softBox);
      part(g, metal, 0, 0.06, -0.256, 0.033, 0.033, 0.091, barrel);
      part(g, metal, 0, -0.121, 0, 0.041, 0.161, 0.055, softBox).name =
        "longMag";
      for (const side of [-1, 1])
        part(g, metal, side * 0.029, 0.053, 0.133, 0.011, 0.016, 0.193);
      point.set(0, 0.06, -0.303);
    }
    const tip = joint(g, point.x, point.y, point.z);
    tip.name = "muzzle";
    return g;
  }
  if (i === 7) {
    part(g, wood, 0, -0.02, 0.165, 0.073, 0.116, 0.297, softBox);
    part(g, metal, 0, -0.052, -0.005, 0.057, 0.19, 0.085, softBox);
    part(g, metal, 0, 0, -0.217, 0.12, 0.12, 0.512, barrel);
    part(g, wood, 0, 0, -0.305, 0.143, 0.143, 0.184, barrel);
    for (let j = 0; j < 6; j++)
      part(g, metal, 0, 0, -0.225 - j * 0.032, 0.15, 0.15, 0.011, barrel);
    part(g, metal, 0, 0.083, -0.413, 0.024, 0.09, 0.036);
  } else if (i === 6) {
    part(g, 0x272923, 0, 0, 0, 0.035, 0.046, 0.131, softBox);
    part(g, metal, 0, 0, -0.062, 0.051, 0.083, 0.013, softBox);
    part(g, 0x999c90, 0, 0, -0.15, 0.013, 0.042, 0.18, softBox);
    part(
      g,
      0x999c90,
      0,
      -0.007,
      -0.248,
      0.012,
      0.028,
      0.047,
      softBox,
    ).rotation.x = 0.45;
    for (let j = 0; j < 5; j++)
      part(g, 0x494839, 0, 0, 0.047 - j * 0.021, 0.038, 0.048, 0.009, softBox);
  } else if (i === 5) {
    part(
      g,
      0x58593b,
      0,
      0,
      0,
      0.13,
      0.18,
      0.13,
      new T.SphereGeometry(0.5, 8, 6),
    );
    part(g, metal, 0, 0.097, 0, 0.065, 0.05, 0.061);
    part(
      g,
      0xa9a189,
      0.045,
      0.108,
      0.015,
      1,
      1,
      1,
      new T.TorusGeometry(0.021, 0.003, 6, 14),
    ).name = "ring";
    part(
      g,
      0x424839,
      -0.048,
      0.048,
      0,
      0.015,
      0.145,
      0.025,
      softBox,
    ).rotation.z = -0.28;
    for (let n = -2; n <= 2; n++)
      part(
        g,
        0x323723,
        0,
        n * 0.027,
        0,
        1,
        1,
        1,
        new T.TorusGeometry(0.064 - 0.0065 * Math.abs(n), 0.0035, 5, 15),
      ).rotation.x = Math.PI / 2;
  } else if (i === 4) {
    part(g, 0x555e36, 0, 0, 0, 0.32, 0.16, 0.09);
    for (let s of [-1, 1])
      part(g, metal, s * 0.103, -0.12, 0, 0.02, 0.12, 0.018);
  } else if (i === 3) {
    const tube = new T.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI * 0.5);
    part(g, metal, 0, 0, -0.08, 0.118, 0.118, 1.17, tube);
    part(g, wood, 0, 0, -0.08, 0.141, 0.141, 0.5, tube);
    part(
      g,
      0x67703e,
      0,
      0,
      -0.74,
      0.175,
      0.175,
      0.43,
      new T.SphereGeometry(0.5, 9, 7),
    );
  } else {
    part(g, metal, 0, 0, -0.16, 0.072, 0.097, 0.419, softBox);
    part(g, wood, 0, -0.02, 0.176, 0.063, 0.112, 0.29, softBox);
    part(g, metal, 0, -0.09, -0.035, 0.067, 0.162, 0.065).rotation.x = -0.21;
    part(g, wood, 0, 0, -0.485, 0.067, 0.078, 0.284, softBox);
    part(
      g,
      metal,
      0,
      0.019,
      -0.675,
      0.036,
      0.039,
      i === 2 ? 0.78 : 0.4,
      barrel,
    );

    part(g, metal, 0, 0.047, -0.29, 0.047, 0.036, 0.153, softBox);
    part(g, metal, 0, 0.038, -0.494, 0.042, 0.041, 0.263, barrel);
    for (const z of [-0.37, -0.59, -0.625])
      part(g, metal, 0, 0.01, z, 0.078, 0.102, 0.021, softBox);
    for (let j = 0; j < 5; j++)
      part(
        g,
        metal,
        0,
        0.022,
        -0.406 - j * 0.036,
        0.069,
        0.014,
        0.013,
        softBox,
      );
    part(g, metal, 0, 0.054, -0.78, 0.024, 0.09, 0.029, softBox);
    part(
      g,
      metal,
      0,
      0.105,
      -0.78,
      0.038,
      0.038,
      0.023,
      new T.TorusGeometry(0.48, 0.092, 6, 16),
    );
    part(g, metal, 0, 0.02, -0.856, 0.046, 0.046, 0.064, barrel);
    part(g, metal, 0, 0.041, -0.11, 0.058, 0.047, 0.238, barrel);
    part(g, 0x404338, 0.046, 0.012, -0.165, 0.047, 0.018, 0.028, softBox);
    for (let side of [-1, 1])
      part(g, metal, 0.021 * side, 0.076, -0.241, 0.01, 0.024, 0.026, softBox);

    part(
      g,
      i === 2 ? wood : metal,
      0,
      -0.128,
      -0.278,
      i === 2 ? 0.214 : 0.073,
      0.201,
      0.121,
    ).rotation.x = 0.22;
    if (i === 1) part(g, metal, 0, 0.09, -0.21, 0.062, 0.094, 0.151);
  }
  const tip = joint(
    g,
    0,
    i < 3 ? 0.019 : 0,
    -[
      0.888, 0.888, 1.065, 0.955, 0.1, 0.1, 0.27, 0.473, 0.98, 0.98, 0.94, 0.82,
      0.27, 0.91, 0.61, 0.38,
    ][i],
  );
  tip.name = "muzzle";
  return g;
}
