// Keyboard and mouse input. The drone follows the mouse's x, the arrow keys
// (or A/D) steer it, Space or a click dashes, Enter starts, R restarts,
// P pauses and M mutes. A dash press is queued so a fast tap is never lost.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = null;
    this.mouseDown = false;
    this.dashQueued = false;
    this.pressed = new Set(); // keys pressed since last consume
    this.onKey = (event) => {
      const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(k);
        this.pressed.add(k);
        if (k === ' ' || k === 'Spacebar') this.dashQueued = true;
      }
    };
    this.onKeyUp = (event) => {
      const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(k);
    };
    this.onMouse = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const scale = this.canvas.width / rect.width;
      this.mouseX = (event.clientX - rect.left) * scale;
    };
    this.onMouseDown = (event) => {
      this.mouseDown = true;
      this.onMouse(event);
      this.dashQueued = true;
    };
    this.onMouseUp = () => {
      this.mouseDown = false;
    };
    this.onBlur = () => {
      this.keys.clear();
      this.mouseDown = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('mousemove', this.onMouse);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  // Steering: -1 left, +1 right, 0 still. Mouse overrides keys when it moves.
  axis() {
    let a = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) a -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) a += 1;
    return a;
  }

  consumeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  endFrame() {
    this.pressed.clear();
  }
}
