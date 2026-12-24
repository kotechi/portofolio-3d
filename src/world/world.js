import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { ink, paint, shared, mangaGLSL } from '../core/ink.js';
import { P } from '../core/palette.js';
import { PAGE } from '../core/physics.js';
import { panels } from './layout.js';
import { starPath } from './fx.js';
import { drawArt } from '../ui/art.js';
import { profile, projects, skills, certificates } from '../data/content.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

/* ---------- langit ---------- */
function sky(scene) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uDot: shared.uDot, uAll: shared.uAll, uT: { value: 0 }, a: { value: new THREE.Color('#fff0c4') }, b: { value: new THREE.Color('#8fe0d2') }, c: { value: new THREE.Color('#2fb3b8') }, s: { value: new THREE.Color(P.coral) }, y: { value: new THREE.Color('#ffd98a') } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      layout(location = 1) out highp vec4 gInfo;
      varying vec3 vD; uniform float uDot, uT, uAll; uniform vec3 a, b, c, s, y;
      ${mangaGLSL}
      float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }
      float dot2(float k){ vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / (uDot * 1.7); float r = clamp(k, 0.0, 1.0) * 0.78;
        return step(0.02, k) * (1.0 - smoothstep(r - 0.07, r + 0.07, length(fract(g) - 0.5))); }
      void main(){
        vec3 d = normalize(vD); float h = d.y;
        vec2 q = vec2(atan(d.x, -d.z), h - 0.17); float r = length(q);
        vec3 col = a;
        float ray = smoothstep(0.24, 0.26, abs(fract(atan(q.y, q.x) / 6.2832 * 22.0 + uT * 0.02) - 0.5));
        col = mix(col, y, ray * step(r, 1.25) * step(dot2(1.15 - r), 2.0) * dot2(1.5 - r * 1.25));
        col = mix(col, b, dot2(smoothstep(0.16, 0.5, h)));
        col = mix(col, c, dot2(smoothstep(0.42, 1.0, h)));
        col = mix(col, b, dot2(smoothstep(0.0, -0.35, h)));
        col = mix(col, c, dot2(smoothstep(-0.3, -0.85, h)));
        col = mix(col, s, 1.0 - smoothstep(0.238, 0.241, r));
        // versi manga: garis fokus dari matahari kosong, warna merembes dari matahari seiring panel terbuka
        float hue = dot2(uAll * 2.4 - r * 0.42);
        if (uAll > 0.99) hue = 1.0;
        if (hue < 1.0) {
          vec2 hp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
          float tn = screentone(hp, smoothstep(0.3, 0.95, h) * 0.3 + smoothstep(0.0, -0.8, h) * 0.1, 0.8 / uDot);
          float an = atan(q.y, q.x) / 6.2832 * 230.0, id = floor(an), f = abs(fract(an) - 0.5), wd = min((r - 0.29 - h1(id) * 0.3) * 0.5, 0.13) * smoothstep(1.7, 1.1, r);
          float ln = step(0.42, h1(id + 40.0)) * step(-0.1, h) * step(0.004, wd) * (1.0 - smoothstep(wd - 0.04, wd + 0.04, f));
          float rim = 1.0 - smoothstep(0.0012, 0.0024, abs(r - 0.24));
          col = mix(mix(BW_PAPER, BW_INK, max(rim, step(0.24, r) * max(tn, ln))), col, hue);
        }
        gl_FragColor = vec4(sqrt(col), hue); gInfo = vec4(0.5, 0.5, 0.0, 400.0);
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), m);
  o.renderOrder = -10; o.frustumCulled = false; scene.add(o);
  return (cam, t) => { o.position.copy(cam.position); m.uniforms.uT.value = t; };
}

function backdrop(scene) {
  const k = new Kit();
  const ridge = (pts, c, z, y) => k.poly([[-330, -70], [-250, -14], [-200, -3], ...pts, [200, -2], [255, -12], [330, -70]], 1, c, 0, y, z);
  // Gunung Salak: puncak kembar di belakang halaman
  ridge([[-150, 2], [-118, 9], [-92, 5], [-62, 17], [-44, 29], [-34, 26], [-20, 40], [-9, 34], [2, 37], [20, 21], [42, 13], [66, 18], [94, 7], [122, 11], [150, 3]], '#7c5bc4', -150, -12);
  ridge([[-150, 6], [-112, 3], [-84, 12], [-58, 8], [-30, 15], [-4, 7], [24, 14], [50, 6], [80, 15], [110, 5], [150, 9]], '#4f9fa8', -128, -14);
  ridge([[-150, 0], [-100, 6], [-70, 2], [-40, 7], [-10, 2], [30, 6], [60, 1], [95, 7], [150, 2]], P.leaf, -108, -16);
  scene.add(k.mesh({ cast: false, receive: false, material: ink({ vertexColors: true, far: true }) }));
  const c = new Kit(); for (const [r, x, y] of [[3.4, 0, 0], [2.6, 3.4, -0.4], [2.3, -3.4, -0.6], [1.7, 6, -1], [1.6, -5.8, -1.1]]) c.ball(r, P.white, x, y, 0, 1, 0.8, 0.6);
  const g = c.geometry(), m = ink({ vertexColors: true, far: true }), list = [];
  const put = [[-70, 24, -90, 2], [58, 32, -100, 2.4], [92, 16, -60, 1.8], [-98, 12, -30, 2], [-64, -10, 10, 2.2], [66, -12, 20, 2.4], [30, -16, -70, 2.6], [-36, -14, -72, 2.4], [80, 8, 60, 1.8], [-82, 4, 66, 2], [0, -16, 72, 2.8], [44, -20, 66, 2], [-34, 17, 100, 2.6], [36, 24, 112, 3.2], [4, 13, 124, 2.2]];
  for (const [x, y, z, s] of put) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); list.push(o); }
  return (cam, t) => list.forEach((o, i) => { o.position.x = put[i][0] + Math.sin(t * 0.05 + i * 2) * 6; o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); });
}

