(() => {
  'use strict';
  const { vector } = window.Bayline;
  const KEYS = new Set(['Enter', 'Space', 'KeyX', 'KeyC', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);

  class Controls {
    constructor(canvas, stadium, actions) {
      this.held = new Set();
      this.pointerMode = false;
      this.pointer = null;
      this.pointerShot = false;
      this.actions = actions;
      window.addEventListener('keydown', event => this.key(event, true));
      window.addEventListener('keyup', event => this.key(event, false));
      window.addEventListener('blur', () => this.clear());
      canvas.addEventListener('pointermove', event => { this.pointer = stadium.toField(event.clientX, event.clientY); });
      canvas.addEventListener('pointerleave', () => {
        if (!this.pointerShot) this.pointer = null;
      });
      canvas.addEventListener('contextmenu', event => event.preventDefault());
      canvas.addEventListener('pointerdown', event => {
        event.preventDefault();
        this.pointer = stadium.toField(event.clientX, event.clientY);
        if (event.button === 0) {
          this.pointerShot = true;
          canvas.setPointerCapture(event.pointerId);
          this.actions.charge();
        } else if (event.button === 2) this.actions.pass(this.pointer);
      });
      canvas.addEventListener('pointerup', event => {
        if (event.button !== 0 || !this.pointerShot) return;
        this.pointer = stadium.toField(event.clientX, event.clientY);
        this.pointerShot = false;
        this.actions.shoot(this.pointer);
      });
      canvas.addEventListener('pointercancel', () => this.clear());
    }

    key(event, down) {
      const { code } = event;
      if (!KEYS.has(code) || (down && event.target instanceof HTMLButtonElement && (code === 'Space' || code === 'Enter'))) return;
      event.preventDefault();
      if (down) {
        if (this.held.has(code)) return;
        this.held.add(code);
        if (code === 'Enter') this.actions.start();
        if (code === 'Space') this.actions.pass();
        if (code === 'KeyX') this.actions.charge();
        if (code === 'KeyC') this.actions.switchPlayer();
      } else {
        const pressed = this.held.delete(code);
        if (pressed && code === 'KeyX') this.actions.shoot();
      }
    }

    clear() {
      this.held.clear();
      this.pointer = null;
      this.pointerShot = false;
      this.actions.cancel();
    }

    sample(player) {
      const isHeld = (...keys) => keys.some(key => this.held.has(key));
      const x = Number(isHeld('ArrowRight', 'KeyD')) - Number(isHeld('ArrowLeft', 'KeyA'));
      const y = Number(isHeld('ArrowDown', 'KeyS')) - Number(isHeld('ArrowUp', 'KeyW'));
      let direction = vector(x, y);
      if (!x && !y && this.pointerMode && this.pointer && !this.pointerShot) {
        const dx = this.pointer.x - player.x;
        const dy = this.pointer.y - player.y;
        if (Math.hypot(dx, dy) > 2.1) direction = vector(dx, dy);
      }
      return { direction, sprint: isHeld('ShiftLeft', 'ShiftRight') };
    }
  }

  class StadiumSound {
    constructor() {
      this.enabled = true;
      this.context = null;
    }

    unlock() {
      if (!this.enabled) return;
      try {
        this.context ??= new AudioContext();
        if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      } catch { this.enabled = false; }
    }

    tone(start, end, duration, volume, type = 'sine', delay = 0) {
      const audio = this.context;
      const at = audio.currentTime + delay;
      const voice = audio.createOscillator();
      const gain = audio.createGain();
      voice.type = type;
      voice.frequency.setValueAtTime(start, at);
      voice.frequency.exponentialRampToValueAtTime(end, at + duration);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + .021);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      voice.connect(gain).connect(audio.destination);
      voice.start(at);
      voice.stop(at + duration + .016);
    }

    roar(duration, volume) {
      const audio = this.context;
      const at = audio.currentTime;
      const sound = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
      const samples = sound.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < samples.length; i++) {
        previous = previous * .78 + (Math.random() * 2 - 1) * .22;
        samples[i] = previous * (.8 + .2 * Math.sin(i * .0012));
      }
      const noise = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      noise.buffer = sound;
      filter.type = 'bandpass';
      filter.frequency.value = 570;
      filter.Q.value = .6;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + .14);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      noise.connect(filter).connect(gain).connect(audio.destination);
      noise.start(at);
    }

    event(event) {
      if (!this.enabled || !this.context || this.context.state !== 'running') return;
      if (event === 'PASS') this.tone(151, 55, .13, .11, 'triangle');
      if (event === 'BOARD') this.tone(125, 44, .1, .065, 'triangle');
      if (event === 'SHOT' || event === 'TACKLE') this.tone(185, 43, .2, .14, 'triangle');
      if (event === 'SAVE') this.tone(190, 85, .13, .07);
      if (event === 'WHISTLE' || event === 'FULL TIME') {
        this.tone(2220, 1930, .28, .07);
        if (event === 'FULL TIME') this.tone(2240, 1710, .45, .075, 'sine', .31);
      }
      if (event === 'GOAL') {
        this.roar(2.9, .65);
        for (const [index, note] of [196, 262, 330, 392].entries()) this.tone(note, note * 1.01, .75, .087, 'triangle', index * .105);
      }
    }
  }

  Object.assign(window.Bayline, { Controls, StadiumSound });
})();
