import * as THREE from 'three';
import { P } from './palette.js';
import { zoneGLSL } from '../world/layout.js';

// Material "tinta": cahaya diubah jadi titik halftone di ruang layar.
// Panel yang belum dijelajahi dicetak hitam putih ala manga (screentone + arsiran), lalu berwarna
// lewat gelombang halftone dari titik interaksi. Alpha warna menyimpan kadar warnanya untuk comic.js.
// Keluaran kedua (gInfo) menyimpan normal, id warna, dan kedalaman untuk garis tepi di comic.js.
export const shared = {
  uDot: { value: 6 },
  uShade: { value: new THREE.Color(0.5, 0.32, 0.72) },
  uHeroPos: { value: new THREE.Vector3() },
  uZone: { value: Array.from({ length: 7 }, () => new THREE.Vector3(0, 0, -1)) }, // x, z, jari-jari warna per panel
  uAll: { value: 0 }, // bagian panel yang sudah berwarna, untuk langit dan latar jauh
};

// Nada manga: satu kisi titik untuk warna gelap-terang, garis searah kisi untuk bayangan.
export const mangaGLSL = /* glsl */`
  const vec3 BW_PAPER = vec3(0.955), BW_INK = vec3(0.006);
  float tone(vec3 c){ // kerapatan tinta dari kecerahan, dibuat bertingkat seperti lembar screentone
    float s = sqrt(dot(c, vec3(0.2126, 0.7152, 0.0722)));
    return s > 0.7 ? 0.0 : s > 0.56 ? 0.1 : s > 0.42 ? 0.24 : s > 0.2 ? 0.52 : s > 0.12 ? 0.86 : 1.0;
  }
  float screentone(vec2 hp, float d, float aa){
    if (d < 0.02) return 0.0;
    if (d > 0.98) return 1.0;
    float r = sqrt((d > 0.6 ? 1.0 - d : d) / 3.1416), c = length(fract(hp + (d > 0.6 ? 0.5 : 0.0)) - 0.5);
    float m = 1.0 - smoothstep(r - aa, r + aa, c);
    return d > 0.6 ? 1.0 - m : m;
  }`;

