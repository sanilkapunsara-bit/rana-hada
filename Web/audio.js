export class Sound {
  constructor(ctx) {
    this.ctx = ctx;
    if (!ctx) return;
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
    source.connect(f).connect(g).connect(ctx.destination);
    source.start();
  }
  play(type, vol = 1) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const [freq, duration, level] = {
      step: [430, 0.109, 0.32],
      shot: [2900, 0.29, 0.86],
      heavy: [1650, 0.45, 0.91],
      boom: [660, 1.3, 1],
      reload: [4350, 0.185, 0.15],
      hit: [8200, 0.12, 0.16],
      empty: [3700, 0.048, 0.21],
    }[type];
    const t = c.currentTime,
      f = c.createBiquadFilter(),
      g = c.createGain(),
      src = c.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = 0.9 + Math.random() * 0.17;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(95, t + duration);
    g.gain.setValueAtTime(level * vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t, Math.random() * 0.49);
    src.stop(t + duration);
  }
}
