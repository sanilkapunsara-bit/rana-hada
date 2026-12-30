import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const root = "Assets/_Project/";
const guid = (name) =>
  createHash("sha256")
    .update("Monsoon/" + name)
    .digest("hex")
    .slice(0, 32);
const write = (name, s) => fs.writeFileSync(root + name, s + "\n");
function meta(name, type, id = "") {
  const path = root + name + ".meta";
  if (!fs.existsSync(path))
    fs.writeFileSync(
      path,
      "fileFormatVersion: 2\nguid: " +
        guid(name) +
        "\n" +
        type +
        ":\n  externalObjects: {}\n" +
        id +
        "  userData: \n  assetBundleName: \n  assetBundleVariant: \n",
    );
}
for (const file of fs.readdirSync(root, { recursive: true }))
  if (file.endsWith(".cs"))
    meta(
      file.split(path.sep).join("/"),
      "MonoImporter",
      "  serializedVersion: 2\n  defaultReferences: []\n  executionOrder: 0\n  icon: {instanceID: 0}\n",
    );
const header = "%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n";
const defs = JSON.parse(
  fs.readFileSync("docs/StreamingAssets/weapons.json"),
).weapons;
for (const [index, obj] of defs.entries()) {
  let file = "ScriptableObjects/Weapons/Slot" + index + ".asset";
  write(
    file,
    header +
      `--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_GameObject: {fileID: 0}
  m_Enabled: 1
  m_EditorHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${guid("Scripts/Weapons/WeaponSpec.cs")}, type: 3}
  m_Name: Slot${index}
  m_EditorClassIdentifier:
${Object.entries(obj)
  .map(([k, v]) => "  " + k + ": " + v)
  .join("\n")}`,
  );
  meta(file, "NativeFormatImporter", "  mainObjectFileID: 11400000\n");
}
function block(
  label,
  id,
  x,
  y,
  z,
  w,
  h,
  d,
  child = [],
  parent = 0,
  visual = true,
) {
  const props =
    "  m_ObjectHideFlags: 0\n  m_CorrespondingSourceObject: {fileID: 0}\n  m_PrefabInstance: {fileID: 0}\n  m_PrefabAsset: {fileID: 0}\n";
  const link = props + "  m_GameObject: {fileID: " + id + "}\n";
  const list = [id + 1, ...(visual ? [id + 2, id + 3] : [])];
  return (
    `--- !u!1 &${id}
GameObject:
${props}  serializedVersion: 6
  m_Component:
${list.map((n) => "  - component: {fileID: " + n + "}").join("\n")}
  m_Layer: 2
  m_Name: ${label}
  m_TagString: Untagged
  m_IsActive: 1
--- !u!4 &${id + 1}
Transform:
${link}  serializedVersion: 2
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: ${x}, y: ${y}, z: ${z}}
  m_LocalScale: {x: ${w}, y: ${h}, z: ${d}}
  m_Children:${child.length ? "\n" + child.map((n) => "  - {fileID: " + (n + 1) + "}").join("\n") : " []"}
  m_Father: {fileID: ${parent}}
  m_LocalEulerAnglesHint: {x: 0, y: 0, z: 0}
` +
    (visual
      ? `--- !u!33 &${id + 2}
MeshFilter:
${link}  m_Mesh: {fileID: 10202, guid: 0000000000000000e000000000000000, type: 0}
--- !u!23 &${id + 3}
MeshRenderer:
${link}  m_Enabled: 1
  m_CastShadows: 1
  m_ReceiveShadows: 1
  m_Materials:
  - {fileID: 10303, guid: 0000000000000000f000000000000000, type: 0}
  m_SortingLayerID: 0
  m_SortingOrder: 0
`
      : "")
  );
}
for (const [i, d] of defs.entries()) {
  const parts =
    i < 4
      ? [
          [0, 0, 0.18, 0.102, 0.115, 0.48],
          [0, 0.02, 0.53, 0.047, 0.046, i === 2 ? 0.89 : 0.47],
          [0, -0.11, 0.13, 0.082, 0.18, 0.11],
          [0, 0, -0.18, 0.08, 0.102, 0.28],
        ]
      : i === 4
        ? [[0, 0, 0, 0.32, 0.16, 0.09]]
        : [[0, 0, 0, 0.136, 0.19, 0.136]];
  if (i === 3) parts.push([0, 0.02, 0.66, 0.156, 0.16, 0.4]);
  let file = "Prefabs/Weapons/Slot" + i + ".prefab";
  write(
    file,
    header +
      block(
        d.title,
        1000,
        0,
        0,
        0,
        1,
        1,
        1,
        parts.map((_, i) => 1010 + 10 * i),
        0,
        false,
      ) +
      parts
        .map((dims, j) => block("Part" + j, 1010 + j * 10, ...dims, [], 1001))
        .join(""),
  );
  meta(file, "PrefabImporter");
}
