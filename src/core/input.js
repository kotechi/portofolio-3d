// Keyboard, mouse, dan sentuhan jadi satu keadaan yang sama.
export class Input {
  constructor(canvas, stick, knob) {
    this.keys = new Set(); this.x = 0; this.y = 0; this.look = { x: 0, y: 0 }; this.zoom = 0; this.pressed = new Set();
    this.enabled = false; this.stick = { x: 0, y: 0, id: null };
    const map = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft', Enter: 'KeyE' };
    addEventListener('keydown', (e) => {
      if (!this.enabled || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.('button, a, input') && (e.code === 'Enter' || e.code === 'Space')) return;
      const k = map[e.code] ?? e.code;
      if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space'].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    addEventListener('keyup', (e) => this.keys.delete(map[e.code] ?? e.code));
    addEventListener('blur', () => this.keys.clear());
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { if (drag === null) { drag = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; canvas.setPointerCapture(e.pointerId); } });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== drag) return;
      this.look.x += e.clientX - this.lx; this.look.y += e.clientY - this.ly; this.lx = e.clientX; this.ly = e.clientY;
    });
    const end = (e) => { if (e.pointerId === drag) drag = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.zoom += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    const s = this.stick;
    const mv = (e) => {
      const b = stick.getBoundingClientRect(), R = b.width / 2;
      let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R; const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      s.x = x; s.y = y; knob.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
    };
    stick.addEventListener('pointerdown', (e) => { s.id = e.pointerId; stick.setPointerCapture(e.pointerId); mv(e); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === s.id) mv(e); });
    const off = () => { s.id = null; s.x = s.y = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerup', off); stick.addEventListener('pointercancel', off);
  }
  press(k) { this.pressed.add(k); }
  hit(k) { return this.enabled && this.pressed.has(k); }
  poll() {
    const k = this.keys, on = this.enabled;
    this.x = on ? (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.stick.x : 0;
    this.y = on ? (k.has('KeyS') ? 1 : 0) - (k.has('KeyW') ? 1 : 0) + this.stick.y : 0;
    this.run = on && (k.has('ShiftLeft') || Math.hypot(this.stick.x, this.stick.y) > 0.92);
  }
  flush() { this.pressed.clear(); this.look.x = this.look.y = 0; this.zoom = 0; }
}
