import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import lettering from '../assets/lettering.json';
import { ink } from './ink.js';

export const font = new FontLoader().parse(lettering);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const vtx = ink({ vertexColors: true });

// Kumpulkan bentuk berwarna lalu gabung jadi satu mesh: banyak detail, sedikit draw call.
export class Kit {
  constructor() { this.parts = []; this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, ry, fn) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop();
    return this;
  }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {}; g.clearGroups();
    M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.stack.at(-1));
    g.applyMatrix4(M);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  rbox(w, h, d, r, c, x, y, z, rx, ry, rz) { return this.add(new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, c, x, y, z, rx, ry, rz, seg = 20) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, rx, ry, rz); }
  ball(r, c, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 20, 14), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  cap(r, len, c, x, y, z, rx, ry, rz) { return this.add(new THREE.CapsuleGeometry(r, len, 5, 14), c, x, y, z, rx, ry, rz); }
  ring(r, t, c, x, y, z, rx, ry, rz, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, t, 8, 26, arc), c, x, y, z, rx, ry, rz); }
  poly(pts, depth, c, x, y, z, rx, ry, rz) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, x, y, z, rx, ry, rz);
  }
  text(str, size, depth, c, x, y, z, rx, ry, rz) {
    const g = new TextGeometry(str, { font, size, depth, curveSegments: 5, bevelEnabled: false });
    g.computeBoundingBox();
    g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) / 2, 0, -depth / 2);
    return this.add(g, c, x, y, z, rx, ry, rz);
  }
  geometry() { return mergeGeometries(this.parts); }
  mesh({ cast = true, receive = true, material = vtx } = {}) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }
}
