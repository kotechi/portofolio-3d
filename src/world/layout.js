import { P } from '../core/palette.js';

// Denah halaman komik. Garis antar baris sengaja miring seperti panel aksi.
const zAB = (x) => -15.5 + (x * 2) / 42, zBC = (x) => 15.5 - (x * 1.5) / 42;
const row = (top, bot) => (a, b, c = a, d = b) => [[a, top(a)], [b, top(b)], [d, bot(d)], [c, bot(c)]];
const A = row(() => -46.5, (x) => zAB(x) - 1.4), B = row((x) => zAB(x) + 1.4, (x) => zBC(x) - 1.4), C = row((x) => zBC(x) + 1.4, () => 42.5);

export const panels = [
  { id: 'arcade', name: 'Proyek', caption: 'Sementara itu, di arcade…', hint: 'Periksa satu mesin untuk mewarnainya.', pts: A(-38.5, 15, -38.5, 11), color: P.night, pattern: 'grid', pc: P.teal, ps: 2.6, spawn: [-12, -24, Math.PI], sign: [-12, 6.2, -20] },
  { id: 'bogor', name: 'Bogor', caption: 'Di kota hujan…', hint: 'Sapa rusa atau klakson angkot untuk mewarnainya.', pts: A(18, 38.5, 14, 38.5), color: P.rain, pattern: 'dots', pc: '#6ba4ee', ps: 1.5, spawn: [25, -20, Math.PI], sign: [27, 6.2, -20] },
  { id: 'origin', name: 'Tentang', caption: 'Beberapa tahun lalu…', hint: 'Periksa komputer atau papan sertifikat untuk mewarnainya.', pts: B(-38.5, -15, -38.5, -17), color: P.coral, pattern: 'dots', pc: '#ff7d80', ps: 1.8, spawn: [-21, 1, -Math.PI / 2], sign: [-26, 6.6, 3] },
  { id: 'title', name: 'Sampul', caption: '', hint: 'Tabrak huruf raksasa untuk mewarnainya.', pts: B(-12, 12, -14, 14), color: P.sun, pattern: 'burst', pc: '#ffdd7a', ps: 18, spawn: [0, 7, Math.PI] },
  { id: 'power', name: 'Skill', caption: 'Kekuatan baru terbuka!', hint: 'Pukul satu blok dari bawah untuk mewarnainya.', pts: B(15, 38.5, 17, 38.5), color: P.teal, pattern: 'checker', pc: '#1cc4bc', ps: 2.4, spawn: [20, 5, Math.PI / 2], sign: [27, 8.4, 1] },
  { id: 'contact', name: 'Kontak', caption: 'Telepon berdering…', hint: 'Angkat teleponnya untuk mewarnainya.', pts: C(-38.5, -4, -38.5, -1), color: P.pink, pattern: 'stripes', pc: '#ffbcc7', ps: 2.4, spawn: [-18, 23, 0], sign: [-20, 6.6, 29] },
  { id: 'lab', name: 'Lab bug', caption: 'Hancurkan sesukamu!', hint: 'Tabrak peti atau tendang bola untuk mewarnainya.', pts: C(-1, 38.5, 2, 38.5), color: P.leaf, pattern: 'stripes', pc: '#3bb576', ps: 3.4, spawn: [16, 22, 0], sign: [20, 6.2, 28] },
];

// Setiap titik di dunia milik satu panel, batasnya garis tengah gutter.
// Angka: posisi x garis batas di sisi atas dan bawah baris. Dipakai shader (zoneGLSL) dan game (zoneAt).
const CUT = [[16.5, 12.5], [-13.5, -15.5], [13.5, 15.5], [-2.5, 0.5]];
const cut = (i, k) => CUT[i][0] + (CUT[i][1] - CUT[i][0]) * k;
const cutGL = (i, k) => `mix(${CUT[i][0].toFixed(1)}, ${CUT[i][1].toFixed(1)}, ${k})`;
export const zoneGLSL = /* glsl */`
  int zoneAt(vec2 p){
    if (p.y < -15.5 + p.x / 21.0) return p.x < ${cutGL(0, '(p.y + 46.5) / 31.0')} ? 0 : 1;
    if (p.y > 15.5 - p.x / 28.0) return p.x < ${cutGL(3, '(p.y - 15.5) / 27.0')} ? 5 : 6;
    float k = (p.y + 15.5) / 31.0;
    return p.x < ${cutGL(1, 'k')} ? 2 : p.x < ${cutGL(2, 'k')} ? 3 : 4;
  }`;
export function zoneAt(x, z) {
  if (z < zAB(x)) return panels[x < cut(0, (z + 46.5) / 31) ? 0 : 1];
  if (z > zBC(x)) return panels[x < cut(3, (z - 15.5) / 27) ? 5 : 6];
  const k = (z + 15.5) / 31;
  return panels[x < cut(1, k) ? 2 : x < cut(2, k) ? 3 : 4];
}

export function panelAt(x, z) {
  return panels.find(({ pts }) => {
    let inside = false;
    for (let i = 0, j = 3; i < 4; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  });
}
