import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export const PAGE = { x0: -42, x1: 42, z0: -50, z1: 46 };
export const onPage = (x, z) => x > PAGE.x0 && x < PAGE.x1 && z > PAGE.z0 && z < PAGE.z1;

// Dua lapis: tabrakan pemain dihitung sendiri (stabil dan responsif),
// benda yang bisa ditendang memakai cannon-es.
export class Physics {
  constructor() {
    const w = this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -26, 0) });
    w.allowSleep = true;
    w.broadphase = new CANNON.NaiveBroadphase(); // SAP melewatkan pasangan kinematik; benda di sini sedikit
    w.defaultContactMaterial.friction = 0.45;
    w.defaultContactMaterial.restitution = 0.25;
    this.statics = []; this.props = [];
    this._static(new CANNON.Box(new CANNON.Vec3((PAGE.x1 - PAGE.x0) / 2, 1, (PAGE.z1 - PAGE.z0) / 2)), 0, -1, (PAGE.z0 + PAGE.z1) / 2);
    this.pusher = new CANNON.Body({ type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.75), allowSleep: false });
    w.addBody(this.pusher);
  }
  _static(shape, x, y, z, rot = 0) {
    const b = new CANNON.Body({ mass: 0, shape, position: new CANNON.Vec3(x, y, z) });
    b.quaternion.setFromEuler(0, rot, 0);
    this.world.addBody(b);
    return b;
  }
  box(x, z, w, d, h, { y = 0, rot = 0, onBump, onLand } = {}) {
    const s = { x, z, hx: w / 2, hz: d / 2, h, y, c: Math.cos(rot), s: Math.sin(rot), R: Math.hypot(w, d) / 2, onBump, onLand };
    this.statics.push(s);
    this._static(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), x, y + h / 2, z, rot);
    return s;
  }
  circle(x, z, r, h, o = {}) {
    const s = { x, z, r, h, y: o.y ?? 0, R: r, onLand: o.onLand };
    this.statics.push(s);
    this._static(new CANNON.Cylinder(r, r, h, 10), x, s.y + h / 2, z);
    return s;
  }
  prop(mesh, { half, radius, mass = 1, onHit, damp = 0.25 }) {
    const shape = radius ? new CANNON.Sphere(radius) : new CANNON.Box(new CANNON.Vec3(...half));
    const b = new CANNON.Body({ mass, shape, linearDamping: damp, angularDamping: 0.3 });
    b.position.copy(mesh.position); b.quaternion.copy(mesh.quaternion);
    b.allowSleep = true; b.sleepSpeedLimit = 0.35; b.sleepTimeLimit = 0.6; b.sleep();
    const p = { mesh, b, home: { p: mesh.position.clone(), q: mesh.quaternion.clone() }, moved: 0 };
    if (onHit) b.addEventListener('collide', (e) => {
      if (e.body === this.pusher) { b.wakeUp(); onHit(p, Math.abs(e.contact.getImpactVelocityAlongNormal())); }
    });
    this.world.addBody(b); this.props.push(p);
    return p;
  }
  reset(p) {
    p.b.position.copy(p.home.p); p.b.quaternion.copy(p.home.q);
    p.b.velocity.setZero(); p.b.angularVelocity.setZero(); p.b.sleep(); p.moved = 0;
  }
  step(dt, hero) {
    const k = this.pusher;
    k.velocity.set((hero.pos.x - k.position.x) / dt, (hero.pos.y + 0.75 - k.position.y) / dt, (hero.pos.z - k.position.z) / dt);
    if (k.velocity.length() > 60) { k.position.set(hero.pos.x, hero.pos.y + 0.75, hero.pos.z); k.velocity.setZero(); }
    if (Math.hypot(hero.vel.x, hero.vel.z) > 0.5 || !hero.grounded)
      for (const p of this.props) if (p.b.sleepState === 2 && p.b.position.distanceTo(k.position) < 3.2) p.b.wakeUp();
    this.world.step(1 / 60, dt, 3);
    for (const p of this.props) {
      if (p.b.sleepState !== 2 || p.dirty) {
        p.mesh.position.copy(p.b.position); p.mesh.quaternion.copy(p.b.quaternion);
      }
      if (p.b.position.y < -14) this.reset(p), p.mesh.position.copy(p.b.position), p.mesh.quaternion.copy(p.b.quaternion);
      // benda yang berantakan kembali ke tempatnya saat pemain sudah jauh
      const away = p.mesh.position.distanceTo(p.home.p) > 0.5 || p.mesh.quaternion.angleTo(p.home.q) > 0.3;
      p.moved = away && p.home.p.distanceTo(hero.pos) > 16 ? p.moved + dt : 0;
      if (p.moved > 6) { this.reset(p); p.mesh.position.copy(p.b.position); p.mesh.quaternion.copy(p.b.quaternion); }
    }
  }
  // Geser pemain keluar dari benda padat, kembalikan tinggi pijakan.
  resolve(p, r, H, vy) {
    let ground = onPage(p.x, p.z) ? 0 : -Infinity, bump = null, floor = null;
    for (const s of this.statics) {
      const dx = p.x - s.x, dz = p.z - s.z;
      if (dx * dx + dz * dz > (s.R + r + 0.3) ** 2) continue;
      let over, nx = 0, nz = 0, pen = 0;
      if (s.r) {
        const d = Math.hypot(dx, dz) || 1e-4;
        over = d < s.r + r * 0.4;
        if (d < s.r + r) { pen = s.r + r - d; nx = dx / d; nz = dz / d; }
      } else {
        const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
        over = Math.abs(lx) < s.hx + r * 0.4 && Math.abs(lz) < s.hz + r * 0.4;
        const cx = THREE.MathUtils.clamp(lx, -s.hx, s.hx), cz = THREE.MathUtils.clamp(lz, -s.hz, s.hz);
        let ox = lx - cx, oz = lz - cz; const d = Math.hypot(ox, oz);
        if (d > 1e-5) { if (d < r) { pen = r - d; ox /= d; oz /= d; } }
        else if (s.hx - Math.abs(lx) < s.hz - Math.abs(lz)) { pen = s.hx - Math.abs(lx) + r; ox = Math.sign(lx) || 1; oz = 0; }
        else { pen = s.hz - Math.abs(lz) + r; ox = 0; oz = Math.sign(lz) || 1; }
        nx = ox * s.c + oz * s.s; nz = -ox * s.s + oz * s.c;
      }
      const top = s.y + s.h;
      if (p.y >= top - 0.42) { if (over && top > ground) { ground = top; floor = s; } continue; }
      if (p.y + H <= s.y + 0.02) continue;
      if (over && vy > 0 && p.y + H < s.y + 0.7) { bump = s; continue; }
      if (pen > 0) { p.x += nx * pen; p.z += nz * pen; }
    }
    return { ground, bump, floor };
  }
  // Seberapa jauh kamera boleh mundur sebelum menembus bangunan.
  clearDistance(from, dir, max) {
    for (let t = 1.2; t < max; t += 0.4) {
      const x = from.x + dir.x * t, y = from.y + dir.y * t, z = from.z + dir.z * t;
      for (const s of this.statics) {
        if (y > s.y + s.h + 0.2 || y < s.y - 0.2 || s.h < 2.4) continue;
        const dx = x - s.x, dz = z - s.z;
        if (s.r ? Math.hypot(dx, dz) < s.r + 0.3
          : Math.abs(dx * s.c - dz * s.s) < s.hx + 0.3 && Math.abs(dx * s.s + dz * s.c) < s.hz + 0.3) return Math.max(1.6, t - 0.5);
      }
    }
    return max;
  }
}
