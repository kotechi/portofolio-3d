// Mengubah font Dela Gothic One menjadi data huruf 3D (A-Z, 0-9) untuk three.js.
// Jalankan ulang dengan `npm run font` hanya jika ingin mengganti font.
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';

const src = 'node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff';
const buf = readFileSync(src);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const k = 100000 / (font.unitsPerEm * 72);
const r = Math.round;
const glyphs = {};
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?#.-&+ ') {
  const g = font.charToGlyph(ch);
  let o = '';
  for (const c of g.path.commands) {
    o += (c.type === 'C' ? 'b' : c.type.toLowerCase()) + ' ';
    for (const [x, y] of [['x', 'y'], ['x1', 'y1'], ['x2', 'y2']])
      if (c[x] !== undefined) o += `${r(c[x] * k)} ${r(c[y] * k)} `;
  }
  glyphs[ch] = { ha: r(g.advanceWidth * k), x_min: r((g.xMin ?? 0) * k), x_max: r((g.xMax ?? 0) * k), o };
}
writeFileSync('src/assets/lettering.json', JSON.stringify({
  glyphs, familyName: 'Dela Gothic One', ascender: r(font.ascender * k), descender: r(font.descender * k),
  underlinePosition: 0, underlineThickness: 0,
  boundingBox: { xMin: 0, xMax: 1000, yMin: r(font.descender * k), yMax: r(font.ascender * k) },
  resolution: 1000, original_font_information: { license: 'SIL Open Font License 1.1' },
}));
console.log('lettering.json:', Object.keys(glyphs).length, 'huruf');