/* ---------- halaman ---------- */
function page(scene) {
  const w = PAGE.x1 - PAGE.x0, d = PAGE.z1 - PAGE.z0, cz = (PAGE.z0 + PAGE.z1) / 2, k = new Kit();
  k.box(w, 0.5, d, P.paper, 0, -0.33, cz);
  for (let i = 0; i < 6; i++) k.box(w, 0.42, d, i % 2 ? '#f3dfb4' : '#ffeec6', Math.sin(i * 2.4) * 0.8, -0.85 - i * 0.5, cz + Math.cos(i * 1.7) * 0.7, 0, Math.sin(i * 3.1) * 0.012);
  const flat = (pts, c, y) => {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    k.add(new THREE.ShapeGeometry(s), c, 0, y, 0, -PI / 2);
  };
  for (const p of panels) {
    const c = p.pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    // bingkai tinta tebal, lalu isi panel berpola
    flat(p.pts.map(([x, z]) => [x + Math.sign(x - c[0]) * 0.42, z + Math.sign(z - c[1]) * 0.42]), P.ink, -0.05);
    const s = new THREE.Shape(p.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), ink({ color: p.color, pattern: p.pattern, patternColor: p.pc, patternScale: p.ps, patternOrigin: p.id === 'title' ? [0, 2] : [0, 0] }));
    m.rotation.x = -PI / 2; m.receiveShadow = true; scene.add(m);
  }
  k.text(`${profile.handle.toUpperCase()}  #01`, 1.1, 0.02, P.ink, -30, -0.06, 45, -PI / 2);
  k.text('1', 1.1, 0.02, P.ink, 39.6, -0.06, 45, -PI / 2);
  scene.add(k.mesh());
}

/* ---------- panel sampul: huruf yang bisa ditabrak ---------- */
function title({ scene, phys, fx, sound, emit }) {
  const str = profile.letters.toUpperCase().slice(0, 8), n = str.length, wide = (ch) => { const g = new Kit().text(ch, 1, 1, P.ink, 0, 0, 0).geometry(); g.computeBoundingBox(); return g.boundingBox.max.x - g.boundingBox.min.x; };
  const ws = [...str].map((ch) => (ch === " " ? 0.5 : wide(ch))), total = ws.reduce((a, b) => a + b + 0.1, -0.1), size = Math.min(3.1, 22.5 / total); let left = (-total * size) / 2;
  const col = [P.coral, P.white, P.teal, P.violet];
  [...str].forEach((ch, i) => {
    const cx = left + (ws[i] * size) / 2; left += (ws[i] + 0.1) * size;
    if (ch === ' ') return;
    const k = new Kit().text(ch, size, 1, col[i % 4], 0, 0, 0), g = k.geometry(); g.computeBoundingBox();
    const b = g.boundingBox, hy = (b.max.y - b.min.y) / 2; g.translate(0, -(b.max.y + b.min.y) / 2, 0);
    const m = new THREE.Mesh(g, ink({ vertexColors: true })); m.castShadow = m.receiveShadow = true;
    const a = i - (n - 1) / 2; m.position.set(cx, hy + 0.01, -7.2);
    scene.add(m); let last = 0;
    phys.prop(m, { half: [Math.max(0.5, (b.max.x - b.min.x) / 2), hy, 0.5], mass: 2.2, onHit: (p, v) => {
      if (v > 1) emit('touch', m.position);
      if (v > 3 && performance.now() - last > 700) { last = performance.now(); fx.boom(['POW!', 'BAM!', 'DUK!'][i % 3], m.position.clone().add(V(0, 1.6, 0.8)), P.coral); sound.play('pow'); }
    } });
  });
}

