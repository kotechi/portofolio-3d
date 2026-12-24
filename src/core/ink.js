import * as THREE from 'three';
import { P } from './palette.js';

// Material "tinta": cahaya diubah jadi titik halftone di ruang layar.
// Keluaran kedua (gInfo) menyimpan normal, id warna, dan kedalaman untuk garis tepi di comic.js.
export const shared = {
  uDot: { value: 6 },
  uShade: { value: new THREE.Color(0.5, 0.32, 0.72) },
  uHeroPos: { value: new THREE.Vector3() },
};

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
      uniform vec2 uPO;`)
    .replace('#include <lights_lambert_fragment>', `#include <lights_lambert_fragment>
      material.diffuseColor = vec3(1.0);`)
    .replace('#include <opaque_fragment>', `
      vec3 flatCol = diffuse;
      #ifdef USE_COLOR
        flatCol *= vColor.rgb;
      #endif
      vec3 base = diffuseColor.rgb;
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
        base = mix(base, uPC, m);
      #endif
      #ifdef UNLIT
        vec3 outInk = base;
      #else
        float lit = reflectedLight.directDiffuse.r;
        vec2 hp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
        float rad = (1.0 - smoothstep(0.0, 0.52, lit)) * 0.8;
        float aa = 0.8 / uDot;
        float ink = step(0.04, rad) * (1.0 - smoothstep(rad - aa, rad + aa, length(fract(hp) - 0.5)));
        vec3 outInk = mix(base, base * uShade, ink);
      #endif
      outgoingLight = sqrt(outInk);
      vec3 sc = sqrt(max(flatCol, vec3(0.0)));
      gInfo = vec4(normalize(normal).xy * 0.5 + 0.5, dot(sc, vec3(0.45, 0.35, 0.2)) + uId, vViewPosition.z);
      #include <opaque_fragment>`);
}

const PATTERNS = { none: 0, dots: 1, burst: 2, grid: 3, stripes: 4, checker: 5 };

export function ink(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: o.color ?? '#ffffff', map: o.map ?? null, vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide, alphaTest: o.alphaTest ?? 0,
  });
  m.defines = { PATTERN: PATTERNS[o.pattern ?? 'none'] };
  if (o.unlit) m.defines.UNLIT = 1;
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
