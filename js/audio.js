/* ==========================================================================
   audio.js — Procedural Web Audio Synthesizer (SFX + Cozy Gothic Ambience)
   Zero external audio assets; safe under strict browser autoplay rules.
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.ambientGain = null;
      this.muted = false;
      this.ambientRunning = false;
      this.ambientTimer = null;
      this.noiseBuffer = null;
      this._lastHitAt = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.34;
        this.master.connect(this.ctx.destination);

        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.value = 0.08;
        this.ambientGain.connect(this.master);

        this._buildNoiseBuffer();
        this._startAmbience();
      } catch (e) {
        this.ctx = null;
      }
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.03);
      }
      return this.muted;
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.03);
      }
    }

    _startAmbience() {
      if (this.ambientRunning || !this.ctx) return;
      this.ambientRunning = true;
      // Subtle distant gothic castle chords / chime every few seconds
      const scale = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 440.0]; // D minor mystical
      const playAmbientNote = () => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const freq = scale[Math.floor(Math.random() * scale.length)];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
        osc.connect(g);
        g.connect(this.ambientGain);
        osc.start(now);
        osc.stop(now + 4.5);
      };
      this.ambientTimer = global.setInterval(playAmbientNote, 4800);
    }

    _tone(type, f1, f2, dur, vol, delay = 0) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f1), now);
      if (f2 !== f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _noise(dur, vol, filterFreq = 900, filterType = 'bandpass', delay = 0) {
      if (!this.ctx || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    playSpell(spellId) {
      this.init();
      switch (spellId) {
        case 'lumen':
          this._tone('triangle', 760, 1180, 0.14, 0.22);
          this._tone('sine', 420, 660, 0.12, 0.14);
          break;
        case 'ignis':
          this._noise(0.26, 0.34, 420, 'lowpass');
          this._tone('sawtooth', 240, 95, 0.24, 0.22);
          break;
        case 'glacius':
          this._tone('sine', 1320, 880, 0.16, 0.2);
          this._tone('triangle', 1760, 2200, 0.11, 0.12, 0.03);
          break;
        case 'ventus':
          this._noise(0.28, 0.35, 1100, 'bandpass');
          this._tone('sine', 300, 640, 0.22, 0.15);
          break;
        case 'fulgur':
          this._tone('sawtooth', 920, 220, 0.16, 0.2);
          this._noise(0.14, 0.28, 2200, 'highpass');
          this._tone('square', 1420, 480, 0.1, 0.12, 0.04);
          break;
        case 'umbra':
          this._tone('sine', 460, 190, 0.18, 0.2);
          this._tone('triangle', 680, 310, 0.14, 0.14, 0.03);
          break;
        case 'solaris':
          this._tone('triangle', 523.25, 1046.5, 0.35, 0.25);
          this._tone('sine', 659.25, 1318.5, 0.38, 0.2, 0.05);
          this._noise(0.32, 0.22, 700, 'lowpass', 0.08);
          break;
        case 'eclipsis':
          this._tone('sawtooth', 140, 52, 0.48, 0.28);
          this._tone('sine', 440, 110, 0.44, 0.22, 0.04);
          this._noise(0.4, 0.25, 320, 'lowpass', 0.06);
          break;
        default:
          this._tone('triangle', 520, 740, 0.14, 0.18);
      }
    }

    playRoll() {
      this.init();
      this._noise(0.18, 0.22, 720, 'bandpass');
      this._tone('sine', 220, 120, 0.15, 0.12);
    }

    playShieldRaise() {
      this.init();
      this._tone('triangle', 380, 560, 0.12, 0.16);
    }

    playParry() {
      this.init();
      // Iconic crisp resonant metallic bell for perfect Soulslike parry
      this._tone('sine', 1174.66, 1174.66, 0.45, 0.32);
      this._tone('triangle', 1760.0, 1740.0, 0.38, 0.22, 0.015);
      this._tone('sine', 587.33, 587.33, 0.5, 0.2);
    }

    playBlock() {
      this.init();
      this._tone('triangle', 260, 160, 0.13, 0.22);
      this._noise(0.1, 0.2, 600, 'lowpass');
    }

    playHit(heavy = false) {
      this.init();
      const now = performance.now();
      if (!heavy && now - this._lastHitAt < 45) return;
      this._lastHitAt = now;
      this._tone('sawtooth', heavy ? 140 : 210, 62, heavy ? 0.2 : 0.12, heavy ? 0.26 : 0.16);
      this._noise(heavy ? 0.18 : 0.09, heavy ? 0.26 : 0.14, 520, 'lowpass');
    }

    playPlayerHurt() {
      this.init();
      this._tone('sawtooth', 165, 72, 0.24, 0.28);
      this._noise(0.18, 0.24, 380, 'lowpass');
    }

    playEnemyDie() {
      this.init();
      this._tone('triangle', 340, 110, 0.26, 0.18);
      this._tone('sine', 520, 260, 0.22, 0.12, 0.05);
    }

    playHeal() {
      this.init();
      this._tone('sine', 440, 659.25, 0.22, 0.22);
      this._tone('triangle', 659.25, 880, 0.28, 0.2, 0.08);
    }

    playBrazier() {
      this.init();
      this._noise(0.55, 0.25, 380, 'lowpass');
      this._tone('sine', 220, 330, 0.65, 0.22);
      this._tone('triangle', 440, 659.25, 0.7, 0.18, 0.1);
      this._tone('sine', 880, 880, 0.8, 0.14, 0.22);
    }

    playSecret() {
      this.init();
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        this._tone('triangle', n, n, 0.36, 0.2, idx * 0.075);
      });
    }

    playLever() {
      this.init();
      this._tone('square', 180, 110, 0.12, 0.18);
      this._tone('triangle', 260, 390, 0.16, 0.16, 0.1);
    }

    playChest() {
      this.init();
      [392, 493.88, 587.33, 783.99].forEach((n, idx) => {
        this._tone('triangle', n, n, 0.3, 0.2, idx * 0.07);
      });
    }

    playUiClick() {
      this.init();
      this._tone('sine', 620, 740, 0.06, 0.12);
    }

    playTechUnlock() {
      this.init();
      [293.66, 369.99, 440, 587.33, 739.99].forEach((n, idx) => {
        this._tone('triangle', n, n, 0.42, 0.22, idx * 0.09);
      });
    }

    playTurnAdvance() {
      this.init();
      this._tone('sine', 330, 330, 0.45, 0.2);
      this._tone('triangle', 495, 495, 0.55, 0.18, 0.15);
      this._tone('sine', 660, 660, 0.65, 0.2, 0.3);
    }

    playBossVictory() {
      this.init();
      const chord = [293.66, 440, 587.33, 739.99, 880, 1174.66];
      chord.forEach((n, idx) => {
        this._tone('triangle', n, n, 0.9, 0.22, idx * 0.1);
      });
    }

    playDeath() {
      this.init();
      this._tone('sawtooth', 146.83, 73.42, 0.85, 0.26);
      this._tone('sine', 110, 55, 1.0, 0.28, 0.12);
    }
  }

  A.Audio = new AudioEngine();
})(window);