/* ---------- arcade ---------- */
function arcade(ctx) {
  const { scene, phys, kit, use, tick, sound } = ctx;
  // gedung
  kit.box(44, 11, 1.4, P.violet, -14, 5.5, -45.6).box(46, 1, 2.2, P.ink, -14, 11.2, -45.4);
  for (let i = 0; i < 22; i++) kit.box(2, 0.35, 3, i % 2 ? P.white : P.coral, -35 + i * 2, 7.3, -43.6, 0.45);
  kit.box(19, 4.3, 0.8, P.ink, -14, 13.6, -45.2).box(18, 3.4, 0.9, P.coral, -14, 13.6, -45.1).text('ARCADE', 2.5, 0.8, P.white, -14, 12.4, -44.4);
  for (let i = 0; i < 5; i++) kit.box(5.4, 3.6, 0.3, '#ffe08a', -30 + i * 8, 3.6, -44.8).box(0.25, 3.6, 0.4, P.ink, -30 + i * 8, 3.6, -44.7).box(5.4, 0.25, 0.4, P.ink, -30 + i * 8, 3.6, -44.7);
  phys.box(-14, -45.4, 46, 2.4, 12);
  const bulbs = new Kit(); for (let i = 0; i < 20; i++) bulbs.ball(0.24, i % 2 ? P.sun : P.white, -22.6 + i * 0.905, 15.55, -44.6);
  const bm = bulbs.mesh({ cast: false, material: ink({ vertexColors: true, unlit: true }) }); scene.add(bm);

  const screens = [], span = 7.6, x0 = -14 - ((projects.length - 1) * span) / 2;
  projects.forEach((p, i) => {
    const x = x0 + i * span, a = i - (projects.length - 1) / 2, z = -37.5 + Math.abs(a) * 1.1, ry = -a * 0.1;
    kit.at(x, 0, z, ry, (k) => {
      const side = [[-1.1, 0], [1.25, 0], [1.25, 1.5], [1.5, 1.75], [1.5, 2.05], [0.62, 2.3], [0.3, 4.1], [0.95, 4.5], [0.95, 5.3], [-1.1, 5.3]];
      k.poly(side, 0.24, p.color, 1.5, 0, 0, 0, -PI / 2).poly(side, 0.24, p.color, -1.26, 0, 0, 0, -PI / 2);
      k.box(2.55, 5.1, 1.7, P.ink, 0, 2.6, -0.24).box(2.55, 1.6, 0.4, '#3d2a86', 0, 0.8, 0.98).box(2.55, 0.18, 1.1, P.gray, 0, 2.06, 1.0, 0.1);
      k.cyl(0.06, 0.06, 0.4, P.ink, -0.75, 2.35, 1.05).ball(0.16, P.coral, -0.75, 2.6, 1.05);
      k.cyl(0.13, 0.13, 0.12, P.sun, 0.25, 2.2, 1.12, 0.1).cyl(0.13, 0.13, 0.12, P.teal, 0.62, 2.2, 1.0, 0.1).cyl(0.13, 0.13, 0.12, P.coral, 0.95, 2.2, 1.15, 0.1);
      k.box(0.5, 0.7, 0.06, P.gray, -0.5, 0.95, 1.2).box(0.5, 0.7, 0.06, P.gray, 0.5, 0.95, 1.2).box(0.07, 0.26, 0.05, P.sun, -0.5, 1, 1.25).box(0.07, 0.26, 0.05, P.sun, 0.5, 1, 1.25);
    });
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const tex = paint(320, 240, (c) => drawArt(p.art, c, i * 1.7));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.72), ink({ map: tex, unlit: true })); scr.position.set(0, 3.2, 0.68); scr.rotation.x = -0.17; g.add(scr);
    const mq = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.78), ink({ unlit: true, map: paint(512, 160, (c, w, h) => {
      c.fillStyle = P.sun; c.fillRect(0, 0, w, h); c.fillStyle = P.orange; for (let j = 0; j < 9; j++) { c.beginPath(); c.moveTo(j * 64, 0); c.lineTo(j * 64 + 32, 0); c.lineTo(j * 64 - 10, h); c.lineTo(j * 64 - 42, h); c.fill(); }
      const s = p.title.toUpperCase(); c.font = `${Math.min(104, 940 / s.length)}px Bangers`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 18; c.strokeStyle = P.ink; c.strokeText(s, w / 2, h / 2 + 6); c.fillStyle = P.white; c.fillText(s, w / 2, h / 2 + 6);
    }) })); mq.position.set(0, 4.9, 0.97); g.add(mq);
    screens.push({ tex, art: p.art, x, z, o: i * 1.7 });
    phys.box(x, z, 3, 2.6, 5.3, { rot: ry });
    use({ id: p.id, x: x + Math.sin(ry) * 2.6, z: z + Math.cos(ry) * 2.6, r: 2.6, y: 6.6, label: `Lihat ${p.title}`, action: { type: 'project', index: i },
      focus: { pos: V(x + Math.sin(ry) * 6, 3.7, z + Math.cos(ry) * 6), look: V(x, 3.2, z) } });
  });
  // bangku dan panah lantai
  for (const x of [-30, -20.5, -8, 2]) { kit.cyl(0.6, 0.6, 0.25, P.coral, x, 1.1, -27).cyl(0.1, 0.1, 1, P.gray, x, 0.5, -27).cyl(0.45, 0.5, 0.1, P.gray, x, 0.05, -27); phys.circle(x, -27, 0.6, 1.2); }
  let acc = 0;
  tick((dt, t, hero) => {
    bm.position.y = Math.floor(t * 3) % 2 * 0.06;
    acc += dt; if (acc < 1 / 10 || hero.pos.z > 4) return; acc = 0;
    let near = null, best = 1e9;
    for (const s of screens) { const d = Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z); if (d < best) { best = d; near = s; } }
    // layar terdekat selalu hidup, sisanya bergantian
    const other = screens[Math.floor(t * 10) % screens.length];
    for (const s of new Set([near, other])) { drawArt(s.art, s.tex.userData.ctx, t + s.o); s.tex.needsUpdate = true; }
  });
}

