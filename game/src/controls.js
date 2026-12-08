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

  window.Bayline.Controls = Controls;
})();
