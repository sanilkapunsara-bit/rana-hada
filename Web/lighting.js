import * as T from "three";
import { updateWater } from "./water.js";

const vertexShader = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
function pass(fragmentShader, inputs) {
  const uniforms = {};
  for (const [name, value] of Object.entries(inputs))
    uniforms[name] = { value };
  return new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
}
// Depth-limited single scattering. Reconstruct the viewing ray and sample
// the directional shadow map along it. Jitter reduces bands at low step counts.
const volume = `
#include <packing>
varying vec2 vUv;
uniform sampler2D depthBuffer,sunDepth;
uniform mat4 inverseVP,lightMatrix;
uniform vec3 eye,sunDir;
uniform int steps;
uniform float daylight;
void main(){
 float z=texture2D(depthBuffer,vUv).x;
 vec4 hit=inverseVP*vec4(vUv*2.-1.,z*2.-1.,1.);
 vec3 segment=hit.xyz/hit.w-eye;
 float range=min(length(segment),46.);
 vec3 ray=normalize(segment);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float stride=range/float(steps);
 vec3 delta=mat3(lightMatrix)*ray*stride;
 vec3 uvw=(lightMatrix*vec4(eye,1.)).xyz+jitter*delta;
 float scatter=0.;
 for(int i=0;i<28;i++){
   if(i>=steps)break;
   float illuminated=1.;
   if(all(greaterThan(uvw,vec3(0.)))&&all(lessThan(uvw,vec3(1.)))){
     float shadow=unpackRGBAToDepth(texture2D(sunDepth,uvw.xy));
     illuminated=step(uvw.z-.00045,shadow);
   }
   scatter+=illuminated*exp(-.023*stride*float(i));
   uvw+=delta;
 }
 float phase=.0017+.007*pow(max(0.,dot(ray,sunDir)),6.);
 gl_FragColor=vec4(scatter*stride*phase*vec3(1.,.73,.36)*daylight,1.);
}`;
const threshold = `varying vec2 vUv;uniform sampler2D source;uniform vec2 px;uniform float limit;
vec3 bright(vec2 offset){
 vec3 value=texture2D(source,vUv+offset*px).rgb;
 if(any(isnan(value))||any(isinf(value)))return vec3(0.);
 float peak=max(value.r,max(value.g,value.b));
 return value*max(0.,peak-limit)/max(peak,.001);
}
void main(){
 vec3 c=bright(vec2(.85,.85))+bright(vec2(-.85,.85))+bright(vec2(.85,-.85))+bright(vec2(-.85,-.85));
 gl_FragColor=vec4(c*.25,1.);
}`;
const blur = `varying vec2 vUv;uniform sampler2D source;uniform vec2 axis;
void main(){
 vec3 c=texture2D(source,vUv).rgb*.227027;
 c+=(texture2D(source,vUv+axis*1.384615).rgb+texture2D(source,vUv-axis*1.384615).rgb)*.316216;
 c+=(texture2D(source,vUv+axis*3.230769).rgb+texture2D(source,vUv-axis*3.230769).rgb)*.07027;
 gl_FragColor=vec4(c,1.);
}`;
const finish = `varying vec2 vUv;
uniform sampler2D frame,scatter,halo;
uniform int grade;
uniform bool useGlow,useLight;
void main(){
 vec3 rgb=texture2D(frame,vUv).rgb;
 if(any(isnan(rgb))||any(isinf(rgb)))rgb=vec3(.035);
 if(useGlow)rgb+=texture2D(halo,vUv).rgb*.77;
 if(useLight){
 vec2 d=.81/vec2(textureSize(scatter,0));
 vec2 e=vec2(d.x,-d.y);
 rgb+=.2*(texture2D(scatter,vUv).rgb+texture2D(scatter,vUv+d).rgb+texture2D(scatter,vUv-d).rgb+texture2D(scatter,vUv+e).rgb+texture2D(scatter,vUv-e).rgb);
 }
 if(grade>0){
   float lum=dot(rgb,vec3(.2126,.7152,.0722));
   float f=smoothstep(.05,.75,lum);
   vec3 shadow=grade==1?vec3(.85,.995,1.02):vec3(.78,.96,1.18);
   vec3 sun=grade==1?vec3(1.12,1.045,.875):vec3(.91,1.02,1.12);
   rgb=mix(vec3(lum),rgb,grade==1?.90:.92)*mix(shadow,sun,f);
   rgb=pow(max(rgb,vec3(.0)),vec3(1.035))*1.08;
   rgb*=1.-.22*smoothstep(.15,.73,length(vUv-.5));
 }
 // A soft shoulder keeps emissive sources warm without clipping normal terrain.
 vec3 above=max(rgb-.72,vec3(0.));
 rgb=min(rgb,vec3(.72))+.28*(1.-exp(-above/.28));
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
}`;
export class Lighting {
  constructor(renderer) {
    this.r = renderer;
    this.hdr = renderer.extensions.has("EXT_color_buffer_float");
    const type = this.hdr ? T.HalfFloatType : T.UnsignedByteType;
    this.frame = new T.WebGLRenderTarget(1, 1, {
      type,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    });
    const target = () =>
      new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
    this.halo = target();
    this.tmp = target();
    this.scattering = target();
    this.blur = pass(blur, { source: null, axis: new T.Vector2() });
    this.extract = pass(threshold, {
      source: this.frame.texture,
      px: new T.Vector2(),
      limit: this.hdr ? 1.05 : 0.88,
    });
    this.volume = pass(volume, {
      depthBuffer: this.frame.depthTexture,
      sunDepth: null,
      inverseVP: new T.Matrix4(),
      lightMatrix: null,
      eye: null,
      sunDir: null,
      daylight: 1,
      steps: 16,
    });
    this.composite = pass(finish, {
      frame: this.frame.texture,
      scatter: this.scattering.texture,
      halo: this.halo.texture,
      grade: 1,
      useGlow: true,
      useLight: true,
    });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.composite);
    this.quad.frustumCulled = false;
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  resize(quality) {
    const { x, y } = this.r.getDrawingBufferSize(new T.Vector2());
    const samples =
      quality === 0 ? 0 : Math.min(quality * 2, this.r.capabilities.maxSamples);
    if (samples !== this.frame.samples) {
      this.frame.dispose();
      this.frame.samples = samples;
    }
    this.frame.setSize(x, y);
    this.extract.uniforms.px.value.set(1 / x, 1 / y);
    for (const t of [this.halo, this.tmp])
      t.setSize(Math.ceil(x / 4), Math.ceil(y / 4));
    const divisor = [4, 3, 2][quality];
    this.scattering.setSize(Math.ceil(x / divisor), Math.ceil(y / divisor));
  }
  draw(material, target) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.camera);
  }
  render(world, camera, cfg, time) {
    const r = this.r;
    updateWater(world, camera, cfg, time, this.hdr);
    r.setRenderTarget(this.frame);
    r.render(world.scene, camera);
    const o = this.composite.uniforms;
    o.grade.value = cfg.grade;
    o.useGlow.value = cfg.bloom;
    o.useLight.value = !!(
      cfg.shafts &&
      r.shadowMap.enabled &&
      world.sun.shadow.map &&
      world.sky.material.uniforms.day.value > 0
    );
    if (o.useLight.value) {
      const u = this.volume.uniforms;
      u.lightMatrix.value = world.sun.shadow.matrix;
      u.sunDepth.value = world.sun.shadow.map.texture;
      u.eye.value = camera.position;
      u.sunDir.value = world.sky.material.uniforms.sun.value;
      u.daylight.value = world.sky.material.uniforms.day.value;
      u.steps.value = cfg.quality === 2 ? 28 : 14;
      u.inverseVP.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      );
      this.draw(this.volume, this.scattering);
    }
    if (cfg.bloom) {
      this.draw(this.extract, this.halo);
      for (const spread of cfg.quality === 0 ? [1.55] : [1, 2.35]) {
        const u = this.blur.uniforms;
        u.source.value = this.halo.texture;
        u.axis.value.set(spread / this.halo.width, 0);
        this.draw(this.blur, this.tmp);
        u.source.value = this.tmp.texture;
        u.axis.value.set(0, spread / this.halo.height);
        this.draw(this.blur, this.halo);
      }
    }
    this.draw(this.composite, null);
  }
}
