/**
 * VOLTROLL · 音频系统
 * 优先加载 assets/audio/*.wav；file:// 或加载失败时自动退回 WebAudio 实时合成。
 * 所有音效名集中在 SFX 表里，引擎声为可循环转速音（随油门变调）。
 */

const WAV_FILES = {
  coin: "assets/audio/coin.wav",
  gem: "assets/audio/gem.wav",
  morph: "assets/audio/morph.wav",
  unmorph: "assets/audio/unmorph.wav",
  jump: "assets/audio/jump.wav",
  land: "assets/audio/land.wav",
  crash: "assets/audio/crash.wav",
  spike: "assets/audio/spike.wav",
  nitro: "assets/audio/nitro.wav",
  clear: "assets/audio/clear.wav",
  fail: "assets/audio/fail.wav",
  click: "assets/audio/click.wav",
  upgrade: "assets/audio/upgrade.wav",
  unlock: "assets/audio/unlock.wav"
};

class AudioSys {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.enabled = true;
    this._engine = null;      // 引擎循环节点组
    this._music = null;
    this._pool = [];
  }

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { this.ctx = null; return; }
    // 预载 wav
    for (const [name, url] of Object.entries(WAV_FILES)) {
      fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(ab => this.ctx.decodeAudioData(ab))
        .then(buf => { this.buffers[name] = buf; }).catch(() => { /* 走合成 */ });
    }
  }

  resume() { if (this.ctx && this.ctx.state === "suspended") this.ctx.resume(); }

  _env(gainNode, t0, dur, peak = 0.5, attack = 0.005) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(peak, t0 + attack);
    g.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  /** 播放具名音效；缺失 buffer 时用合成器兜底 */
  play(name, vol = 0.5, rate = 1) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    if (this.buffers[name]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[name];
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(g).connect(this.ctx.destination);
      src.start(t0);
      return;
    }
    this._synth(name, t0, vol);
  }

  /* ---- 合成兜底：每个音效一个特征音色 ---- */
  _synth(name, t0, vol) {
    const ctx = this.ctx;
    const osc = (type, f0, f1, dur, v, delay = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0 + delay);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + delay + dur);
      this._env(g, t0 + delay, dur, v * vol);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + delay); o.stop(t0 + delay + dur + 0.05);
    };
    const noise = (dur, v, fc = 1200, delay = 0) => {
      const len = Math.ceil(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ctx.createBufferSource(); s.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = fc;
      const g = ctx.createGain(); g.gain.value = v * vol;
      s.connect(f).connect(g).connect(ctx.destination);
      s.start(t0 + delay);
    };
    switch (name) {
      case "coin": osc("square", 1046, 1046, 0.07, 0.25); osc("square", 1568, 1568, 0.16, 0.22, 0.06); break;
      case "gem": osc("sine", 880, 1760, 0.28, 0.3); osc("sine", 1320, 2640, 0.3, 0.14, 0.05); break;
      case "morph": osc("saw", 220, 880, 0.22, 0.3); osc("sine", 440, 1760, 0.2, 0.2, 0.04); break;
      case "unmorph": osc("saw", 880, 220, 0.24, 0.3); break;
      case "jump": osc("sine", 300, 640, 0.16, 0.35); break;
      case "land": noise(0.1, 0.5, 500); osc("sine", 120, 60, 0.12, 0.4); break;
      case "crash": noise(0.34, 0.9, 900); osc("saw", 160, 40, 0.3, 0.45); break;
      case "spike": noise(0.16, 0.6, 2600); osc("square", 700, 220, 0.14, 0.25); break;
      case "nitro": noise(0.4, 0.4, 3400); osc("saw", 200, 520, 0.36, 0.24); break;
      case "clear": [523, 659, 784, 1046].forEach((f, i) => osc("tri", f, f, 0.22, 0.3, i * 0.1)); break;
      case "fail": [440, 349, 262].forEach((f, i) => osc("saw", f, f * 0.94, 0.3, 0.28, i * 0.16)); break;
      case "click": osc("square", 900, 620, 0.05, 0.14); break;
      case "upgrade": [660, 880, 1320].forEach((f, i) => osc("square", f, f, 0.1, 0.2, i * 0.07)); break;
      case "unlock": [523, 784, 1046, 1568].forEach((f, i) => osc("sine", f, f, 0.18, 0.26, i * 0.09)); break;
    }
  }

  /* ---- 引擎循环：油门 0..1，速度 0..1 ---- */
  startEngine() {
    if (!this.ctx || this._engine) return;
    const ctx = this.ctx;
    const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 60;
    const o2 = ctx.createOscillator(); o2.type = "square"; o2.frequency.value = 31;
    const g = ctx.createGain(); g.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; f.Q.value = 2.4;
    o1.connect(f); o2.connect(f); f.connect(g).connect(ctx.destination);
    o1.start(); o2.start();
    this._engine = { o1, o2, g, f };
  }

  engineUpdate(throttle, speed01, airborne) {
    if (!this._engine || !this.enabled) return;
    const e = this._engine;
    const rpm = 52 + speed01 * 128 + throttle * 22;
    const now = this.ctx.currentTime;
    e.o1.frequency.setTargetAtTime(rpm, now, 0.08);
    e.o2.frequency.setTargetAtTime(rpm * 0.5, now, 0.08);
    e.f.frequency.setTargetAtTime(360 + speed01 * 1400, now, 0.1);
    const target = airborne ? 0.035 : 0.045 + throttle * 0.075;
    e.g.gain.setTargetAtTime(target, now, 0.12);
  }

  stopEngine() {
    if (!this._engine) return;
    const e = this._engine;
    try { e.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      setTimeout(() => { try { e.o1.stop(); e.o2.stop(); } catch (_) {} }, 400);
    } catch (_) {}
    this._engine = null;
  }

  /* ---- BGM：简单和弦琶音循环（合成） ---- */
  startMusic() {
    if (!this.ctx || this._music || !this.enabled) return;
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.11; g.connect(ctx.destination);
    const step = ctx.createConstantSource ? null : null;
    const notes = [110, 130.8, 146.8, 174.6, 196, 174.6, 146.8, 130.8];
    let idx = 0;
    const tick = () => {
      if (!this._music) return;
      const t0 = ctx.currentTime;
      // 低音
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = notes[idx % notes.length];
      const og = ctx.createGain(); this._env(og, t0, 0.42, 0.5, 0.02);
      o.connect(og).connect(g); o.start(t0); o.stop(t0 + 0.5);
      // 琶音
      [0, 0.11, 0.22].forEach((d, k) => {
        const a = ctx.createOscillator(); a.type = "sine";
        a.frequency.value = notes[idx % notes.length] * (k === 2 ? 3 : 2);
        const ag = ctx.createGain(); this._env(ag, t0 + d, 0.2, 0.22, 0.01);
        a.connect(ag).connect(g); a.start(t0 + d); a.stop(t0 + d + 0.25);
      });
      idx++;
      this._music.timer = setTimeout(tick, 460);
    };
    this._music = { g, timer: null };
    tick();
  }

  stopMusic() {
    if (!this._music) return;
    clearTimeout(this._music.timer);
    try { this._music.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); } catch (_) {}
    this._music = null;
  }

  setEnabled(v) {
    this.enabled = v;
    if (!v) { this.stopEngine(); this.stopMusic(); }
  }
}

export const audio = new AudioSys();
export default audio;
