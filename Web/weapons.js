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
    const tip = joint(
      g,
      0,
      i === 6 ? 0 : 0.043,
      i === 6 ? -0.257 : i === 2 ? -0.864 : -0.57408,
    );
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
    -[0.888, 0.888, 1.065, 0.955, 0.1, 0.1, 0.27, 0.473][i],
  );
  tip.name = "muzzle";
  return g;
}
