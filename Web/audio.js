export class Sound {
  setLevels(cfg) {
    if (!this.ctx) return;
    this.output.gain.value = cfg.sfx ?? 1;
    this.voice.gain.value = cfg.voice ?? 1;
  }
  constructor(ctx) {
    this.ctx = ctx;
    this.clips = new Map();
    if (!ctx) return;
    this.output = ctx.createGain();
    this.voice = ctx.createGain();
    this.output.connect(ctx.destination);
    this.voice.connect(ctx.destination);
    // Allow the first shots to use the synthesized fallback during decoding.
    this.ready = Promise.all(
      ["shot", "heavy", "reload", "boom", "step", "rotor"].map(async (type) => {
        try {
          const response = await fetch("./Sounds/" + type + ".mp3");
          if (!response.ok) throw new Error(response.statusText);
          this.clips.set(
            type,
            await ctx.decodeAudioData(await response.arrayBuffer()),
          );
        } catch (error) {
          console.warn("Missing sound", type, error);
        }
      }),
    );
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    source.buffer = this.buffer;
    source.loop = true;
    f.frequency.value = 640;
    g.gain.value = 0.079;
    source.connect(f).connect(g).connect(this.output);
    source.start();
    this.wind = g;
    this.windFilter = f;
  }
  atmosphere(rain, rotor) {
    const c = this.ctx;
    if (!c) return;
    this.wind.gain.setTargetAtTime(0.079 + rain * 0.14, c.currentTime, 0.25);
    this.windFilter.frequency.value = 640 + rain * 4400;
    if (rotor && !this.rotor && this.clips.has("rotor")) {
      const src = c.createBufferSource();
      src.loop = true;
      src.buffer = this.clips.get("rotor");
      this.rotor = c.createGain();
      this.rotor.gain.value = 0;
      src.connect(this.rotor).connect(this.output);
      src.start();
    }
    this.rotor?.gain.setTargetAtTime(rotor ? 0.47 : 0, c.currentTime, 0.25);
  }
  play(type, vol = 1) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const [freq, duration, level] = {
      step: [430, 0.109, 0.32],
      shot: [2900, 0.29, 0.86],
      heavy: [1650, 0.45, 0.91],
      boom: [660, 1.3, 1],
      handle: [3200, 0.17, 0.13],
      reload: [4350, 0.185, 0.15],
      hit: [8200, 0.12, 0.16],
      empty: [3700, 0.048, 0.21],
    }[type];
    const t = c.currentTime,
      f = c.createBiquadFilter(),
      g = c.createGain(),
      src = c.createBufferSource();
    if (this.clips.has(type)) {
      src.buffer = this.clips.get(type);
      src.playbackRate.value =
        type === "reload" ? 1 : 0.96 + Math.random() * 0.08;
      g.gain.value =
        vol *
        { step: 0.32, shot: 0.63, heavy: 0.6, reload: 0.46, boom: 0.79 }[type];
      src.connect(g).connect(this.output);
      src.start();
      return;
    }
    src.buffer = this.buffer;
    src.playbackRate.value = 0.9 + Math.random() * 0.17;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(95, t + duration);
    g.gain.setValueAtTime(level * vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(this.output);
    src.start(t, Math.random() * 0.49);
    src.stop(t + duration);
  }
}