/* ---------- kisah asal: kamar ---------- */
function origin(ctx) {
  const { scene, phys, kit: k, use, tick } = ctx;
  k.box(0.6, 8, 24, '#ffd9b0', -38.2, 4, 0.5).box(0.9, 0.7, 24.4, P.ink, -38.2, 8.2, 0.5); phys.box(-38.2, 0.5, 0.8, 24, 8.4);
  // jendela dengan hujan
  k.box(0.3, 4, 5, P.white, -37.8, 4.7, -5).box(0.32, 3.4, 4.4, P.rain, -37.75, 4.7, -5).box(0.4, 3.4, 0.25, P.white, -37.7, 4.7, -5).box(0.4, 0.25, 4.4, P.white, -37.7, 4.7, -5);
  // karpet, meja, komputer CRT
  k.cyl(5.2, 5.2, 0.06, P.violet, -31.5, 0.03, 0, 0, 0, 0, 40).cyl(4.4, 4.4, 0.08, P.lilac, -31.5, 0.04, 0, 0, 0, 0, 40);
  k.at(-34.8, 0, 0, PI / 2, (d) => {
    d.box(6, 0.3, 2.4, P.wood, 0, 2, 0).box(0.3, 2, 2.1, '#8f4d2a', -2.7, 1, 0).box(1.7, 1.9, 2.1, '#8f4d2a', 1.95, 0.95, 0).box(1.4, 0.7, 0.1, P.wood, 1.95, 1.45, 1.05).box(1.4, 0.7, 0.1, P.wood, 1.95, 0.55, 1.05);
    d.rbox(2.3, 1.9, 1.5, 0.15, '#efe3c8', -0.4, 3.3, -0.2).box(1.1, 0.25, 0.9, '#d8c9a6', -0.4, 2.27, -0.2).box(2, 0.14, 0.7, '#efe3c8', -0.4, 2.2, 0.8).box(1.8, 0.06, 0.5, P.gray, -0.4, 2.29, 0.8);
    d.rbox(0.9, 1.5, 1.3, 0.08, '#efe3c8', 1.7, 2.9, -0.1).box(0.5, 0.08, 0.05, P.ink, 1.7, 3.3, 0.56).cyl(0.28, 0.24, 0.55, P.coral, -2.2, 2.42, 0.4).ring(0.17, 0.05, P.coral, -2.5, 2.44, 0.4);
  });
  phys.box(-34.8, 0, 2.4, 6, 3.9);
  const code = paint(256, 192, () => {});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.4), ink({ map: code, unlit: true })); scr.position.set(-34.24, 3.32, 0.4); scr.rotation.y = PI / 2; scene.add(scr);
  k.cyl(0.9, 0.8, 0.3, P.teal, -31.3, 1.25, 0.6).cyl(0.12, 0.12, 1.1, P.gray, -31.3, 0.6, 0.6).cyl(0.8, 0.8, 0.12, P.gray, -31.3, 0.08, 0.6).rbox(0.25, 1.6, 1.6, 0.1, P.teal, -30.4, 2.2, 0.6); phys.circle(-31.2, 0.6, 0.9, 1.4);
  // rak buku
  k.at(-36.6, 0, 8.4, PI / 2, (d) => {
    d.box(5, 6, 1.5, '#8f4d2a', 0, 3, 0); const c = [P.coral, P.teal, P.sun, P.violet, P.white, P.leaf, P.rain];
    for (let r = 0; r < 3; r++) { d.box(4.5, 1.55, 0.3, '#4d2a1d', 0, 1.2 + r * 1.85, 0.65); for (let i = 0; i < 10; i++) { const h = 0.95 + ((i * 7 + r * 3) % 4) * 0.13; d.box(0.36, h, 0.7, c[(i * 3 + r * 2) % 7], -1.95 + i * 0.43, 0.45 + r * 1.85 + h / 2, 0.7, 0, 0, (i * 5 + r) % 7 === 0 ? 0.12 : 0); } }
  }); phys.box(-36.6, 8.4, 1.8, 5, 6);
  // papan sertifikat
  k.box(0.3, 4.4, 5.2, P.wood, -21, 3.2, -9.6, 0, -PI / 2 + 0.25).cyl(0.13, 0.13, 3, P.ink, -23, 1.2, -9.1).cyl(0.13, 0.13, 3, P.ink, -19, 1.2, -10.1);
  const bt = paint(640, 512, (c, w, h) => {
    c.fillStyle = '#e8a05f'; c.fillRect(0, 0, w, h); c.fillStyle = '#d98b48'; for (let i = 0; i < 300; i++) c.fillRect((i * 97) % w, (i * 53) % h, 5, 5);
    certificates.slice(0, 3).forEach((s, i) => {
      c.save(); c.translate(170 + (i % 2) * 300, 140 + Math.floor(i / 2) * 230); c.rotate([-0.06, 0.05, 0.03][i]); c.fillStyle = P.white; c.fillRect(-130, -92, 260, 184); c.lineWidth = 7; c.strokeStyle = P.ink; c.strokeRect(-130, -92, 260, 184);
      c.fillStyle = [P.coral, P.teal, P.violet][i]; c.fillRect(-126, -88, 252, 34); c.fillStyle = P.ink; c.fillRect(-96, -30, 190, 12); c.fillRect(-96, -6, 130, 10); c.fillRect(-96, 14, 150, 10); starPath(c, 88, 54, 30, 20, 9); c.fillStyle = P.sun; c.fill(); c.lineWidth = 5; c.stroke(); c.restore();
    });
    c.save(); c.translate(478, 376); c.rotate(-0.08); c.font = '62px Bangers'; c.textAlign = 'center'; c.fillStyle = P.ink; c.fillText('LEVEL UP!', 0, 10); c.restore();
  });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4), ink({ map: bt })); bd.position.set(-20.95, 3.2, -9.42); bd.rotation.y = 0.25; bd.translateZ(0.0); scene.add(bd);
  phys.box(-21, -9.6, 5.2, 0.7, 5.4, { rot: 0.25 });
  // bola, tas, robot mainan
  k.at(-27, 0, 9.6, 2.6, (d) => d.rbox(1, 1, 0.8, 0.1, P.sun, 0, 1.2, 0).rbox(0.8, 0.7, 0.7, 0.1, P.teal, 0, 2.1, 0).ball(0.1, P.ink, -0.18, 2.15, 0.36).ball(0.1, P.ink, 0.18, 2.15, 0.36).cyl(0.04, 0.04, 0.4, P.ink, 0, 2.6, 0).ball(0.1, P.coral, 0, 2.85, 0).rbox(0.3, 0.7, 0.3, 0.05, P.teal, -0.3, 0.35, 0).rbox(0.3, 0.7, 0.3, 0.05, P.teal, 0.3, 0.35, 0).rbox(0.24, 0.8, 0.24, 0.05, P.coral, -0.7, 1.2, 0.1, -0.4).rbox(0.24, 0.8, 0.24, 0.05, P.coral, 0.7, 1.35, 0, 2.6));
  phys.circle(-27, 9.6, 0.8, 2.4);
  use({ id: 'origin', x: -31, z: -1.6, r: 3.2, y: 5.4, label: 'Baca kisah asal', action: { type: 'origin' }, focus: { pos: V(-27.5, 4.4, 2.4), look: V(-34.6, 3, 0) } });
  use({ id: 'cert', x: -20.4, z: -7, r: 2.8, y: 6.4, label: 'Lihat sertifikat', action: { type: 'cert' }, focus: { pos: V(-18.6, 3.8, -1.6), look: V(-21, 3.1, -9.5) } });
  const lines = Array.from({ length: 40 }, (_, i) => [(i * 7) % 4, 3 + ((i * 13) % 9), (i * 5) % 4]); let last = -1;
  tick((dt, t, hero) => {
    const n = Math.floor(t * 5); if (n === last || hero.pos.x > 4) return; last = n;
    const c = code.userData.ctx; c.fillStyle = '#160c38'; c.fillRect(0, 0, 256, 192);
    for (let i = 0; i < 10; i++) { const l = lines[(Math.floor(n / 4) + i) % 40]; c.fillStyle = [P.mint, P.sun, P.pink, P.lilac][l[2]]; c.fillRect(14 + l[0] * 16, 12 + i * 17, (i === 9 ? (n % 4) / 4 : 1) * l[1] * 15, 9); } code.needsUpdate = true;
  });
}

