import * as T from "three";
export class Weather {
  constructor(game) {
    this.game = game;
    const data = new Float32Array(1600 * 6);
    for (let i = 0; i < data.length; i += 6) {
      data[i] = Math.random() * 40 - 20;
      data[i + 1] = Math.random() * 21;
      data[i + 2] = Math.random() * 40 - 20;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(data, 3));
    this.rain = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xcad7e2,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
    );
    this.rain.frustumCulled = false;
    game.scene.add(this.rain);
  }
  tick() {
    const { time, world: w, player: p, cfg, sound, campaign } = this.game;
    const phase = time % 240,
      smooth = T.MathUtils.smoothstep;
    const wet = smooth(phase, 48, 68) * (1 - smooth(phase, 116, 140)),
      mist = smooth(phase, 102, 150) * (1 - smooth(phase, 180, 219));
    w.scene.fog.density =
      [0.014, 0.009, 0.007][cfg.quality] + wet * 0.008 + mist * 0.025;
    w.scene.fog.color.lerp(
      new T.Color(0x929fa2),
      (0.4 * wet + 0.47 * mist) * w.sky.material.uniforms.day.value,
    );
    w.sun.intensity *= 1 - 0.8 * wet - 0.62 * mist;
    w.sky.material.uniforms.day.value *= 1 - 0.46 * wet;
    this.rain.visible = wet > 0;
    if (wet) {
      const roof = w.trace(
        p.p.clone().add(new T.Vector3(0, 1.5, 0)),
        new T.Vector3(0, 1, 0),
        6,
      ).d;
      this.rain.position.copy(p.p);
      this.rain.material.opacity = 0.25 * wet;
      const pos = this.rain.geometry.attributes.position,
        a = pos.array;
      for (let i = 0; i < a.length; i += 6) {
        const y = (a[i + 2] * 1.52 + a[i] * 0.51 - time * 19 + 2100000) % 21;
        a[i + 1] = a[i + 4] =
          roof < 6 && Math.abs(a[i]) < 4 && Math.abs(a[i + 2]) < 4
            ? y + 5
            : y - 2;
        a[i + 4] += 0.43;
        a[i + 3] = a[i] - 0.075;
        a[i + 5] = a[i + 2] + 0.04;
      }
      pos.needsUpdate = true;
    }
    sound.atmosphere(wet, ["flight", "outro"].includes(campaign.film));
  }
}
