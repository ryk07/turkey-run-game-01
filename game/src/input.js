// Keyboard, mouse and touch input. The game reads a fresh snapshot of
// pressed / just-pressed keys each frame; the canvas click is a jump.
import { KEYS } from './config.js';

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.pointerDown = false;
    this.pointerPressed = false;
    this.pointerX = 0;
    this.pointerY = 0;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (KEYS.jump.includes(event.code) || event.code === 'Space') event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => { this.held.clear(); });

    canvas.addEventListener('pointerdown', (event) => {
      this.pointerDown = true;
      this.pointerPressed = true;
      const rect = canvas.getBoundingClientRect();
      this.pointerX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.pointerY = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    window.addEventListener('pointerup', () => { this.pointerDown = false; });
  }

  /** True while any of the codes in the list is held down. */
  anyHeld(codes) {
    return codes.some((code) => this.held.has(code));
  }

  /** True only on the frame the key was first pressed. */
  anyPressed(codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  /** True only on the frame the pointer went down (a jump / a click). */
  click() {
    return this.pointerPressed;
  }

  /** Clear the one-frame pressed flags; called at the end of each frame. */
  endFrame() {
    this.pressed.clear();
    this.pointerPressed = false;
  }
}