/* ---------- power-up: blok skill ---------- */
function power(ctx) {
  const { scene, phys, kit: k, fx, sound, tick, emit } = ctx;
  k.poly([[-13, 0], [13, 0], [13, 6], [10, 9], [7, 6.5], [3, 11], [-2, 7], [-6, 9.4], [-10, 5.6], [-13, 7.6]], 0.6, '#0b7f86', 38.4, 0, 0.2, 0, -PI / 2);
  k.poly([[-13, 0], [13, 0], [13, 3], [9, 5.4], [5, 3.4], [0, 6.2], [-4, 3.2], [-8, 5.2], [-13, 2.8]], 0.4, P.mint, 37.7, 0, 0.2, 0, -PI / 2); phys.box(38, 0.2, 1.2, 26, 6);
  // pipa
  for (const [x, z, h, c] of [[19.4, -9.5, 1.7, P.leaf], [35, 10, 2.4, P.leaf]]) { k.cyl(1.15, 1.15, h, c, x, h / 2, z).cyl(1.45, 1.45, 0.7, c, x, h, z).cyl(1.05, 1.05, 0.1, P.ink, x, h + 0.33, z); phys.circle(x, z, 1.45, h + 0.35); }
  // tangga awan
  for (const [x, y, z, w] of [[33.6, 1.3, 6, 3], [34.6, 2.8, 1.6, 3], [34.6, 4.4, -3, 3], [33.6, 6, -7.6, 4]]) { k.rbox(w, 0.6, 3, 0.28, P.white, x, y - 0.3, z).rbox(w - 0.7, 0.4, 2.3, 0.18, P.pink, x, y - 0.7, z); phys.box(x, z, w, 3, 0.9, { y: y - 0.9 }); }
  const gc = { Game: P.coral, Web: P.sun, Backend: P.violet, Web3: P.orange, Mobile: P.pink, DevOps: P.rain }, hit = new Set();
  skills.slice(0, 12).forEach((s, i) => {
    const c = gc[s.group] ?? P.sun, x = 20.4 + (i % 3) * 4.6 + (Math.floor(i / 3) % 2) * 0.6, z = -5 + Math.floor(i / 3) * 5, y = 3.15;
    const face = paint(256, 256, (q) => {
      q.fillStyle = c; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(255,255,255,.28)'; q.beginPath(); q.moveTo(0, 0); q.lineTo(256, 0); q.lineTo(0, 256); q.fill();
      q.fillStyle = P.ink; for (const a of [30, 226]) for (const b of [30, 226]) { q.beginPath(); q.arc(a, b, 11, 0, 7); q.fill(); }
      q.font = '150px Bangers'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 26; q.strokeStyle = P.ink; q.strokeText(s.glyph, 128, 138); q.fillStyle = P.white; q.fillText(s.glyph, 128, 138);
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), ink({ map: face })); m.position.set(x, y + 0.85, z); m.castShadow = true; scene.add(m);
    const b = { t: 1 };
    phys.box(x, z, 1.7, 1.7, 1.7, { y, onBump: () => {
      if (b.t < 0.35) return; b.t = 0; const first = !hit.has(i); hit.add(i);
      sound.play('coin'); fx.confetti(m.position.clone().add(V(0, 1.4, 0)), first ? 16 : 6, 5);
      fx.boom(s.glyph + '!', m.position.clone().add(V(0, 2.4, 0)), c, 2);
      emit('skill', { skill: s, count: hit.size, total: Math.min(12, skills.length), color: c, at: m.position });
    } });
    tick((dt, t) => { b.t += dt; m.position.y = y + 0.85 + (b.t < 0.3 ? Math.sin((b.t / 0.3) * PI) * 0.7 : 0) + Math.sin(t * 1.6 + i) * 0.05; m.rotation.y = b.t < 0.5 ? (b.t / 0.5) * PI * 2 : 0; });
  });
}

