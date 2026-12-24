import { P } from '../core/palette.js';

// Denah halaman komik. Garis antar baris sengaja miring seperti panel aksi.
const zAB = (x) => -15.5 + (x * 2) / 42, zBC = (x) => 15.5 - (x * 1.5) / 42;
const row = (top, bot) => (a, b, c = a, d = b) => [[a, top(a)], [b, top(b)], [d, bot(d)], [c, bot(c)]];
const A = row(() => -46.5, (x) => zAB(x) - 1.4), B = row((x) => zAB(x) + 1.4, (x) => zBC(x) - 1.4), C = row((x) => zBC(x) + 1.4, () => 42.5);

export const panels = [
  { id: 'arcade', name: 'Proyek', caption: 'Sementara itu, di arcade…', pts: A(-38.5, 15, -38.5, 11), color: P.night, pattern: 'grid', pc: P.teal, ps: 2.6, spawn: [-12, -24, Math.PI], sign: [-12, 6.2, -20] },
  { id: 'bogor', name: 'Bogor', caption: 'Di kota hujan…', pts: A(18, 38.5, 14, 38.5), color: P.rain, pattern: 'dots', pc: '#6ba4ee', ps: 1.5, spawn: [25, -20, Math.PI], sign: [27, 6.2, -20] },
  { id: 'origin', name: 'Tentang', caption: 'Beberapa tahun lalu…', pts: B(-38.5, -15, -38.5, -17), color: P.coral, pattern: 'dots', pc: '#ff7d80', ps: 1.8, spawn: [-21, 1, -Math.PI / 2], sign: [-26, 6.6, 3] },
  { id: 'title', name: 'Sampul', caption: '', pts: B(-12, 12, -14, 14), color: P.sun, pattern: 'burst', pc: '#ffdd7a', ps: 18, spawn: [0, 7, Math.PI] },
  { id: 'power', name: 'Skill', caption: 'Kekuatan baru terbuka!', pts: B(15, 38.5, 17, 38.5), color: P.teal, pattern: 'checker', pc: '#1cc4bc', ps: 2.4, spawn: [20, 5, Math.PI / 2], sign: [27, 8.4, 1] },
  { id: 'contact', name: 'Kontak', caption: 'Telepon berdering…', pts: C(-38.5, -4, -38.5, -1), color: P.pink, pattern: 'stripes', pc: '#ffbcc7', ps: 2.4, spawn: [-18, 23, 0], sign: [-20, 6.6, 29] },
  { id: 'lab', name: 'Lab bug', caption: 'Hancurkan sesukamu!', pts: C(-1, 38.5, 2, 38.5), color: P.leaf, pattern: 'stripes', pc: '#3bb576', ps: 3.4, spawn: [16, 22, 0], sign: [20, 6.2, 28] },
];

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
