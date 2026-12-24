import * as THREE from 'three';
import { ink, paint } from '../core/ink.js';
import { P } from '../core/palette.js';

export function starPath(x, cx, cy, r1, r2, n, seed = 1, sy = 1) {
  x.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, j = 0.85 + 0.3 * Math.abs(Math.sin(i * 12.9 * seed));
    const r = i % 2 ? r2 : r1 * j;
    x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy);
  }
  x.closePath();
}

// Efek suara manga: katakana besar, terjemahan kecil di bawahnya seperti komik terjemahan.
const KANA = { 'POW!': 'ドカッ', 'BAM!': 'バンッ', 'DUK!': 'ドンッ', 'BRAK!': 'ガシャ', 'SPLAT!': 'ベチャ', 'TIN TIN!': 'プップー', 'GOOOL!': 'ゴール', 'TADAA!': 'ジャーン', 'WARNA!': 'ドーン' };

const V = new THREE.Vector3();

export class FX {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera; this.tex = new Map(); this.live = []; this.boards = [];
    this.plane = new THREE.PlaneGeometry(1, 1);
    const n = this.max = 160;
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), ink({ unlit: true, colored: true }), n);
    this.puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), ink({ color: P.white }), 40);
    for (const m of [this.bits, this.puffs]) {
      m.frustumCulled = false; m.count = m.instanceMatrix.count;
      const z = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < m.count; i++) m.setMatrixAt(i, z);
      scene.add(m);
    }
    const cols = [P.coral, P.sun, P.teal, P.white, P.lilac].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) this.bits.setColorAt(i, cols[i % 5]);
    this.bp = Array.from({ length: n }, () => ({ life: 0 })); this.pp = Array.from({ length: 40 }, () => ({ life: 0 }));
    this.bi = 0; this.pi = 0; this.o = new THREE.Object3D();
  }
  // Papan yang selalu menghadap kamera.
  board(tex, w, h, { lock = false, colored = false } = {}) {
    const m = new THREE.Mesh(this.plane, ink({ map: tex, unlit: true, alphaTest: 0.5, side: THREE.DoubleSide, colored }));
    m.scale.set(w, h, 1); m.userData.lock = lock;
    this.scene.add(m); this.boards.push(m);
    return m;
  }
  word(text, color) {
    const key = text + color;
    if (!this.tex.has(key)) this.tex.set(key, paint(512, 384, (x, w, h) => {
      const kana = KANA[text];
      if (kana) {
        // huruf miring yang membesar ke kanan, tinta tebal, garis putih di luar
        const n = kana.length, fit = 470 / n; let cx = 24 + fit / 2;
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        const each = (fn) => { cx = 24 + fit / 2; [...kana].forEach((ch, i) => { x.save(); x.translate(cx, 178 - i * 9 + (i % 2) * 16); x.rotate(-0.1 + (i % 2) * 0.13); x.font = `${Math.min(210, fit * 1.16) * (0.9 + (i / n) * 0.22)}px "Dela Gothic One"`; fn(ch); x.restore(); cx += fit; }); };
        each((ch) => { x.lineWidth = 50; x.strokeStyle = P.ink; x.strokeText(ch, 0, 0); });
        each((ch) => { x.lineWidth = 34; x.strokeStyle = P.white; x.strokeText(ch, 0, 0); });
        each((ch) => { x.lineWidth = 13; x.strokeStyle = P.ink; x.strokeText(ch, 0, 0); x.fillStyle = color; x.fillText(ch, 0, 0); });
        x.font = '58px Bangers'; x.lineWidth = 16; x.strokeStyle = P.white; x.strokeText(text, w / 2, 336); x.fillStyle = P.ink; x.fillText(text, w / 2, 336);
        return;
      }
      const s = text.length;
      starPath(x, w / 2, h / 2, 236, 160, 13, s, 0.78);
      x.fillStyle = P.ink; x.fill(); x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = P.ink; x.stroke();
      starPath(x, w / 2, h / 2, 226, 156, 13, s, 0.78); x.fillStyle = P.white; x.fill();
      starPath(x, w / 2, h / 2, 196, 134, 13, s, 0.78); x.fillStyle = color; x.fill();
      x.translate(w / 2, h / 2 + 8); x.rotate(-0.12);
      x.font = `${Math.min(150, 620 / s)}px Bangers`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 26; x.strokeText(text, 0, 0); x.fillStyle = P.white; x.fillText(text, 0, 0);
    }));
    return this.tex.get(key);
  }
  boom(text, pos, color = P.coral, size = 2.6, life = 0.62) {
    const m = this.board(this.word(text, color), 1, 1, { colored: true });
    m.position.copy(pos); m.renderOrder = 5;
    this.live.push({ m, t: 0, size, life, rot: (Math.random() - 0.5) * 0.5 });
  }
  dust(pos, n = 5, spread = 1.6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, p = this.pp[this.pi++ % 40];
      Object.assign(p, { life: 1, x: pos.x, y: pos.y + 0.15, z: pos.z, vx: Math.cos(a) * spread, vy: 0.6 + Math.random(), vz: Math.sin(a) * spread, s: 0.5 + Math.random() * 0.7 });
    }
  }
  confetti(pos, n = 40, power = 7) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, r = Math.random() * power * 0.6, p = this.bp[this.bi++ % this.max];
      Object.assign(p, { life: 1, x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * r, vy: power * (0.6 + Math.random() * 0.7), vz: Math.sin(a) * r, s: 0.6 + Math.random() });
    }
  }
  update(dt, t) {
    for (const l of this.live) {
      l.t += dt;
      // muncul dalam 3 pose, seperti frame animasi tangan
      const k = l.t < 0.05 ? 0.45 : l.t < 0.1 ? 1.25 : l.t < l.life ? 1 + Math.floor(l.t * 12) % 2 * 0.04 : 0;
      l.m.scale.set(l.size * 1.33 * k, l.size * k, 1); l.m.position.y += dt * 0.8; l.m.userData.rz = l.rot;
      if (!k) { this.scene.remove(l.m); l.m.material.dispose(); this.boards.splice(this.boards.indexOf(l.m), 1); l.dead = true; }
    }
    this.live = this.live.filter((l) => !l.dead);
    for (const b of this.boards) {
      if (b.userData.lock) { V.copy(this.camera.position).sub(b.position); b.rotation.set(0, Math.atan2(V.x, V.z), 0); }
      else { b.quaternion.copy(this.camera.quaternion); if (b.userData.rz) b.rotateZ(b.userData.rz); }
    }
    const o = this.o;
    this.bp.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt * 0.55; p.vy -= 14 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
      o.position.set(p.x, p.y, p.z); o.rotation.set(t * 7 + i, t * 5 + i, i); o.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 3) : 0);
      o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); this.bits.instanceMatrix.needsUpdate = true;
    });
    this.pp.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt * 2.4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      o.position.set(p.x, p.y, p.z); o.rotation.set(0, 0, 0); o.scale.setScalar(p.life > 0 ? p.s * Math.sin(p.life * 3.14) : 0);
      o.updateMatrix(); this.puffs.setMatrixAt(i, o.matrix); this.puffs.instanceMatrix.needsUpdate = true;
    });
  }
}