/* ---------- Bogor ---------- */
function bogor(ctx) {
  const { scene, phys, kit: k, use, tick, sound, fx } = ctx;
  // tugu bilah
  k.box(5.4, 0.7, 5.4, P.white, 27.5, 0.35, -38).box(3.6, 0.7, 3.6, P.gray, 27.5, 1.05, -38).poly([[-1.1, 0], [1.1, 0], [0.75, 9], [-0.75, 9]], 1.5, P.white, 27.5, 1.4, -38.75);
  k.poly([[-0.5, 0], [0.4, 0], [0.9, 1.6], [0.5, 3], [1.1, 4.2], [0.2, 6], [0.1, 4], [-0.5, 2.6], [-0.1, 1.4]], 0.4, P.sun, 27.4, 10.4, -38.2).cyl(0.9, 1.1, 0.5, P.sun, 27.5, 10.5, -38);
  phys.box(27.5, -38, 5.4, 5.4, 0.7); phys.box(27.5, -38, 3.6, 3.6, 1.4); phys.box(27.5, -38, 2, 1.7, 11);
  // jalan dan genangan
  k.box(19, 0.04, 6, '#4b4470', 26.8, 0.03, -27.5); for (let i = 0; i < 6; i++) k.box(1.7, 0.05, 0.3, P.white, 18.6 + i * 3.4, 0.05, -27.5);
  for (const [x, z, r] of [[22, -33, 1.5], [33.5, -21, 1.8], [20.5, -22.5, 1.1]]) k.add(new THREE.CylinderGeometry(r, r, 0.05, 26), P.mint, x, 0.05, z, 0, 0, 0, 1.4, 1, 0.8);
  // pohon
  for (const [x, z, s] of [[36, -43, 1.3], [19.5, -43.5, 1.1], [36.4, -33, 1], [17.6, -36, 0.85], [36.5, -19, 0.8]]) { k.cyl(0.28 * s, 0.4 * s, 2.4 * s, P.wood, x, 1.2 * s, z).ball(1.7 * s, P.leaf, x, 3.4 * s, z).ball(1.2 * s, '#3fbf7c', x + 0.9 * s, 4.4 * s, z + 0.3).ball(1.1 * s, P.leaf, x - 0.9 * s, 4.2 * s, z + 0.5); phys.circle(x, z, 0.5 * s, 4 * s); }
  // angkot hijau
  const a = new Kit().rbox(5.4, 1.7, 2.3, 0.25, P.angkot, 0, 1.3, 0).rbox(4.5, 1.35, 2.1, 0.3, P.angkot, -0.35, 2.5, 0).box(5.42, 0.22, 2.34, P.sun, 0, 1.35, 0);
  for (const s of [-1, 1]) { a.box(1.1, 0.8, 0.06, '#c9f3f0', -1.6, 2.55, s * 1.05).box(1.1, 0.8, 0.06, '#c9f3f0', -0.3, 2.55, s * 1.05).box(0.8, 0.8, 0.06, '#c9f3f0', 0.95, 2.55, s * 1.05); for (const x of [-1.7, 1.75]) a.cyl(0.55, 0.55, 0.35, P.ink, x, 0.55, s * 1.05, PI / 2).cyl(0.26, 0.26, 0.38, P.white, x, 0.55, s * 1.06, PI / 2); a.ball(0.2, P.sun, 2.7, 1.3, s * 0.75, 0.5, 1, 1); }
  a.box(0.08, 0.85, 1.7, '#c9f3f0', 1.86, 2.5, 0, 0, 0, 0.12).box(0.1, 0.4, 1.2, P.white, 2.72, 0.8, 0).box(1.6, 0.34, 0.9, P.white, -0.4, 3.35, 0);
  const ak = a.mesh(); ak.position.set(28, 0, -27.5); scene.add(ak); phys.box(28, -27.5, 5.6, 2.4, 3.3);
  let honk = 9;
  use({ id: 'angkot', x: 28, z: -24.6, r: 3, y: 5, label: 'Klakson angkot', action: { type: 'fn', fn: () => { honk = 0; sound.play('honk'); fx.boom('TIN TIN!', V(30.5, 4.4, -26.5), P.angkot, 2.6); } } });
  // rusa istana
  const deer = (x, z, ry) => { const d = new Kit().rbox(0.8, 0.85, 1.7, 0.3, '#c9783f', 0, 1.35, 0).cap(0.2, 0.7, '#c9783f', 0, 2, 0.85, 0.5).rbox(0.5, 0.5, 0.8, 0.18, '#d98a4e', 0, 2.55, 1.2).ball(0.09, P.ink, 0, 2.55, 1.62).ball(0.06, P.ink, -0.26, 2.68, 1.3).ball(0.06, P.ink, 0.26, 2.68, 1.3).ball(0.15, P.white, 0, 1.6, -0.9);
    for (const s of [-1, 1]) { d.cyl(0.05, 0.07, 0.8, P.wood, s * 0.24, 3.1, 1, -0.2, 0, -s * 0.35, 8).cyl(0.04, 0.05, 0.4, P.wood, s * 0.46, 3.2, 1.05, 0.5, 0, -s * 0.9, 8); for (const q of [-0.6, 0.6]) d.cyl(0.09, 0.07, 1.05, '#a75f2f', s * 0.26, 0.52, q, 0, 0, 0, 8); d.ball(0.07, P.white, s * 0.4, 1.6, 0.2).ball(0.07, P.white, s * 0.4, 1.4, -0.3); }
    const m = d.mesh(); m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m); phys.circle(x, z, 0.75, 2.2); return m; };
  const ds = [deer(33.5, -37.5, -0.6), deer(21, -38.5, 0.9)];
  use({ id: 'deer', x: 33, z: -36, r: 2.8, y: 4.6, label: 'Sapa rusa', action: { type: 'say', who: 'Rusa Bogor', lines: ['Payungmu mana? Di sini hujan terus.', 'Katanya ada 7 bug berkeliaran. Lompati saja, nanti ada hadiahnya.', 'Aku cuma rusa, tapi kode kamu butuh titik koma.'] } });
  // hujan
  const n = ctx.mobile ? 130 : 260, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.9, 0.035), ink({ color: P.white, unlit: true }), n), o = new THREE.Object3D(), dr = [];
  for (let i = 0; i < n; i++) dr.push([16 + ((i * 7.31) % 22), (i * 3.77) % 13, -46 + ((i * 11.17) % 28), 15 + (i % 5) * 2]);
  rain.frustumCulled = false; scene.add(rain);
  // awan hujan di atas panel
  const c = new Kit(); for (const [x, y, z, r] of [[0, 0, 0, 3], [3.6, -0.4, 0.5, 2.4], [-3.6, -0.3, -0.4, 2.5], [6.4, -0.7, 0, 1.7], [-6.4, -0.8, 0.4, 1.8]]) c.ball(r, '#a9a3cf', x, y, z, 1, 0.65, 0.9);
  const cl = c.mesh({ receive: false, cast: false }); cl.position.set(27, 14.5, -33); scene.add(cl);
  tick((dt, t, hero) => {
    for (let i = 0; i < n; i++) { const d = dr[i]; d[1] -= d[3] * dt; if (d[1] < 0) d[1] += 13.5; o.position.set(d[0] - d[1] * 0.08, d[1], d[2]); o.rotation.z = -0.08; o.updateMatrix(); rain.setMatrixAt(i, o.matrix); }
    rain.instanceMatrix.needsUpdate = true; honk += dt; ak.position.y = honk < 0.5 ? Math.abs(Math.sin(honk * 22)) * 0.18 : Math.floor(t * 8) % 2 * 0.02;
    cl.position.x = 27 + Math.sin(t * 0.3) * 1.2; ds.forEach((d, i) => { d.rotation.x = Math.max(0, Math.sin(t * 0.6 + i * 2.5) - 0.75) * 0.5; });
    sound.rain(Math.max(0, 1 - Math.hypot(hero.pos.x - 27, hero.pos.z + 31) / 26));
  });
}

