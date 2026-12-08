(() => {
  'use strict';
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


  window.Bayline.StadiumSound = StadiumSound;
})();
