// Keyboard + mouse input. Keys are tracked as a set; one-shot presses queue.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressedQueue = [];
    this.mouse = { x: 0, y: 0, down: false, clicked: null };
    window.addEventListener('keydown', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressedQueue.push(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.delete(k);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / r.width * 1280;
      this.mouse.y = (e.clientY - r.top) / r.height * 720;
    });
    canvas.addEventListener('mousedown', () => {
      this.mouse.down = true;
      this.mouse.clicked = { x: this.mouse.x, y: this.mouse.y };
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }
  down(...ks) { return ks.some((k) => this.keys.has(k)); }
  consumePressed() { const q = this.pressedQueue; this.pressedQueue = []; return q; }
  consumeClick() { const c = this.mouse.clicked; this.mouse.clicked = null; return c; }
  // Flight controls sampled each frame. Mouse drag also steers gently.
  flightControls() {
    let pitch = 0, roll = 0, throttleDelta = 0;
    if (this.down('ArrowUp')) pitch -= 1;      // push nose down
    if (this.down('ArrowDown')) pitch += 1;    // pull nose up
    if (this.down('ArrowLeft', 'a')) roll -= 1;
    if (this.down('ArrowRight', 'd')) roll += 1;
    if (this.down('w', 'Shift')) throttleDelta += 1;
    if (this.down('s', 'Control')) throttleDelta -= 1;
    if (this.mouse.down) {
      roll += Math.max(-1, Math.min(1, (this.mouse.x - 640) / 340));
      pitch += Math.max(-1, Math.min(1, (this.mouse.y - 360) / 260));
    }
    return { pitch, roll, throttleDelta, brake: this.down(' ') };
  }
}
export const KEY_HELP = [
  ['W / S', 'throttle up / down'], ['↑ ↓', 'nose down / up'], ['← → or A D', 'bank left / right'],
  ['F', 'flaps'], ['G', 'gear'], ['C', 'camera cockpit/chase/tower'], ['I', 'de-ice boots'],
  ['H', 'carb heat'], ['P', 'trim assist (autopilot)'], ['Y / N', 'divert / push on'],
  ['M', 'mute'], ['Esc', 'back / pause'], ['Enter', 'confirm / take off'], ['Mouse drag', 'steer'],
];
