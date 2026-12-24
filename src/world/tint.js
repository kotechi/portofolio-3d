import { shared } from '../core/ink.js';
import { panels } from './layout.js';

// Mencatat panel mana yang sudah dijelajahi dan menjalankan gelombang warnanya.
const KEY = 'panel-berwarna', FULL = 400, REACH = 64;

export class Tint {
  constructor({ calm }) {
    this.calm = calm; this.done = new Set(); this.live = []; this.total = panels.length;
    let saved = []; try { saved = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { /* penyimpanan diblokir: mulai dari awal */ }
    panels.forEach((p, i) => { if (saved.includes?.(p.id)) { this.done.add(p.id); shared.uZone.value[i].z = FULL; } });
    shared.uAll.value = this.part;
  }
  get part() { return this.done.size / this.total; }
  has(id) { return this.done.has(id); }
  save() { try { localStorage.setItem(KEY, JSON.stringify([...this.done])); } catch { /* tidak apa-apa */ } }
  // Mengembalikan true hanya saat panel ini baru pertama kali diwarnai.
  paint(id, x, z) {
    if (this.done.has(id)) return false;
    const i = panels.findIndex((p) => p.id === id), v = shared.uZone.value[i];
    this.done.add(id); this.save(); v.set(x, z, this.calm ? FULL : 0);
    if (!this.calm) this.live.push({ v, t: 0 });
    return true;
  }
  reset() { this.done.clear(); this.live = []; shared.uZone.value.forEach((v) => { v.z = -1; }); this.save(); }
  update(dt) {
    for (const l of this.live) { l.t += dt / 2.1; l.v.z = l.t >= 1 ? FULL : 3 + REACH * l.t ** 1.6; }
    this.live = this.live.filter((l) => l.t < 1);
    const d = this.part - shared.uAll.value; shared.uAll.value += this.calm || Math.abs(d) < 0.002 ? d : d * (1 - Math.exp(-dt * 1.6));
  }
}
