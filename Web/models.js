import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { equipmentNames, fitEquipment } from "./equipment.js";
export { skinOperator } from "./equipment.js";

const library = new Map();
export async function loadModels(renderer) {
  const ktx = new KTX2Loader()
    .setTranscoderPath("./Models/")
    .detectSupport(renderer);
  const loader = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .setKTX2Loader(ktx);
  try {
    await Promise.all(
      [...equipmentNames, "carbine", "heli", "gamunu"].map(async (id) => {
        const { scene } = await loader.loadAsync("./Models/" + id + ".glb");
        scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = o.receiveShadow = true;
            if (o.material.map) o.material.map.anisotropy = 4;
          }
        });
        library.set(id, scene);
      }),
    );
    await fitEquipment(library);
  } finally {
    ktx.dispose();
  }
}
export const baseModel = () => library.get("gamunu");
export function helicopter() {
  return library.get("heli")?.clone();
}
export function importedGun(i) {
  if (!library.size || ![1, 2, 8].includes(i)) return;
  const item = library.get("carbine").clone();
  item.rotation.y = Math.PI;
  item.scale.set(1.16, 1.08, i === 2 ? 1.38 : i === 8 ? 1.24 : 1.04);
  if (i === 2) item.position.z = -0.05;
  if (i !== 0)
    item.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.color.set(
          i === 8 ? 0xb4672d : i === 1 ? 0xb0b7ac : 0x98a48a,
        );
      }
    });
  const tip = item.getObjectByName("muzzle");
  if (tip) tip.name = "assetTip";
  return item;
}
