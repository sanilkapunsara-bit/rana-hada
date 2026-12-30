import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { pattern } from "./materials.js";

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
      ["operator", "carbine", "knife", "pistol", "heli"].map(async (id) => {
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
    prepareSkin(library.get("operator").children[0]);
  } finally {
    ktx.dispose();
  }
}
export function helicopter() {
  return library.get("heli")?.clone();
}
export function importedGun(i) {
  if (!library.size || !(i < 3 || i === 6 || (i >= 8 && i <= 15))) return;
  const knife = i === 6;
  const item = library
    .get(knife ? "knife" : i === 12 || i === 15 ? "pistol" : "carbine")
    .clone();
  if (knife) {
    item.rotation.set(-Math.PI / 2, 0, Math.PI / 2, "ZXY");
    item.position.z = -0.103;
    item.scale.setScalar(0.162);
  } else {
    item.rotation.y = Math.PI;
    item.scale.set(1.16, 1.08, i === 2 ? 1.38 : 1.04);
    item.position.z = i === 2 ? -0.05 : 0;
    if (i >= 8) {
      item.scale.z = [1.24, 1.28, 1.21, 1.04, 1.28, 1.15, 0.74, 1.38][i - 8];
      if (i === 12 || i === 15) item.position.set(0, 0.04, -0.02);
    }
    if (i !== 0)
      item.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.color.set(
            i === 1
              ? 0xb0b7ac
              : i < 8
                ? 0x98a48a
                : [
                    0xb4672d, 0x849376, 0xb48a67, 0xb0663d, 0x9a9fa5, 0x7c827a,
                    0x636f6a, 0x757674,
                  ][i - 8],
          );
        }
      });
  }
  const tip = item.getObjectByName("muzzle");
  if (tip) tip.name = "assetTip";
  return item;
}
const smooth = T.MathUtils.smoothstep;
let skin;
function prepareSkin(source) {
  const geo = source.geometry
    .clone()
    .rotateY(Math.PI)
    .translate(0, 0.9523, 0)
    .scale(0.97, 0.969, 0.97);
  const pos = geo.attributes.position,
    weights = [],
    bones = [],
    clothing = [],
    groups = [[], []];
  // Convert the relaxed A pose to the game's straight-arm bind pose. Blend
  // across elbows, knees and collar rather than splitting the textured mesh.
  for (let j = 0; j < pos.count; j++) {
    let x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const d = Math.abs(x),
      s = Math.sign(x),
      side = x > 0 ? 1 : 0;
    let a = 0,
      b = 1,
      f = smooth(y, 0.9, 1.1);
    const arm =
      y > 0.71 &&
      y < 1.56 &&
      d > (y > 1.28 ? 0.178 : 0.234) &&
      !(y < 1.04 && d < (y < 0.86 ? 0.264 : 0.249));
    if (arm) {
      const upper = 3 + side * 2;
      a = upper;
      b = upper + 1;
      f = 1 - smooth(y, 1.075, 1.21);
      const fade = 1 - smooth(y, 1.36, 1.525);
      const offset = Math.min(0.113, Math.max(0, (1.42 - y) * 0.235));
      x -= s * offset * fade;
      if (y > 1.36) {
        a = 1;
        b = upper;
        f = fade;
      }
      // Straighten the wrist so the palm centre follows the hand target
      // used by the arm solver, including the first-person support grip.
      const wrist = 1 - smooth(y, 0.87, 1.115);
      const curl = 1 - smooth(y, 0.775, 0.86);
      pos.setXYZ(
        j,
        x - s * (0.006 * wrist + 0.036 * curl),
        y - 0.071 * wrist + 0.06 * curl,
        z + 0.074 * wrist,
      );
    } else if (y > 1.46) {
      a = 1;
      b = 2;
      f = smooth(y, 1.5, 1.574);
    } else if (y < 0.91) {
      // Bring the feet under the animated ankles and keep the boot width.
      const foot = 1 - smooth(y, 0.16, 0.43);
      pos.setX(j, x + s * foot * ((d - 0.166) * 0.16 - 0.039));
      const thigh = 7 + side * 3;
      if (y > 0.76) {
        a = thigh;
        b = 0;
        f = smooth(y, 0.77, 0.91);
      } else if (y < 0.22) {
        a = thigh + 1;
        b = thigh + 2;
        f = 1 - smooth(y, 0.09, 0.21);
      } else {
        a = thigh;
        b = thigh + 1;
        f = 1 - smooth(y, 0.43, 0.57);
      }
    }
    bones.push(a, b, 0, 0);
    weights.push(1 - f, f, 0, 0);
    const cloth = arm
      ? smooth(y, 0.91, 1.02)
      : y > 1.51
        ? 0
        : y > 0.94
          ? 0.23
          : smooth(y, 0.24, 0.31);
    clothing.push(cloth, arm ? 1 : 0);
  }
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(bones, 4));
  geo.setAttribute("cloth", new T.Float32BufferAttribute(clothing, 2));
  for (let j = 0; j < geo.index.count; j += 3) {
    const tri = Array.from(geo.index.array.subarray(j, j + 3));
    const arms = tri.filter((k) => clothing[k * 2 + 1]).length;
    // Omit faces bridging the vest and sleeves below the shoulder seam.
    if (arms && arms !== 3 && tri.some((k) => pos.getY(k) < 1.3)) continue;
    groups[arms === 3 ? 1 : 0].push(...tri);
  }
  // First person keeps just the skinned sleeves and hands.
  const sleeves = geo.clone();
  sleeves.setIndex(groups[1]);
  geo.setIndex(groups[0]);
  function fabric(hostile) {
    const mat = source.material.clone();
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.printMap = { value: pattern };
      shader.uniforms.dye = {
        value: hostile ? new T.Color(0xd39277) : new T.Color(0xe6e5bb),
      };
      shader.vertexShader =
        "attribute vec2 cloth; varying vec4 textile;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n textile=vec4(position,cloth.x);",
        );
      shader.fragmentShader =
        "uniform sampler2D printMap;uniform vec3 dye; varying vec4 textile;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
    #include <map_fragment>
    vec3 p=textile.xyz;
    vec3 ink=texture2D(printMap,vec2(p.x+p.z*.69,p.y+p.z*.39)*3.12).rgb;
    float l=dot(diffuseColor.rgb,vec3(.27,.61,.12));
    float folds=clamp(pow(l/.039,.8),.12,2.2);
    vec3 webbing=diffuseColor.rgb*vec3(2.7,2.6,1.91);
    if(p.y<.25)webbing=diffuseColor.rgb*(.043+.23*smoothstep(.025,.035,p.y));
    if(p.y>1.54)webbing=diffuseColor.rgb*1.12;
    diffuseColor.rgb=mix(webbing,(ink*.92+.022)*folds*dye,textile.a*.9);
    `,
        );
    };
    return mat;
  }
  skin = { geo, sleeves, mats: [fabric(false), fabric(true)] };
}
export function skinOperator(rig, enemy) {
  if (!skin) return false;
  rig.root.updateMatrixWorld(true);
  const bones = [
    rig.hips,
    rig.chest,
    rig.head,
    ...rig.arms.flatMap((a) => [a.arm, a.fore]),
    ...rig.legs.flatMap((l) => [l.thigh, l.shin, l.ankle]),
  ];
  const skeleton = new T.Skeleton(bones);
  function attach(geometry) {
    const o = new T.SkinnedMesh(geometry, skin.mats[+enemy]);
    o.bind(skeleton, new T.Matrix4());
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    rig.root.add(o);
    return o;
  }
  rig.skin = attach(skin.geo);
  rig.sleeves = attach(skin.sleeves);
  return true;
}
