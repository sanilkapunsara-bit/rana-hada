import * as T from "three";
import { Soldier } from "./rig.js";

// Draw local, transparent thumbnails from the actual equipped models.
export function portrait(game, item) {
  const detail = typeof item === "string";
  if (detail && game.tiles?.has(item)) return game.tiles.get(item);
  const body = !item,
    w = detail ? 176 : body ? 392 : 360,
    h = detail ? 176 : body ? 680 : 120;
  const scene = new T.Scene(),
    r = game.renderer;
  const light = new T.DirectionalLight(0xffefcb, 3.8);
  light.position.set(3, 5, 3);
  scene.add(light, new T.HemisphereLight(0xffffff, 0xb5c2da, 2.4));
  let size;
  if (detail) {
    const soldier = new Soldier(scene, false, game.player.rig.variant);
    const [center, extent, angle] = {
      uniform: [1.166, 0.76, Math.PI - 0.19],
      vest: [1.238, 0.56, Math.PI + 0.22],
      pack: [1.246, 0.555, -0.42],
      helmet: [1.749, 0.4, Math.PI - 0.63],
    }[item];
    soldier.root.position.y = -center;
    soldier.root.rotation.y = angle;
    soldier.sleeves.visible = item === "uniform";
    size = extent;
  } else if (body) {
    const soldier = new Soldier(scene, false, game.player.rig.variant);
    const { rack, grip, sheath } = game.player.rig;
    for (const part of [rack, grip, sheath])
      for (const mesh of part.children)
        soldier[part === rack ? "rack" : part === grip ? "grip" : "sheath"].add(
          mesh.clone(),
        );
    soldier.weapon = game.combat.index;
    soldier.pose(1, 0, 0, false, soldier.weapon >= 0, false, 0);
    if (soldier.weapon >= 0 && ![4, 5, 6, 12].includes(soldier.weapon)) {
      soldier.grip.rotation.set(-0.47, 0.83, 0, "YXZ");
      soldier.solveArms(true, false);
    }
    soldier.root.rotation.y = Math.PI + 0.24;
    soldier.root.position.y = -0.93;
    size = 1.935;
  } else {
    const gun = item.clone();
    gun.position.set(0, 0, 0);
    gun.rotation.set(0, -Math.PI / 2, 0);
    scene.add(gun);
    const bounds = new T.Box3().setFromObject(gun),
      span = bounds.getSize(new T.Vector3());
    gun.position.sub(bounds.getCenter(new T.Vector3()));
    size = 1.06 * Math.max(0.13, span.y, (span.x * h) / w);
  }
  const cam = new T.OrthographicCamera(
    (-size * w) / h / 2,
    (size * w) / h / 2,
    size / 2,
    -size / 2,
    0.01,
    12,
  );
  cam.position.z = 4;
  const target = new T.WebGLRenderTarget(w, h, {
    colorSpace: T.SRGBColorSpace,
    samples: 2,
  });
  const color = r.getClearColor(new T.Color()),
    alpha = r.getClearAlpha(),
    previous = r.getRenderTarget();
  const data = new Uint8Array(w * h * 4);
  try {
    r.setRenderTarget(target);
    r.setClearColor(0, 0);
    r.render(scene, cam);
    r.readRenderTargetPixels(target, 0, 0, w, h, data);
  } finally {
    r.setRenderTarget(previous);
    r.setClearColor(color, alpha);
    target.dispose();
    scene.traverse((o) => o.skeleton?.dispose());
  }
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const img = new ImageData(w, h);
  for (let j = 0; j < h; j++)
    img.data.set(
      data.subarray(j * w * 4, (j + 1) * w * 4),
      (h - j - 1) * w * 4,
    );
  out.getContext("2d").putImageData(img, 0, 0);
  if (detail) (game.tiles ??= new Map()).set(item, out);
  return out;
}