/* ---------- kontak: telepon umum ---------- */
function contact(ctx) {
  const { scene, phys, kit: k, use, tick } = ctx;
  k.at(-20, 0, 36.5, PI, (b) => {
    b.box(3.4, 0.4, 3.2, P.gray, 0, 0.2, 0).box(3.4, 0.9, 3.2, P.rain, 0, 6.3, 0).box(3, 0.3, 2.8, P.white, 0, 6.9, 0).box(2.9, 5.6, 0.2, P.rain, 0, 3.2, -1.3);
    for (const x of [-1.45, 1.45]) for (const z of [-1.3, 1.3]) b.box(0.3, 5.7, 0.3, P.rain, x, 3.1, z); for (const s of [-1, 1]) b.box(0.12, 1.5, 2.6, P.rain, s * 1.45, 1.1, 0).box(0.1, 0.16, 2.6, P.rain, s * 1.45, 4, 0);
    b.rbox(1.3, 1.9, 0.6, 0.1, P.sun, 0, 3.6, -0.95).box(0.8, 0.4, 0.1, P.mint, 0, 4.15, -0.62); for (let i = 0; i < 9; i++) b.box(0.17, 0.14, 0.1, P.ink, -0.24 + (i % 3) * 0.24, 3.6 - Math.floor(i / 3) * 0.22, -0.62);
    b.text('TELEPON', 0.52, 0.12, P.white, 0, 6.08, 1.64);
  });
  phys.box(-20, 36.5, 3.4, 3.2, 7);
  const h = new Kit().cap(0.12, 0.8, P.coral, 0, 0, 0).ball(0.22, P.coral, 0, 0.5, 0.1).ball(0.22, P.coral, 0, -0.5, 0.1).mesh(); h.position.set(-19, 3.7, 35.8); scene.add(h);
  // kotak pos dan bangku taman
  k.rbox(1.6, 2.2, 1.4, 0.3, P.orange, -29, 2.4, 33, 0, 2.6).cyl(0.2, 0.2, 1.4, P.ink, -29, 0.7, 33).box(0.9, 0.14, 0.2, P.ink, -28.65, 2.8, 32.4, 0, 2.6); phys.circle(-29, 33, 0.9, 3.4);
  k.box(4.4, 0.25, 1.3, P.wood, -9.5, 1.05, 34).box(4.4, 1, 0.2, P.wood, -9.5, 1.9, 34.7, 0.15).box(0.25, 1, 1.2, P.ink, -11.2, 0.5, 34).box(0.25, 1, 1.2, P.ink, -7.8, 0.5, 34); phys.box(-9.5, 34.1, 4.4, 1.5, 1.2);
  for (const [x, z] of [[-35.5, 38.5], [-5.5, 39.5], [-35, 23]]) { k.cyl(0.14, 0.2, 5, P.ink, x, 2.5, z).ball(0.55, P.sun, x, 5.3, z).cyl(0.25, 0.6, 0.35, P.ink, x, 5.9, z); phys.circle(x, z, 0.3, 5); }
  use({ id: 'contact', x: -20, z: 33.6, r: 3, y: 8, label: 'Angkat telepon', action: { type: 'contact' }, focus: { pos: V(-22.6, 4.2, 28.6), look: V(-20, 3.6, 36) } });
  tick((dt, t) => { const r = t % 3 < 1.1; h.rotation.z = r ? Math.sin(t * 50) * 0.16 : 0; h.position.y = 3.7 + (r ? 0.08 : 0); });
}

/* ---------- lab bug: peti, bola, gawang ---------- */
function lab(ctx) {
  const { scene, phys, kit: k, fx, sound, tick, emit } = ctx;
  const words = ['NULL', '404', 'BUG', 'TODO', 'FIXME', 'NaN'];
  const mats = words.map((w, i) => ink({ map: paint(256, 256, (q) => { q.fillStyle = [P.sun, P.orange, P.coral][i % 3]; q.fillRect(0, 0, 256, 256); q.lineWidth = 22; q.strokeStyle = '#b5673a'; q.strokeRect(11, 11, 234, 234); q.save(); q.translate(128, 136); q.rotate(-0.12); q.font = `${w.length > 4 ? 88 : 108}px Bangers`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = P.ink; q.fillText(w, 0, 0); q.restore(); }) }));
  const g = new THREE.BoxGeometry(1.6, 1.6, 1.6); let n = 0, last = 0;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
    const m = new THREE.Mesh(g, mats[n++ % 6]); m.position.set(9 + (i - (3 - r) / 2) * 1.68, 0.8 + r * 1.605, 33); m.castShadow = m.receiveShadow = true; scene.add(m);
    phys.prop(m, { half: [0.8, 0.8, 0.8], mass: 0.7, onHit: (p, v) => { if (v > 1) emit('touch', m.position); if (v > 4 && performance.now() - last > 500) { last = performance.now(); fx.boom('BRAK!', m.position.clone().add(V(0, 1.6, 0)), P.orange, 3); sound.play('pow'); } } });
  }
  // gawang
  for (const s of [-1, 1]) { k.cyl(0.16, 0.16, 4, P.white, 27 + s * 4, 2, 38.6); phys.circle(27 + s * 4, 38.6, 0.2, 4); }
  k.cyl(0.16, 0.16, 8.3, P.white, 27, 4, 38.6, 0, 0, PI / 2); for (let i = 0; i < 9; i++) k.box(0.05, 4, 0.05, P.white, 23 + i, 2, 40.6); for (let i = 0; i < 4; i++) k.box(8, 0.05, 0.05, P.white, 27, 0.6 + i, 40.6); phys.box(27, 40.9, 8.4, 0.5, 4);
  const bk = new Kit().ball(0.85, P.white, 0, 0, 0); const ico = new THREE.IcosahedronGeometry(1).attributes.position, seen = new Set();
  for (let i = 0; i < ico.count; i++) { const v = V().fromBufferAttribute(ico, i), key = v.toArray().map((q) => q.toFixed(1)).join(); if (seen.has(key)) continue; seen.add(key); bk.ball(0.29, P.ink, v.x * 0.62, v.y * 0.62, v.z * 0.62); }
  const ball = bk.mesh(); ball.position.set(27, 0.86, 29); scene.add(ball); const bp = phys.prop(ball, { radius: 0.85, mass: 0.45, damp: 0.35, onHit: (p, v) => { if (v > 1) emit('touch', ball.position); } }); let wait = 0;
  tick((dt) => {
    wait -= dt; const p = ball.position;
    if (wait < 0 && p.z > 38.9 && p.z < 41 && Math.abs(p.x - 27) < 4 && p.y < 4) { wait = 3; fx.boom('GOOOL!', V(27, 5.6, 37.5), P.coral, 4.4); fx.confetti(V(27, 3, 37), 50, 9); sound.play('win'); setTimeout(() => phys.reset(bp), 1600); }
  });
  // tanda jalan dan tanjakan
  k.poly([[0, 0], [5, 0], [5, 1.8]], 3, P.sun, 32.5, 0, 24); phys.box(36.2, 25.5, 2.6, 3, 1.75); phys.box(34, 25.5, 1.8, 3, 1.1); phys.box(33.2, 25.5, 1.4, 3, 0.4);
}

