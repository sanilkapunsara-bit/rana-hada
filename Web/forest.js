import * as T from "three";
import { texture, breeze } from "./materials.js";

export function finish(file) {
  return new T.MeshLambertMaterial({
    map: texture(file + "_Diffuse.webp"),
    vertexColors: true,
    side: T.DoubleSide,
  });
}
// Alpha-cut frond with individual tapered leaflets, torn tips and a central rib.
function frond() {
  if (typeof Image === "undefined") return new T.Texture();
  const el = document.createElement("canvas");
  el.width = 384;
  el.height = 1024;
  const c = el.getContext("2d");
  let n = 411;
  const r = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let s of [-1, 1])
    for (let i = 0; i < 76; i++) {
      const t = i / 76,
        y = 1020 - t * 965;
      const span = s * Math.sin(0.07 + t * 3.06) ** 0.57 * (130 + 61 * r());
      const h = 25 + r() * 45 + 55 * t,
        w = 7 + 5 * r();
      c.fillStyle =
        "hsl(" +
        (62 + r() * 22) +
        ", " +
        (25 + 20 * r()) +
        "%, " +
        (22 + r() * 18) +
        "%)";
      c.beginPath();
      c.moveTo(192, y);
      c.quadraticCurveTo(192 + span * 0.5, y - 7, 192 + span, y - h);
      c.quadraticCurveTo(192 + span * 0.6, y - h * 0.48 - w, 192, y - w);
      c.fill();
      c.strokeStyle = "rgba(232,220,97,.25)";
      c.stroke();
    }
  c.fillStyle = "#808044";
  c.beginPath();
  c.moveTo(184, 1024);
  c.lineTo(192, 1);
  c.lineTo(200, 1024);
  c.fill();
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function vegetation(map) {
  const mat = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.23,
    alphaToCoverage: true,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = breeze;
    s.vertexShader =
      "uniform float wind;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.x+=.08*uv.y*uv.y*sin(position.z*.81+wind*1.6+position.x*.44);",
      );
  };
  return mat;
}
export const fronds = vegetation(frond()),
  leaves = vegetation(texture("ash.png"));
export function palm(batch, x, y, z, size, r, detail) {
  const count = detail ? 15 : 9,
    steps = detail ? 6 : 3;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + x,
      dx = Math.cos(a),
      dz = Math.sin(a),
      rank = i / count;
    const length =
        (2.5 + size * 0.11) * (0.65 + 0.44 * r()) * (1 - 0.52 * rank ** 4),
      width = 0.39 + r() * 0.23;
    const col = new T.Color().setScalar(0.55 + 0.65 * rank + r() * 0.4);
    if (i === 0) col.setRGB(1.1, 0.56, 0.35);
    const f = (t, side) => {
      const shift = side * width + 0.36 * t * t;
      return [
        x + dx * length * t + dz * shift,
        y +
          size +
          length * ((rank * 0.92 + 0.43) * t - (1.32 - 0.82 * rank) * t * t) -
          0.21 * Math.abs(side),
        z + dz * length * t - dx * shift,
      ];
    };
    for (let k = 0; k < steps; k++) {
      const u = k / steps,
        v = (k + 1) / steps;
      batch.quad(f(u, -1), f(u, 1), f(v, 1), f(v, -1), col, u, v);
    }
  }
}
export function crown(batch, x, y, z, size, r, count) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + x,
      dx = Math.sin(a),
      dz = Math.cos(a),
      l = size * (0.72 + 0.48 * r());
    const h = r() * 1.52 - 0.5,
      w = l * 0.71,
      o = l * (0.04 + 0.45 * r());
    const c = new T.Color()
      .setRGB(0.58, 0.74, 0.55)
      .multiplyScalar(0.6 + 0.69 * r() + h * 0.38);
    const f = (s, t) => [
      x + dx * (o + t * l * 0.62) + s * dz * w,
      y + l * (h * 0.51 + t * (0.54 + h * 0.6)),
      z + dz * (o + t * l * 0.62) - s * dx * w,
    ];
    batch.quad(f(-1, 0), f(1, 0), f(1, 1), f(-1, 1), c);
  }
}
export function sky(fog) {
  return new T.Mesh(
    new T.SphereGeometry(850, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        day: { value: 1 },
        storm: { value: 0 },
        clock: { value: 0 },
        sun: { value: new T.Vector3() },
        fog: { value: fog },
        pano: { value: texture("sky.webp") },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
 varying vec3 v;uniform float day,storm,clock;uniform vec3 sun,fog;uniform sampler2D pano;
 float hash(float x){return fract(sin(x*39.23)*7231.1);}
 float noise(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(0.,1.,fract(x)));}
 float ridge(float a){
  float n=0.;float amp=.148;
  for(int i=0;i<8;i++){n+=amp*noise(a);amp*=.49;a=a*2.06+5.1;}
  return n;
 }
 void main(){
 vec3 p=normalize(v);float q=max(dot(p,sun),0.);
 float a=atan(p.x,-p.z);float y=asin(p.y);
 vec2 uv=vec2(.5+a/6.28318,.5+y/3.14159);
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 uv.x=fract(uv.x+clock*.00059);
 vec3 clouds=textureGrad(pano,uv,dx,dy).rgb;
 clouds=mix(clouds,vec3(.26,.31,.34)*(.68+.78*dot(clouds,vec3(.33))),storm*.93);
 vec3 col=mix(fog,mix(vec3(.011,.019,.039),clouds*1.16,day),smoothstep(-.12,.45,y));
 col+=(1.-storm)*vec3(1.,.73,.36)*(pow(q,9.)*.41+pow(q,170.)*.75+pow(q,2300.)*7.)*day;
 for(int i=0;i<3;i++){
  float j=float(i),b=sin(a*2.+j)*1.52+cos(a*4.-j)*.75+7.*j;
  float h=(.117+ridge(b)*1.08)*(.91-.21*j)+.005*noise(b*73.);
  float forest=noise(b*6.+y*19.)*.55+noise(b*31.+y*40.)*.31+noise(b*95.+y*77.)*.28;
  vec3 c=mix(vec3(.045,.112,.12),vec3(.025,.072,.045),.43*j)*(.65+forest)*(.28+.72*day);
  float haze=.74-.245*j+.11*q+.19*(1.-smoothstep(.0,h,y));
  col=mix(col,mix(c,fog,min(.97,haze)),1.-smoothstep(h-.002,h+.002,y));
 }
 col=mix(col,fog,storm*.73*(1.-smoothstep(.06,.37,y)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
}
