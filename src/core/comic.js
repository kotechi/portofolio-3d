import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared } from './ink.js';
import { P } from './palette.js';

const FRAG = /* glsl */`
  uniform sampler2D tCol, tInfo;
  uniform vec2 uPx;
  uniform float uW, uTime, uBoil, uSpeed, uWipe, uDotPx, uFlash, uHazeK;
  uniform vec3 uInk, uHaze, uWipeCol;
  varying vec2 vUv;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float edge(vec2 uv, float w){
    vec4 c = texture2D(tInfo, uv);
    vec4 l = texture2D(tInfo, uv - vec2(uPx.x*w, 0.0)), r = texture2D(tInfo, uv + vec2(uPx.x*w, 0.0));
    vec4 u = texture2D(tInfo, uv + vec2(0.0, uPx.y*w)), d = texture2D(tInfo, uv - vec2(0.0, uPx.y*w));
    float z = min(c.w, min(min(l.w, r.w), min(u.w, d.w)));
    // 1/z linear di ruang layar, jadi bidang datar tidak menghasilkan garis palsu
    float ed = (abs(1.0/l.w + 1.0/r.w - 2.0/c.w) + abs(1.0/u.w + 1.0/d.w - 2.0/c.w)) * z;
    float en = length(l.xy - r.xy) + length(u.xy - d.xy);
    float ei = abs(l.z - r.z) + abs(u.z - d.z);
    float far = smoothstep(35.0, 130.0, z);
    float e = max(smoothstep(0.035, 0.08, ed), smoothstep(0.38, 0.62, en) * (1.0 - far));
    e = max(e, smoothstep(0.03, 0.06, ei) * (1.0 - far * 0.6));
    return e * (1.0 - far * 0.45);
  }
  void main(){
    vec2 px = vUv / uPx;
    float tick = floor(uTime * 6.0);
    vec2 wob = vec2(vn(px / 42.0 + tick * 7.1), vn(px / 42.0 + 31.7 + tick * 3.3)) - 0.5;
    vec2 uv = vUv + wob * uPx * 2.2 * uBoil;
    float off = length(vUv - 0.5);
    vec2 mis = vec2(1.0, 0.4) * uPx * (0.4 + 2.4 * off * off);
    vec4 src = texture2D(tCol, vUv);
    vec3 col = src.rgb; float hue = src.a; // 0 di panel yang masih hitam putih
    mis *= hue; // satu pelat tinta hitam tidak bisa meleset
    col.r = texture2D(tCol, vUv + mis).r;
    col.b = texture2D(tCol, vUv - mis).b;
    col *= col;
    float z = texture2D(tInfo, vUv).w;
    col = mix(col, mix(vec3(0.955), uHaze, hue), smoothstep(55.0, 190.0, z) * step(z, 390.0) * uHazeK);
    col = mix(col, mix(vec3(0.004), uInk, hue), edge(uv, uW * (1.15 - 0.15 * hue)));
    // garis kecepatan saat berlari
    if (uSpeed > 0.01) {
      vec2 p = vUv - 0.5; float a = atan(p.y, p.x) / 6.2832 * 90.0;
      float n = h21(vec2(floor(a), floor(uTime * 12.0)));
      float ray = step(0.72, n) * smoothstep(0.5, 0.1, abs(fract(a) - 0.5) * (2.2 - length(p) * 1.8));
      col = mix(col, mix(vec3(0.01), vec3(1.0, 0.97, 0.88), hue), ray * smoothstep(0.62 - 0.2 * uSpeed * n, 0.78, length(p) * 1.15) * uSpeed);
    }
    col *= 0.965 + 0.05 * h21(floor(px / 1.5));
    col = mix(col, vec3(1.0), uFlash);
    // transisi: titik halftone menutup layar
    if (uWipe > 0.0) {
      vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * px / uDotPx;
      float local = clamp(uWipe * 2.0 - vUv.x, 0.0, 1.0);
      float rad = local * 0.78;
      col = mix(col, uWipeCol, 1.0 - smoothstep(rad - 0.03, rad + 0.03, length(fract(g) - 0.5) + step(rad, 0.001)));
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export class Comic {
  constructor(canvas, { mobile, calm }) {
    this.mobile = mobile;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: 2, type: THREE.HalfFloatType });
    this.rt.textures[0].type = THREE.UnsignedByteType; // warna disimpan sebagai akar kuadrat, lihat ink.js
    this.rt.textures[1].minFilter = this.rt.textures[1].magFilter = THREE.NearestFilter;
    this.u = {
      tCol: { value: this.rt.textures[0] }, tInfo: { value: this.rt.textures[1] }, uPx: { value: new THREE.Vector2() },
      uW: { value: 1 }, uTime: { value: 0 }, uBoil: { value: calm ? 0 : 1 }, uSpeed: { value: 0 }, uWipe: { value: 0 },
      uDotPx: { value: 40 }, uHazeK: { value: 0.55 }, uFlash: { value: 0 },
      uInk: { value: new THREE.Color(P.ink) }, uHaze: { value: new THREE.Color('#bfe9dc') }, uWipeCol: { value: new THREE.Color(P.ink) },
    };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    }));
    this.quality = 1;
  }
  resize(camera) {
    const w = innerWidth, h = innerHeight;
    const pr = Math.min(devicePixelRatio, this.mobile ? 1.5 : 2) * this.quality;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    const W = Math.max(1, Math.floor(w * pr)), H = Math.max(1, Math.floor(h * pr));
    this.rt.setSize(W, H);
    this.u.uPx.value.set(1 / W, 1 / H);
    this.u.uW.value = Math.max(0.8, pr * 0.95);
    this.u.uDotPx.value = 34 * pr;
    shared.uDot.value = Math.max(4, 5.2 * pr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  // Bila rata-rata di bawah ~54 fps: ringankan bayangan dulu, lalu turunkan resolusi bertahap.
  adapt(dt, camera, sun) {
    if (this.settled || dt > 0.12) return; // tab di latar belakang, bukan perangkat lambat
    this.time = (this.time ?? 0) + dt; this.frames = (this.frames ?? 0) + 1;
    if (this.time < 1) return;
    const fps = this.frames / this.time; this.time = this.frames = 0;
    this.low = fps < 54 ? (this.low ?? 0) + 1 : 0;
    if (this.low < 2) return;
    this.low = 0;
    if (!this.lite) {
      this.lite = true;
      sun.shadow.mapSize.set(1536, 1536); sun.shadow.map?.dispose(); sun.shadow.map = null;
      return;
    }
    // penurunan terakhir tidak membantu: batasnya bukan resolusi, kembalikan ketajaman
    if (this.before && fps < this.before * 1.06) { this.quality += 0.1; this.settled = true; this.resize(camera); return; }
    if (this.quality > 0.72) { this.before = fps; this.quality -= 0.1; this.resize(camera); }
  }
  render(scene, camera, t) {
    this.u.uTime.value = t;
    // bayangan tidak perlu diperbarui tiap frame, selaras dengan animasi "on twos"
    this.renderer.shadowMap.needsUpdate = (this.n = (this.n ?? 0) + 1) % (this.lite ? 3 : 2) === 1;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.quad.render(this.renderer);
  }
}
