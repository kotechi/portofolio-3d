import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { ink } from '../core/ink.js';
import { P } from '../core/palette.js';

const HOOD = P.coral, HAIR = '#2a1748', PANTS = '#33408f';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Hero {
  constructor({ scene, phys, fx, sound }) {
    Object.assign(this, { phys, fx, sound });
    this.pos = new THREE.Vector3(0, 0, 8); this.vel = new THREE.Vector3(); this.yaw = Math.PI;
    this.grounded = true; this.coyote = 0; this.buffer = 0; this.phase = 0; this.poseT = 0; this.blink = 2; this.stepAcc = 0; this.squash = 0;
    this.build(); scene.add(this.root);
  }
  build() {
    const material = ink({ vertexColors: true, colored: true }); // satu-satunya yang berwarna di dunia hitam putih
    const g = this.root = new THREE.Group(); const body = this.body = new THREE.Group(); g.add(body);
    const part = (kit, parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); o.add(kit.mesh({ material })); parent.add(o); return o; };
    const torso = new Kit()
      .cap(0.3, 0.3, HOOD, 0, 0.32, 0).cyl(0.33, 0.36, 0.14, '#d93a4c', 0, 0.06, 0)
      .ring(0.24, 0.1, HOOD, 0, 0.62, -0.05, Math.PI / 2 - 0.2)
      .box(0.05, 0.3, 0.04, P.white, -0.09, 0.42, 0.29, 0.1).box(0.05, 0.24, 0.04, P.white, 0.09, 0.45, 0.29, 0.1)
      .rbox(0.46, 0.5, 0.24, 0.08, P.sun, 0, 0.36, -0.36).rbox(0.32, 0.2, 0.1, 0.04, P.orange, 0, 0.26, -0.49);
    this.torso = part(torso, body, 0, 0.52, 0);
    const head = new Kit()
      .ball(0.45, P.skin, 0, 0.4, 0, 1, 0.94, 0.95)
      .ball(0.1, P.skin, -0.44, 0.36, 0).ball(0.1, P.skin, 0.44, 0.36, 0)
      .add(new THREE.SphereGeometry(0.49, 22, 12, 0, Math.PI * 2, 0, 1.5), HAIR, 0, 0.44, -0.04, -0.34, 0, 0, 1, 1, 1)
      .cyl(0, 0.17, 0.42, HAIR, 0.18, 0.86, 0.22, 1.0, 0, -0.5, 8).cyl(0, 0.18, 0.46, HAIR, -0.04, 0.9, 0.2, 0.9, 0, 0.1, 8)
      .cyl(0, 0.16, 0.4, HAIR, -0.24, 0.84, 0.16, 0.9, 0, 0.7, 8).cyl(0, 0.17, 0.4, HAIR, 0.05, 0.9, -0.22, -0.9, 0, 0, 8)
      .ring(0.5, 0.05, P.teal, 0, 0.42, 0, 0, 0, 0, Math.PI)
      .cyl(0.17, 0.17, 0.13, P.teal, -0.5, 0.4, 0, 0, 0, Math.PI / 2).cyl(0.17, 0.17, 0.13, P.teal, 0.5, 0.4, 0, 0, 0, Math.PI / 2)
      .ball(0.07, P.pink, -0.27, 0.25, 0.35, 1, 0.6, 0.4).ball(0.07, P.pink, 0.27, 0.25, 0.35, 1, 0.6, 0.4)
      .cap(0.022, 0.13, P.ink, -0.17, 0.57, 0.41, 0, 0, 1.75).cap(0.022, 0.13, P.ink, 0.17, 0.57, 0.41, 0, 0, 1.4)
      .cap(0.02, 0.1, P.ink, 0.02, 0.2, 0.425, 0, 0, 1.7);
    this.head = part(head, body, 0, 1.18, 0);
    const eyes = new Kit();
    for (const s of [-1, 1]) eyes.ball(0.085, P.ink, s * 0.165, 0, 0, 0.85, 1.35, 0.35).ball(0.03, P.white, s * 0.165 + 0.025, 0.045, 0.03, 1, 1, 0.4);
    this.eyes = part(eyes, this.head, 0, 0.4, 0.42);
    const arm = () => new Kit().cap(0.105, 0.26, HOOD, 0, -0.17, 0).ball(0.115, P.skin, 0, -0.41, 0);
    this.aL = part(arm(), this.torso, -0.36, 0.52, 0); this.aR = part(arm(), this.torso, 0.36, 0.52, 0);
    const leg = () => new Kit().cap(0.13, 0.2, PANTS, 0, -0.17, 0).rbox(0.25, 0.17, 0.42, 0.07, P.white, 0, -0.44, 0.06).box(0.26, 0.05, 0.43, P.teal, 0, -0.5, 0.06);
    this.lL = part(leg(), body, -0.16, 0.53, 0); this.lR = part(leg(), body, 0.16, 0.53, 0);
    const cape = new Kit();
    for (let i = 0; i < 4; i++) cape.poly([[-0.34 - i * 0.07, 0], [0.34 + i * 0.07, 0], [0.41 + i * 0.07, -0.3], [-0.41 - i * 0.07, -0.3]], 0.04, i % 2 ? '#ffd766' : P.sun, 0, -i * 0.3, -0.05 * i * i, 0.05 + i * 0.1);
    this.cape = part(cape, this.torso, 0, 0.66, -0.52); this.cape.visible = false;
  }
  teleport(x, z, yaw = Math.PI) { this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.falling = false; }
  update(dt, t, input, camYaw) {
    const { pos, vel } = this;
    const len = Math.min(1, Math.hypot(input.x, input.y)), max = input.run ? 12.5 : 7.6;
    this.boost = input.run && len > 0.3;
    const a = Math.atan2(input.x, input.y) + camYaw;
    const tx = len > 0.08 ? Math.sin(a) * max * len : 0, tz = len > 0.08 ? Math.cos(a) * max * len : 0;
    const k = 1 - Math.exp(-dt * (this.grounded ? 11 : 4.5));
    vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;
    if (len > 0.08) this.yaw += wrap(a - this.yaw) * (1 - Math.exp(-dt * 13));
    this.coyote = this.grounded ? 0.1 : this.coyote - dt;
    this.buffer = input.hit('Space') ? 0.13 : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      vel.y = 11.4; this.grounded = false; this.coyote = this.buffer = 0; this.squash = -0.22;
      this.sound.play('jump'); this.fx.dust(pos, 5);
    }
    if (this.grounded) this.spare = !!this.canDouble;
    if (input.hit('Space') && !this.grounded && this.coyote <= 0 && this.spare) {
      this.spare = false; this.buffer = 0; vel.y = 10.8; this.squash = -0.2; this.sound.play('jump'); this.fx.confetti(pos, 8, 3);
    }
    vel.y -= (vel.y < 0 || !(input.keys.has('Space') || input.hold) ? 34 : 24) * dt;
    vel.y = Math.max(vel.y, -28);
    pos.x += vel.x * dt; pos.y += vel.y * dt; pos.z += vel.z * dt;
    const r = this.phys.resolve(pos, 0.42, 1.95, vel.y);
    if (r.bump && vel.y > 0) { vel.y = -3; pos.y = r.bump.y - 1.95; r.bump.onBump?.(); }
    const was = this.grounded;
    if (pos.y <= r.ground && vel.y <= 0) {
      const hit = -vel.y;
      pos.y = r.ground; vel.y = 0; this.grounded = true;
      if (!was && hit > 6) { this.squash = 0.26; this.sound.play('land'); this.fx.dust(pos, 7, 2.4); r.floor?.onLand?.(); }
    } else if (pos.y > r.ground + 0.02) this.grounded = false;
    if (pos.y < -2 && !this.falling) { this.falling = true; this.sound.play('fall'); }
    this.pose(dt, t);
  }
  // Badan bergerak mulus, tetapi pose berganti 12 kali per detik seperti animasi "on twos".
  pose(dt, t) {
    const { vel, root } = this, sp = Math.hypot(vel.x, vel.z);
    this.phase += dt * (3 + sp * 1.25); this.stepAcc += sp * dt;
    if (this.grounded && this.stepAcc > (this.boost ? 2.6 : 1.9)) { this.stepAcc = 0; this.sound.play('step'); if (this.boost) this.fx.dust(this.pos, 2, 0.8); }
    root.position.copy(this.pos); root.rotation.y = this.yaw;
    this.squash += -this.squash * Math.min(1, dt * 11);
    root.scale.set(1 + this.squash * 0.5, 1 - this.squash, 1 + this.squash * 0.5);
    this.poseT += dt; if (this.poseT < 1 / 12) return; this.poseT = 0;
    const run = Math.min(1, sp / 7), s = Math.sin(this.phase), b = this.body, amp = this.boost ? 1.25 : 0.95;
    if (this.grounded) {
      this.lL.rotation.x = s * amp * run; this.lR.rotation.x = -s * amp * run;
      this.aL.rotation.set(-s * amp * run, 0, -0.18 - (1 - run) * 0.05 * Math.sin(t * 2)); this.aR.rotation.set(s * amp * run, 0, 0.18 + (1 - run) * 0.05 * Math.sin(t * 2));
      b.position.y = Math.abs(Math.cos(this.phase)) * 0.12 * run + Math.sin(t * 2.4) * 0.012; b.rotation.x = 0.2 * run * (this.boost ? 1.5 : 1);
      this.head.rotation.set(-0.12 * run, Math.sin(t * 0.7) * 0.25 * (1 - run), Math.sin(t * 1.1) * 0.05);
    } else {
      const up = vel.y > 0;
      this.lL.rotation.x = up ? -0.9 : -0.35; this.lR.rotation.x = up ? 0.7 : 0.35;
      this.aL.rotation.set(up ? -2.8 : -0.6, 0, up ? -0.2 : -1.2); this.aR.rotation.set(up ? 0.5 : -0.6, 0, up ? 0.3 : 1.2);
      b.rotation.x = up ? 0.12 : -0.05;
    }
    this.cape.rotation.x = 0.12 + Math.min(1.1, sp * 0.09) + (this.grounded ? 0 : -vel.y * 0.04) + Math.sin(t * 9) * 0.06 * (0.3 + run);
    this.blink -= 1 / 12; this.eyes.scale.y = this.blink < 0.09 ? 0.12 : 1; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3;
  }
}
