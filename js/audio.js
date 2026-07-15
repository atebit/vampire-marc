/* Web of Night — tiny WebAudio synth engine (no audio assets needed) */
(function () {
  'use strict';

  function SFX() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this._musicTimer = null;
    this._step = 0;
  }

  SFX.prototype.ensure = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      return true;
    } catch (e) {
      return false;
    }
  };

  SFX.prototype.setMuted = function (m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.32;
  };

  SFX.prototype.tone = function (opts) {
    if (!this.ctx || this.muted) return;
    var c = this.ctx;
    var t = c.currentTime + (opts.delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq || 440, t);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.freqEnd), t + (opts.dur || 0.1));
    }
    var vol = opts.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + (opts.dur || 0.1));
    osc.connect(g);
    g.connect(opts.music ? this.musicGain : this.master);
    osc.start(t);
    osc.stop(t + (opts.dur || 0.1) + 0.05);
  };

  SFX.prototype.noise = function (opts) {
    if (!this.ctx || this.muted) return;
    var c = this.ctx;
    var t = c.currentTime + (opts.delay || 0);
    var dur = opts.dur || 0.1;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource();
    src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = opts.filter || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 1200, t);
    if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(10, opts.freqEnd), t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(opts.vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  };

  // ---- game sounds ----
  SFX.prototype.shoot = function () {
    this.tone({ type: 'triangle', freq: 880, freqEnd: 220, dur: 0.08, vol: 0.10 });
  };
  SFX.prototype.hit = function () {
    this.noise({ freq: 2200, freqEnd: 300, dur: 0.05, vol: 0.10 });
  };
  SFX.prototype.squish = function () {
    this.noise({ freq: 900, freqEnd: 120, dur: 0.12, vol: 0.14 });
    this.tone({ type: 'sine', freq: 300, freqEnd: 60, dur: 0.12, vol: 0.10 });
  };
  SFX.prototype.gem = function () {
    this.tone({ type: 'sine', freq: 780, freqEnd: 1320, dur: 0.09, vol: 0.08 });
  };
  SFX.prototype.hurt = function () {
    this.tone({ type: 'square', freq: 160, freqEnd: 60, dur: 0.18, vol: 0.18 });
    this.noise({ freq: 500, freqEnd: 90, dur: 0.15, vol: 0.10 });
  };
  SFX.prototype.levelup = function () {
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      this.tone({ type: 'triangle', freq: notes[i], dur: 0.16, vol: 0.14, delay: i * 0.07 });
    }
  };
  SFX.prototype.pickup = function () {
    this.tone({ type: 'sine', freq: 440, freqEnd: 880, dur: 0.2, vol: 0.14 });
  };
  SFX.prototype.trap = function () {
    this.noise({ freq: 3000, freqEnd: 800, dur: 0.15, vol: 0.06, filter: 'highpass' });
  };
  SFX.prototype.roar = function () {
    this.tone({ type: 'sawtooth', freq: 70, freqEnd: 220, dur: 0.7, vol: 0.22 });
    this.tone({ type: 'sawtooth', freq: 75, freqEnd: 110, dur: 0.9, vol: 0.16, delay: 0.15 });
    this.noise({ freq: 400, freqEnd: 2000, dur: 0.6, vol: 0.10 });
  };
  SFX.prototype.victory = function () {
    var notes = [523, 659, 784, 1047, 784, 1047, 1319];
    for (var i = 0; i < notes.length; i++) {
      this.tone({ type: 'triangle', freq: notes[i], dur: 0.22, vol: 0.16, delay: i * 0.12 });
    }
  };
  SFX.prototype.gameover = function () {
    var notes = [392, 370, 349, 262];
    for (var i = 0; i < notes.length; i++) {
      this.tone({ type: 'sawtooth', freq: notes[i], dur: 0.3, vol: 0.12, delay: i * 0.18 });
    }
  };

  // ---- music: brooding minor arpeggio loop ----
  var BASS = [110, 110, 87.3, 98];             // A2 A2 F2 G2, one per bar
  var ARP = [220, 261.6, 329.6, 261.6];        // A3 C4 E4 C4
  SFX.prototype.startMusic = function () {
    if (this._musicTimer || !this.ctx) return;
    var self = this;
    this._step = 0;
    this._musicTimer = setInterval(function () {
      if (!self.ctx || self.muted) { self._step++; return; }
      var bar = Math.floor(self._step / 8) % 4;
      var beat = self._step % 8;
      if (beat === 0) {
        self.tone({ type: 'sine', freq: BASS[bar], dur: 1.6, vol: 0.5, attack: 0.02, music: true });
        self.tone({ type: 'triangle', freq: BASS[bar] * 2, dur: 1.2, vol: 0.12, attack: 0.02, music: true });
      }
      if (beat % 2 === 0) {
        var n = ARP[(beat / 2) % 4];
        if (bar === 2) n *= 87.3 / 110 * 1.5;
        if (bar === 3) n *= 98 / 110;
        self.tone({ type: 'triangle', freq: n, dur: 0.22, vol: 0.20, music: true });
      }
    }, 250);
  };
  SFX.prototype.stopMusic = function () {
    if (this._musicTimer) { clearInterval(this._musicTimer); this._musicTimer = null; }
  };

  window.SFX = new SFX();
})();
