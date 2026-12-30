import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Reflector computes the mirrored camera and an oblique clip plane at water
// height. Distort only the projected coordinates to preserve the shoreline.
export function createWater() {
  const water = new Reflector(new T.PlaneGeometry(1030, 1030), {
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      name: "Highlands water",
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        color: { value: null },
        clock: { value: 0 },
        light: { value: 1 },
        enable: { value: false },
        fogTint: { value: new T.Color() },
        haze: { value: 0.008 },
      },
      vertexShader: `uniform mat4 textureMatrix;
 varying vec4 reflected;varying vec3 wp;
 void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;
 reflected=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`,
      fragmentShader: `varying vec4 reflected;varying vec3 wp;
 uniform sampler2D tDiffuse;uniform float clock,light,haze;uniform bool enable;uniform vec3 fogTint;
 void main(){
 vec3 v=cameraPosition-wp;float d=length(v);
 vec2 w=wp.xz;
 float ripples=sin(w.x*2.1+clock+sin(w.y*2.4))*.5+sin(w.y*7.+w.x*1.2-clock*2.)*.35+sin(w.y*21.+clock*3.2)*.15;
 vec3 deep=vec3(.018,.15,.14)*light*(1.+.22*ripples);
 float fresnel=pow(1.-clamp(v.y/d,0.,1.),3.);
 vec3 sky=fogTint*.66;
 if(enable){
 vec2 uv=reflected.xy/reflected.w;
 uv+=vec2(.004,.012)*ripples;
 sky=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
 }
 vec3 col=mix(deep,sky*vec3(.68,.89,.93),.16+.62*fresnel);
 col+=pow(max(0.,ripples),7.)*light*.14;
 gl_FragColor=vec4(mix(fogTint,col,exp(-haze*haze*d*d)),1.);
 #include <colorspace_fragment>
 }`,
    },
  });
  water.position.y = -0.23;
  water.rotation.x = -Math.PI / 2;
  const reflect = water.onBeforeRender;
  water.onBeforeRender = function (...args) {
    if (water.material.uniforms.enable.value) reflect.apply(this, args);
  };
  return water;
}
export function updateWater(world, camera, cfg, time, hdr) {
  const water = world.water,
    u = water.material.uniforms,
    pos = camera.position;
  const day = world.sky.material.uniforms.day.value;
  u.enable.value = !!(
    cfg.reflections &&
    hdr &&
    pos.y > water.position.y &&
    world.sim.water(pos.x, pos.z) < [36, 80, 118][cfg.quality]
  );
  u.clock.value = time;
  u.haze.value = world.scene.fog.density;
  u.fogTint.value.copy(world.scene.fog.color);
  u.light.value = 0.18 + day * 0.82;
  if (u.enable.value) {
    const size = [256, 512, 1024][cfg.quality];
    water.getRenderTarget().setSize(size, size);
  }
}
