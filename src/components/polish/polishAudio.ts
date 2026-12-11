/** Som opcional da politriz, sintetizado (nenhum arquivo de áudio baixado). */
export class PolishAudio {
  private ctx: AudioContext | null = null;
  private gain!: GainNode;
  private osc!: OscillatorNode;
  private osc2!: OscillatorNode;
  private filter!: BiquadFilterNode;

  private ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 900;
    this.osc = ctx.createOscillator();
    this.osc.type = "sawtooth";
    this.osc.frequency.value = 95;
    this.osc2 = ctx.createOscillator();
    this.osc2.type = "square";
    this.osc2.frequency.value = 190.5;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    // ruído de boina na pintura
    const len = ctx.sampleRate;
    const nb = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = nb.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = nb;
    noise.loop = true;
    const ng = ctx.createGain();
    ng.gain.value = 0.18;
    this.osc.connect(this.filter);
    this.osc2.connect(g2).connect(this.filter);
    noise.connect(ng).connect(this.filter);
    this.filter.connect(this.gain).connect(ctx.destination);
    this.osc.start();
    this.osc2.start();
    noise.start();
    return ctx;
  }

  /** level 0..1: 0 desligada, 1 boina apertando e girando rápido */
  set(level: number) {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    this.gain.gain.setTargetAtTime(level * 0.09, t, 0.06);
    this.osc.frequency.setTargetAtTime(90 + level * 40, t, 0.1);
    this.osc2.frequency.setTargetAtTime(180 + level * 80, t, 0.1);
    this.filter.frequency.setTargetAtTime(700 + level * 900, t, 0.1);
  }

  chime() {
    const ctx = this.ensure();
    const t = ctx.currentTime;
    [880, 1318.5, 1760].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.08, t + i * 0.09 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 1.2);
      o.connect(g).connect(ctx.destination);
      o.start(t + i * 0.09);
      o.stop(t + i * 0.09 + 1.3);
    });
  }

  stop() {
    if (!this.ctx) return;
    this.set(0);
  }

  destroy() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
