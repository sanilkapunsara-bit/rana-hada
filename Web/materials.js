import * as T from "three";

// Seamless value noise. Wrap integer lattice coordinates before hashing so the
// last texel and first texel have continuous height and surface normals.
function noise(u, v, n) {
  const x = u * n,
    y = v * n,
    i = Math.floor(x),
    j = Math.floor(y);
  const hash = (a, b) => {
    let h = Math.imul((i + a) % n, 73856093) ^ Math.imul((j + b) % n, 19349663);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const mix = T.MathUtils.lerp,
    s = (t) => t * t * (3 - 2 * t);
  return mix(
    mix(hash(0, 0), hash(1, 0), s(x - i)),
    mix(hash(0, 1), hash(1, 1), s(x - i)),
    s(y - j),
  );
}
function textures(size, profile) {
  const height = new Float32Array(size * size);
  const index = (x, y) => ((y + size) % size) * size + ((x + size) % size);
  const diffuse = new Uint8Array(height.length * 4),
    normal = diffuse.slice(),
    rough = normal.slice();
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const n =
        0.36 * noise(u, v, 6) +
        0.28 * noise(u, v, 22) +
        0.22 * noise(u, v, 92) +
        0.14 * noise(u, v, size);
      const h =
        profile === "weave"
          ? n * 0.66 + 0.17 * (1 + Math.sin(x * 1.571) * Math.sin(y * 1.571))
          : n;
      const j = index(x, y);
      height[j] = h;
      const val = Math.min(
        255,
        profile === "weave" ? 175 + h * 106 : 132 + h * 178,
      );
      diffuse.set([val, val, val, 255], 4 * j);
      rough.set([255, Math.min(255, 134 + 120 * h), 0, 255], 4 * j);
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = height[index(x - 1, y)] - height[index(x + 1, y)],
        dy = height[index(x, y - 1)] - height[index(x, y + 1)];
      const f = 127 / Math.hypot(dx, dy, 0.43);
      normal.set(
        [128 + dx * f, 128 + dy * f, 128 + 0.43 * f, 255],
        4 * index(x, y),
      );
    }
  const make = (bytes, kind) => {
    const map = new T.DataTexture(bytes, size, size);
    map.name = profile + " " + kind;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    if (kind === "albedo") map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  };
  return {
    map: make(diffuse, "albedo"),
    normalMap: make(normal, "normal"),
    roughnessMap: make(rough, "roughness"),
  };
}
const fiber = textures(128, "weave");
export function texture(file, data = false) {
  const map =
    typeof Image === "undefined"
      ? new T.Texture()
      : new T.TextureLoader().load("./Textures/" + file);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  if (!data) map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Warped, periodic fields create continuous four-colour woodland cloth across UV seams.
function woodland() {
  const n = 512,
    pixels = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n;
      const dx = noise(u, v, 7) * 0.103 + noise(u, v, 15) * 0.028;
      const dy = noise(v, u, 8) * 0.098 + noise(v, u, 25) * 0.011;
      const field = (a, b) =>
        0.7 * noise(a, b, 6) + 0.23 * noise(a, b, 12) + 0.07 * noise(a, b, 32);
      const a = 1 + u + dx,
        b = 1 + v + dy;
      const rgb =
        field(b + 0.5, a) > 0.635
          ? [61, 61, 42]
          : field(a + 0.2, b + 0.2) > 0.684
            ? [192, 176, 135]
            : field(a, b) > 0.51
              ? [135, 116, 82]
              : [111, 119, 79];
      const weave =
        0.91 +
        0.14 * noise(u, v, n) +
        0.04 * Math.sin(x * 1.57) * Math.cos(y * 1.57);
      pixels.set([...rgb.map((k) => k * weave), 255], 4 * (y * n + x));
    }
  const t = new T.DataTexture(pixels, n, n);
  t.name = "Woodland ripstop";
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
export const pattern = woodland();
export function uniform(enemy) {
  return new T.MeshStandardMaterial({
    ...fiber,
    map: pattern,
    roughness: 0.96,
    vertexColors: true,
    color: enemy ? 0xdd9480 : 0xffffff,
    normalScale: new T.Vector2(0.19, 0.19),
  });
}
const scrub = texture("grass_ground_Diffuse.webp");
export const soil = new T.MeshStandardMaterial({
  map: texture("forest_ground_04_Diffuse.webp"),
  normalMap: texture("forest_ground_04_nor_gl.webp", true),
  roughnessMap: texture("forest_ground_04_Rough.webp", true),
  roughness: 0.96,
  normalScale: new T.Vector2(0.8, 0.8),
  side: T.DoubleSide,
});
export const saturation = { value: 0 };
soil.onBeforeCompile = (s) => {
  s.uniforms.wetness = saturation;
  s.uniforms.scrub = { value: scrub };
  s.vertexShader =
    "varying vec3 wp;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nwp=position;",
    );
  s.fragmentShader =
    "varying vec3 wp;uniform sampler2D scrub;uniform float wetness;\n" +
    s.fragmentShader.replace(
      "#include <map_fragment>",
      `
 vec2 st=wp.xz;
 vec3 raw=texture2D(map,vMapUv).rgb;
 vec3 broad=texture2D(map,mat2(.71,.7,-.7,.71)*st*.095).rgb;
 float fleck=texture2D(scrub,st*.17).r;
 float edge=(broad.r-.14)*3.+.21*sin(st.x*1.2+sin(st.y))+.12*sin(st.y*2.5);
 float clearing=max(abs(st.x)-7.25,abs(st.y+12.)-16.);
 float field=smoothstep(-1.1,1.1,min(clearing,abs(st.y-14.)-2.45)+edge);
 float road=1.-smoothstep(2.87,3.14,abs(st.x-11.)+edge*.17);
 vec3 earth=mix(raw,broad,.23)*vec3(1.52,1.4,1.14);
 vec3 turf=texture2D(scrub,vMapUv*.76).rgb*vec3(.65,1.12,.7);
 vec3 ground=mix(earth,turf,field*.91);
 ground*=.71+clamp(broad.r*1.55+fleck*.47,.0,.83);
 vec3 asphalt=vec3(.073,.075,.072)+raw.g*.19;
 if(abs(st.x-11.)<.063&&mod(st.y,5.)<2.5)asphalt+=.36;
 diffuseColor.rgb*=mix(ground,asphalt,road)*(1.-wetness*(.23+.21*fleck));
 `,
    );
};