function patch(shader) {
  Object.assign(shader.uniforms, shared, this.userData.u);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
      #endif
      vWP = (modelMatrix * wp4).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      layout(location = 1) out highp vec4 gInfo;
      varying vec3 vWP;
      uniform float uDot, uPS, uId;
      uniform vec3 uShade, uPC;
      uniform vec2 uPO;
      #ifdef FAR
        uniform float uAll;
      #elif !defined(COLORED)
        uniform vec3 uZone[7];
        ${zoneGLSL}
      #endif
      ${mangaGLSL}`)
    .replace('#include <lights_lambert_fragment>', `#include <lights_lambert_fragment>
      material.diffuseColor = vec3(1.0);`)
    .replace('#include <opaque_fragment>', `
      vec3 flatCol = diffuse;
      #ifdef USE_COLOR
        flatCol *= vColor.rgb;
      #endif
      vec3 base = diffuseColor.rgb; float motif = 0.0;
      #if PATTERN > 0
        vec2 q = vWP.xz - uPO; float m = 0.0;
        #if PATTERN == 1
          vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q / uPS;
          float w = length(fwidth(g));
          m = 1.0 - smoothstep(0.27 - w, 0.27 + w, length(fract(g) - 0.5));
          m = mix(m, 0.23, smoothstep(0.35, 0.9, w));
        #elif PATTERN == 2
          float len = length(q) + 0.01;
          float w = max(0.002, (fwidth(q.x) + fwidth(q.y)) * uPS / (6.2832 * len));
          m = smoothstep(0.25 - w, 0.25 + w, abs(fract(atan(q.y, q.x) / 6.2832 * uPS) - 0.5));
        #elif PATTERN == 3
          vec2 g = q / uPS; vec2 w = fwidth(g); vec2 f = abs(fract(g) - 0.5);
          vec2 l = smoothstep(0.5 - 0.03 - w, vec2(0.5 - 0.03), f);
          m = max(l.x, l.y) * (1.0 - smoothstep(0.2, 0.7, max(w.x, w.y)));
        #elif PATTERN == 4
          float g = (q.x + q.y * 0.6) / uPS; float w = fwidth(g);
          m = smoothstep(0.32 - w, 0.32 + w, abs(fract(g) - 0.5));
          m = mix(m, 0.36, smoothstep(0.35, 0.9, w));
        #elif PATTERN == 5
          vec2 g = q / uPS; m = mod(floor(g.x) + floor(g.y), 2.0);
        #endif
        base = mix(base, uPC, m); motif = m;
      #endif
      vec2 hp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
      float aa = 0.8 / uDot, shade = 0.0;
      #ifdef UNLIT
        vec3 outInk = base;
      #else
        shade = 1.0 - smoothstep(0.0, 0.52, reflectedLight.directDiffuse.r);
        float rad = shade * 0.8;
        float ink = step(0.04, rad) * (1.0 - smoothstep(rad - aa, rad + aa, length(fract(hp) - 0.5)));
        vec3 outInk = mix(base, base * uShade, ink);
      #endif
      // 0 = manga hitam putih, 1 = berwarna
      float hue = 1.0;
      #ifndef COLORED
        #ifdef FAR
          float reach = uAll * 1.7 - abs(vWP.x) / 190.0;
        #else
          vec3 zn = uZone[zoneAt(vWP.xz)];
          float reach = (zn.z - length(vWP.xz - zn.xy) - vWP.y * 0.35 - 0.7 * (sin(vWP.x * 1.3) + sin(vWP.z * 1.7 + vWP.x * 0.4))) / 6.0;
        #endif
        float grow = clamp(reach, 0.0, 1.0) * 0.8;
        hue = step(0.02, grow) * (1.0 - smoothstep(grow - 0.06, grow + 0.06, length(fract(hp * 0.36) - 0.5)));
        if (hue < 1.0) {
          float w = shade * 0.27, hatch = step(0.03, w) * (1.0 - smoothstep(w - aa, w + aa, abs(fract(hp.y) - 0.5)));
          #ifdef USE_MAP
            hatch *= 0.55; // tulisan tetap terbaca di sisi teduh
            float d = smoothstep(0.74, 0.3, sqrt(dot(base, vec3(0.2126, 0.7152, 0.0722)))); // gambar dan tulisan: kontras penuh
          #else
            float d = tone(base);
          #endif
          #ifdef FAR
            d *= 0.45; // latar jauh lebih pucat
          #else
            if (d < 0.2) d += motif * 0.12; // pola lantai tetap terbaca walau kedua warnanya sama terang
          #endif
          outInk = mix(mix(BW_PAPER, BW_INK, max(hatch, screentone(hp, d, aa))), outInk, hue);
        }
      #endif
      outgoingLight = sqrt(outInk);
      vec3 sc = sqrt(max(flatCol, vec3(0.0)));
      gInfo = vec4(normalize(normal).xy * 0.5 + 0.5, dot(sc, vec3(0.45, 0.35, 0.2)) + uId, vViewPosition.z);
      #include <opaque_fragment>
      gl_FragColor.a = hue;`);
}

const PATTERNS = { none: 0, dots: 1, burst: 2, grid: 3, stripes: 4, checker: 5 };

export function ink(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: o.color ?? '#ffffff', map: o.map ?? null, vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide, alphaTest: o.alphaTest ?? 0,
  });
  m.defines = { PATTERN: PATTERNS[o.pattern ?? 'none'] };
  if (o.unlit) m.defines.UNLIT = 1;
  if (o.colored) m.defines.COLORED = 1; // selalu berwarna: tokoh utama dan efek
  if (o.far) m.defines.FAR = 1;
  m.userData.u = {
    uPC: { value: new THREE.Color(o.patternColor ?? P.white) },
    uPS: { value: o.patternScale ?? 1 },
    uPO: { value: new THREE.Vector2(...(o.patternOrigin ?? [0, 0])) },
    uId: { value: o.id ?? 0 },
  };
  m.onBeforeCompile = patch;
  return m;
}

// Kanvas 2D -> tekstur, untuk papan, layar, dan efek suara.
export function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData = { ctx: x };
  return t;
}
