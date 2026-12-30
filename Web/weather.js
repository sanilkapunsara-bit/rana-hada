import * as T from "three";
import { soil, saturation } from "./materials.js";
const smooth = T.MathUtils.smoothstep;
export class Weather {
  constructor(game) {
    this.game = game;
    this.dry = soil.roughness;
    // Camera-facing ribbons, anchored in world space. A unique phase and
    // terminal velocity keep neighbouring drops from falling in sheets.
    const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
    const data = new Float32Array(4800 * 4);
    for (let n = 0; n < data.length; n++) data[n] = Math.random();
    geo.setAttribute("seed", new T.InstancedBufferAttribute(data, 4));
    const u = (this.u = {
      clock: { value: 0 },
      rain: { value: 0 },
      wind: { value: 0 },
      light: { value: 1 },
      roof: { value: 0 },
    });
    this.rain = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        vertexShader: `
 attribute vec4 seed;
 varying vec2 st;varying float alpha;
 uniform float clock,wind,roof;
 void main(){
 float y=mod(seed.y*20.-clock*(10.+seed.w*6.)-cameraPosition.y,20.)-9.;
 vec2 drift=vec2(wind,.041)*(y+cameraPosition.y);
 vec2 xz=mod(seed.xz*34.-drift-cameraPosition.xz,34.)-17.;
 vec3 p=cameraPosition+vec3(xz.x,y,xz.y);
 float d=distance(p,cameraPosition);
 alpha=(1.-smoothstep(8.,17.,d))*smoothstep(.55,2.5,d)*mix(.24,1.,seed.w);
 if(roof>.5&&length(xz)<4.)alpha=0.;
 vec4 eye=viewMatrix*vec4(p,1.);
 eye.xyz+=mat3(viewMatrix)*vec3(-wind,1.,-.041)*position.y*(.09+.15*seed.w);
 eye.x+=position.x*max(.007,d*.0018);st=uv;
 gl_Position=projectionMatrix*eye;
 }`,
        fragmentShader: `
 varying vec2 st;varying float alpha;
 uniform float rain,light;
 void main(){
 float fade=sin(st.x*3.14159)*sin(st.y*3.14159);
 gl_FragColor=vec4(vec3(.63,.74,.83)*(.17+.83*light),rain*alpha*fade*.51);
 }`,
      }),
    );
    this.rain.frustumCulled = false;
    game.scene.add(this.rain);
    this.splashes = new T.InstancedMesh(
      new T.RingGeometry(0.78, 1, 9).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xb5c3c6,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      152,
    );
    this.splashes.frustumCulled = false;
    game.scene.add(this.splashes);
  }
  tick() {
    const { time, world: w, player: p, cfg, sound, campaign } = this.game;
    const phase = time % 900,
      wet = smooth(phase, 105, 218) * (1 - smooth(phase, 421, 560)),
      mist = Math.max(
        smooth(phase, 390, 560) * (1 - smooth(phase, 685, 854)),
        campaign?.stage >= 8 && campaign.stage < 14
          ? 0.53 * (1 - smooth(time, 30, 125))
          : 0,
      );
    this.wet = wet;
    w.sky.material.uniforms.storm.value = wet;
    w.sky.material.uniforms.clock.value = time;
    const light = w.sky.material.uniforms.day;
    w.scene.fog.density =
      [0.014, 0.009, 0.007][cfg.quality] + wet * 0.007 + mist * 0.018;
    w.scene.fog.color.lerp(
      new T.Color(0x929fa2),
      (0.47 * wet + 0.42 * mist) * light.value,
    );
    w.sun.intensity *= (1 - 0.81 * wet) * (1 - 0.51 * mist);
    w.hemi.intensity *= 1 - 0.21 * wet;
    light.value *= 1 - 0.46 * wet;
    saturation.value = smooth(phase, 115, 265) * (1 - smooth(phase, 526, 710));
    soil.roughness = this.dry * (1 - 0.61 * saturation.value);
    this.rain.visible = this.splashes.visible = wet > 0.001;
    let roof = false;
    if (wet) {
      const pos = p.p;
      roof =
        w.trace(
          pos.clone().add(new T.Vector3(0, p.height * 0.72, 0)),
          new T.Vector3(0, 1, 0),
          7,
        ).d < 7;
      this.u.roof.value = +roof;
      this.u.clock.value = time;
      this.u.wind.value =
        0.12 + 0.035 * Math.sin(time * 0.48) + 0.021 * Math.cos(time * 0.9);
      this.u.rain.value = wet;
      this.u.light.value = light.value;
      this.rain.geometry.instanceCount = [1600, 3200, 4800][cfg.quality];
      const m = new T.Matrix4();
      this.splashes.material.opacity = 0.14 * wet;
      for (let j = 0; j < this.splashes.count; j++) {
        const f = (time * 4.4 + j * 0.618) % 1,
          k = Math.floor(time * 4.4 + j * 0.618);
        const dx = Math.sin(k * 3.17 + j * 8.13) * 7,
          dz = Math.cos(k * 8.31 + j * 2.88) * 7;
        const x = Math.floor(pos.x) + dx,
          z = Math.floor(pos.z) + dz,
          y = Math.max(w.sim.height(x, z), -0.04);
        const r = roof && Math.hypot(dx, dz) < 4 ? 0 : 0.055 * f;
        this.splashes.setMatrixAt(
          j,
          m.makeScale(r, r, r).setPosition(x, y + 0.019, z),
        );
      }
      this.splashes.instanceMatrix.needsUpdate = true;
    }
    sound.atmosphere(
      wet * (roof ? 0.35 : 1),
      ["flight", "outro"].includes(campaign.film),
    );
  }
}