export function surface(color) {
  const metal = [0x262822, 0x292b23, 0x252a24].includes(color);
  return new T.MeshStandardMaterial({
    ...fiber,
    color,
    roughness: metal ? 0.51 : 0.96,
    metalness: metal ? 0.55 : 0,
    normalScale: new T.Vector2(0.24, 0.24),
  });
}

// A single grass tuft shared by all streamed chunks.
const tuft = new T.BufferGeometry(),
  points = [],
  colors = [];

for (let i = 0; i < 15; i++) {
  const a = i * 2.4,
    s = Math.sin(a),
    c = Math.cos(a);
  const len = 0.45 + 0.44 * Math.abs(Math.sin(i * 1.6)),
    lean = 0.16 + 0.29 * Math.cos(i * 4.73);
  const blade = (t, w) => {
    const r = 0.22 + lean * t * t;
    points.push(s * r + w * c, len * t, c * r - w * s);
    colors.push(0.24 + 0.86 * t, 0.29 + 0.76 * t, 0.22 + 0.52 * t);
  };
  blade(0, -0.027);
  blade(0, 0.027);
  blade(0.55, 0.018);
  blade(0.55, 0.018);
  blade(0.55, -0.018);
  blade(0, -0.027);
  blade(0.55, -0.018);
  blade(0.55, 0.018);
  blade(1, 0);
}
tuft.setAttribute("position", new T.Float32BufferAttribute(points, 3));
tuft.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
tuft.computeVertexNormals();
const blades = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
export const breeze = { value: 0 };
blades.onBeforeCompile = (s) => {
  s.uniforms.clock = breeze;
  s.vertexShader =
    "uniform float clock;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 transformed.x+=position.y*.22*sin(instanceMatrix[3].z*.63+instanceMatrix[3].x*.41+clock*1.86);`,
    );
};
export class Grass {
  constructor(parent, count) {
    this.mesh = new T.InstancedMesh(tuft, blades, count);
    this.mesh.count = 0;
    this.mesh.receiveShadow = true;
    this.mesh.name = "Grass";
    this.temp = new T.Object3D();
    parent.add(this.mesh);
  }
  add(x, y, z, size, tint) {
    const obj = this.temp,
      m = this.mesh,
      n = m.count++;
    obj.position.set(x, y, z);
    obj.rotation.y = x * 12.1 + z * 7.5;
    obj.scale.setScalar(size * 1.12);
    obj.updateMatrix();
    m.setMatrixAt(n, obj.matrix);
    m.setColorAt(n, tint);
  }
}