/* ---------- bug yang bisa diinjak ---------- */
function bugs(ctx) {
  const { scene, fx, sound, tick, emit, phys } = ctx;
  const mk = (c) => { const k = new Kit().ball(0.5, c, 0, 0.42, 0, 1, 0.72, 1.2).ball(0.3, P.ink, 0, 0.42, 0.55).ball(0.13, P.white, -0.15, 0.58, 0.74).ball(0.13, P.white, 0.15, 0.58, 0.74).ball(0.06, P.ink, -0.14, 0.6, 0.85).ball(0.06, P.ink, 0.14, 0.6, 0.85).box(0.05, 0.05, 1.1, P.ink, 0, 0.77, -0.05).ball(0.11, P.ink, 0.25, 0.68, 0.05).ball(0.11, P.ink, -0.25, 0.68, -0.2);
    for (const s of [-1, 1]) { k.cyl(0.025, 0.025, 0.4, P.ink, s * 0.14, 0.82, 0.66, 0.6, 0, -s * 0.4, 6); for (const z of [-0.3, 0, 0.3]) k.cyl(0.04, 0.04, 0.5, P.ink, s * 0.52, 0.2, z, 0, 0, s * 0.9, 6); } return k.mesh(); };
  const homes = [[-7, 2], [-27, -21], [31, -32], [-24, 5], [33.6, -7.6, 6], [-33, 27], [17, 26]], cols = [P.coral, P.sun, P.teal, P.lilac]; let dead = 0;
  homes.forEach(([x, z, y = 0], i) => {
    const m = mk(cols[i % 4]); m.position.set(x, y, z); m.scale.setScalar(1.25); scene.add(m); const b = { alive: true, a: i, turn: 0, tight: y > 0 };
    tick((dt, t, hero) => {
      if (!b.alive) return;
      const dx = hero.pos.x - m.position.x, dz = hero.pos.z - m.position.z, d = Math.hypot(dx, dz), dy = hero.pos.y - m.position.y;
      b.turn -= dt; if (b.turn < 0) { b.turn = 0.7 + Math.random() * 1.4; const back = Math.hypot(x - m.position.x, z - m.position.z) > (b.tight ? 0.6 : 3.5); b.a = back ? Math.atan2(x - m.position.x, z - m.position.z) : Math.random() * 6.28; }
      const flee = d < 4 && !b.tight; if (flee) b.a = Math.atan2(-dx, -dz) + Math.sin(t * 5 + i) * 0.7; const v = (b.tight ? 0.5 : flee ? 3 : 1.1) * dt;
      const p = m.position.clone(); p.x += Math.sin(b.a) * v; p.z += Math.cos(b.a) * v;
      if (Math.hypot(p.x - x, p.z - z) < (b.tight ? 1 : 6)) { if (!b.tight) phys.resolve(p, 0.6, 0.8, 0); m.position.x = p.x; m.position.z = p.z; }
      m.rotation.y = b.a; m.rotation.z = Math.floor(t * 12) % 2 ? 0.08 : -0.08;
      if (d < 1.25 && dy > -0.4 && dy < 1.5 && (hero.vel.y < -2 || (hero.boost && dy < 0.6))) {
        b.alive = false; dead++; scene.remove(m); hero.vel.y = 8.5; hero.grounded = false;
        fx.boom('SPLAT!', m.position.clone().add(V(0, 1.5, 0)), P.leaf, 3); fx.confetti(m.position, 14, 4); sound.play('splat'); emit('bug', { count: dead, total: homes.length, at: m.position });
      }
    });
  });
  ctx.bugTotal = homes.length;
}

/* ---------- papan narator ---------- */
function captions({ fx, tick }) {
  for (const p of panels) {
    if (!p.sign) continue;
    const tex = paint(768, 256, (c, w, h) => {
      c.fillStyle = P.ink; c.fillRect(0, 0, w, h); c.fillStyle = P.white; c.fillRect(12, 12, w - 24, h - 24); c.fillStyle = p.id === 'arcade' ? P.sun : p.color; c.fillRect(12, 96, w - 24, h - 108); c.fillStyle = P.ink; c.fillRect(12, 90, w - 24, 8);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px "Comic Neue"'; c.fillText(p.caption, w / 2, 54); c.font = '92px "Dela Gothic One"'; c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = P.ink; c.strokeText(p.name, w / 2, 170); c.fillStyle = P.white; c.fillText(p.name, w / 2, 170);
    });
    const b = fx.board(tex, 6.6, 2.2); b.position.set(...p.sign); let s = 1;
    tick((dt, t, hero) => {
      const d = Math.hypot(hero.pos.x - p.sign[0], hero.pos.z - p.sign[2]), want = d < 9 ? 0 : 1; s += (want - s) * Math.min(1, dt * 9);
      b.visible = s > 0.03; b.scale.set(6.6 * s, 2.2 * s, 1); b.position.y = p.sign[1] + Math.sin(t * 1.4 + p.sign[0]) * 0.18;
    });
  }
}

export function buildWorld(ctx) {
  const { scene } = ctx, ticks = [];
  ctx.kit = new Kit(); ctx.spots = [];
  ctx.tick = (f) => ticks.push(f); ctx.use = (s) => ctx.spots.push(s);
  const sun = new THREE.DirectionalLight(0xffffff, PI), size = ctx.mobile ? 2048 : 3072;
  sun.position.set(26, 84, 66); sun.target.position.set(0, 0, -2); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 52, bottom: -52, near: 10, far: 220 });
  sun.shadow.mapSize.set(size, size); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  const far = [sky(scene), backdrop(scene)];
  page(scene); title(ctx); arcade(ctx); origin(ctx); power(ctx); bogor(ctx); contact(ctx); lab(ctx); bugs(ctx); captions(ctx);
  scene.add(ctx.kit.mesh());
  return { sun, spots: ctx.spots, bugTotal: ctx.bugTotal, update(dt, t, hero, cam) { for (const f of ticks) f(dt, t, hero); for (const f of far) f(cam, t); } };
}
