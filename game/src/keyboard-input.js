// Keyboard driving plus mouse-friendly menu hooks. Held keys are
// polled each frame; one-shot actions queue up for the race loop.
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    window.addEventListener('keydown', (event) => {
      const code = event.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(code);
      this.held.add(code);
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  down(...codes) { return codes.some((c) => this.held.has(c)); }
  tapped(...codes) { return codes.some((c) => this.pressed.has(c)); }
  endFrame() { this.pressed.clear(); }

  // The player's driving intent this frame, each axis in [-1, 1].
  drive() {
    return {
      throttle: (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0),
      steer: (this.down('KeyA', 'ArrowLeft') ? 1 : 0) - (this.down('KeyD', 'ArrowRight') ? 1 : 0),
      drift: this.down('ShiftLeft', 'ShiftRight', 'Space'),
      item: this.tapped('KeyE', 'KeyF'),
      respawn: this.tapped('KeyR'),
    };
  }
}
