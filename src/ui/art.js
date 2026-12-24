import { P } from '../core/palette.js';

// Gambar animasi 320x240 untuk tiap proyek. Dipakai di layar arcade, dialog, dan versi baca.
const W = 320, H = 240;
const box = (x, c, a, b, w, h, lw = 5) => { x.fillStyle = c; x.fillRect(a, b, w, h); if (lw) { x.lineWidth = lw; x.strokeStyle = P.ink; x.strokeRect(a, b, w, h); } };
const disc = (x, c, a, b, r, lw = 5) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = c; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = P.ink; x.stroke(); } };
const dots = (x, c, s, r) => { x.fillStyle = c; for (let j = 0; j * s < H + s; j++) for (let i = 0; i * s < W + s; i++) { x.beginPath(); x.arc(i * s + (j % 2) * s / 2, j * s, r(i * s, j * s), 0, 7); x.fill(); } };

const art = {
  snake(x, t) {
    x.fillStyle = '#0c7f7b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#11918c'; for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) x.fillRect(i * 20, j * 20, 20, 20);
    // lintasan melingkar mengelilingi kotak
    const path = []; for (let i = 2; i < 14; i++) path.push([i, 2]); for (let j = 3; j < 10; j++) path.push([13, j]);
    for (let i = 12; i > 1; i--) path.push([i, 9]); for (let j = 8; j > 2; j--) path.push([2, j]);
    const n = path.length, hd = Math.floor(t * 8), ap = path[(Math.floor(hd / n) * 11 + 16) % n];
    disc(x, P.coral, ap[0] * 20 + 10, ap[1] * 20 + 10, 9, 4); x.fillStyle = P.leaf; x.fillRect(ap[0] * 20 + 9, ap[1] * 20 - 6, 8, 5);
    x.lineCap = x.lineJoin = 'round';
    for (const [lw, c] of [[24, P.ink], [15, P.sun]]) {
      x.lineWidth = lw; x.strokeStyle = c; x.beginPath();
      for (let k = 0; k < 11; k++) { const p = path[(((hd - k) % n) + n) % n]; x[k ? 'lineTo' : 'moveTo'](p[0] * 20 + 10, p[1] * 20 + 10); } x.stroke();
    }
    const h = path[hd % n]; disc(x, P.white, h[0] * 20 + 5, h[1] * 20 + 6, 4, 2); disc(x, P.white, h[0] * 20 + 15, h[1] * 20 + 6, 4, 2);
    x.font = '34px Bangers'; x.fillStyle = P.white; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = P.ink;
    x.strokeText('SNAKE WEB3', 160, 132); x.fillText('SNAKE WEB3', 160, 132);
  },
  proximity(x, t) {
    x.fillStyle = '#140a33'; x.fillRect(0, 0, W, H);
    const fl = Math.sin(t * 23) > -0.93 ? 1 : 0.25;
    x.lineWidth = 3; x.strokeStyle = '#5b3fc0';
    for (let i = 0; i < 6; i++) { const s = ((i + (t * 0.5) % 1) / 6) ** 2; x.strokeRect(160 - 170 * s - 14, 116 - 130 * s - 12, 340 * s + 28, 260 * s + 28); }
    x.beginPath(); for (const [a, b] of [[0, 0], [W, 0], [0, H], [W, H]]) { x.moveTo(a, b); x.lineTo(160 + Math.sign(a - 1) * 14, 118 + Math.sign(b - 1) * 14); } x.stroke();
    x.globalAlpha = 0.9 * fl; x.fillStyle = '#ffe9a3'; x.beginPath(); x.moveTo(160, 260); x.lineTo(66, 96); x.quadraticCurveTo(160, 40, 254, 96); x.fill(); x.globalAlpha = 1;
    const near = (Math.sin(t * 0.6) + 1) / 2, s = 0.45 + near * 0.75;
    x.save(); x.translate(160, 122 + near * 16); x.scale(s, s); x.fillStyle = '#0a0520';
    x.beginPath(); x.moveTo(-46, 90); x.quadraticCurveTo(-54, -10, -30, -40); x.quadraticCurveTo(0, -76, 30, -40); x.quadraticCurveTo(54, -10, 46, 90); x.fill();
    x.fillStyle = P.coral; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(k * 14, -30, 7, Math.sin(t * 3) > 0.96 ? 1 : 10, k * 0.3, 0, 7); x.fill(); }
    x.restore(); dots(x, '#140a33', 10, (a, b) => Math.max(0, Math.hypot(a - 160, b - 130) / 32 - 1.6));
  },
  koskita(x, t) {
    x.fillStyle = '#ff8b86'; x.fillRect(0, 0, W, H); dots(x, '#ffb3a3', 16, (a, b) => 7 * (1 - b / H));
    disc(x, P.sun, 262, 50, 24); box(x, P.leaf, -6, 206, 340, 50);
    box(x, P.white, 62, 74, 196, 134); x.fillStyle = P.coral; x.strokeStyle = P.ink; x.lineWidth = 5; x.beginPath(); x.moveTo(44, 78); x.lineTo(160, 22); x.lineTo(276, 78); x.closePath(); x.fill(); x.stroke();
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const on = Math.sin(Math.floor(t * 1.5) * 3.7 + i * 5.1 + j * 9.3) > -0.2; box(x, on ? P.sun : P.violet, 78 + i * 43, 90 + j * 44, 30, 28, 4); }
    box(x, P.teal, 142, 168, 36, 40); disc(x, P.sun, 170, 190, 3, 2);
    x.font = '26px Bangers'; x.textAlign = 'center'; x.fillStyle = P.white; x.fillText('KOS', 160, 66);
  },
  smknid(x, t) {
    x.fillStyle = P.sun; x.fillRect(0, 0, W, H); dots(x, '#ffdd7a', 18, () => 6);
    x.save(); x.translate(130, 120); x.rotate(-0.1); box(x, P.ink, -64, -106, 128, 212); box(x, P.white, -54, -92, 108, 178, 0);
    x.fillStyle = P.violet; x.fillRect(-54, -92, 108, 30); x.fillStyle = P.white; x.font = '20px Bangers'; x.textAlign = 'center'; x.fillText('ABSEN', 0, -70);
    x.strokeStyle = P.ink; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); const k = Math.min(1, (t % 3) / 1.8);
    for (let i = 0; i <= 60 * k; i++) { const u = i / 60; x[i ? 'lineTo' : 'moveTo'](-40 + u * 80, -12 + Math.sin(u * 17) * 20 * (1 - u * 0.6)); } x.stroke();
    x.fillStyle = P.gray; x.fillRect(-42, 20, 84, 3); if (k === 1) { box(x, P.leaf, -42, 40, 84, 30, 4); x.fillStyle = P.white; x.fillText('HADIR!', 0, 62); } x.restore();
    const y = 100 + Math.abs(Math.sin(t * 3)) * -16; x.fillStyle = P.coral; x.strokeStyle = P.ink; x.lineWidth = 5;
    x.beginPath(); x.moveTo(248, y + 62); x.quadraticCurveTo(212, y + 14, 214, y); x.arc(248, y, 34, Math.PI, 0); x.quadraticCurveTo(284, y + 14, 248, y + 62); x.fill(); x.stroke(); disc(x, P.white, 248, y, 13);
    x.beginPath(); x.ellipse(248, 176, 26, 7, 0, 0, 7); x.stroke();
  },
  quran(x, t) {
    x.fillStyle = '#0a5e66'; x.fillRect(0, 0, W, H); dots(x, '#0d717a', 20, (a, b) => 8 * (b / H));
    for (let i = 0; i < 16; i++) { const a = (i * 73) % 320, b = (i * 41) % 110; x.fillStyle = P.sun; const r = 2 + Math.max(0, Math.sin(t * 2 + i)) * 2.5; x.fillRect(a - r / 2, b - r / 2, r, r); }
    disc(x, P.sun, 236, 56, 27, 0); disc(x, '#0a5e66', 247, 49, 23, 0);
    x.fillStyle = P.ink; x.beginPath(); x.moveTo(0, 240); x.lineTo(0, 170); x.lineTo(34, 170); x.lineTo(34, 104); x.lineTo(41, 86); x.lineTo(48, 104); x.lineTo(48, 170); x.lineTo(96, 170); x.quadraticCurveTo(100, 128, 150, 104); x.quadraticCurveTo(200, 128, 204, 170); x.lineTo(320, 170); x.lineTo(320, 240); x.fill();
    const f = Math.sin(t * 1.5) * 4; x.fillStyle = P.white; x.strokeStyle = P.ink; x.lineWidth = 5; x.lineJoin = 'round';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(160, 160); x.quadraticCurveTo(160 + s * 50, 136 + f, 160 + s * 98, 154); x.lineTo(160 + s * 98, 214); x.quadraticCurveTo(160 + s * 50, 196 + f, 160, 220); x.closePath(); x.fill(); x.stroke(); }
    x.strokeStyle = P.teal; x.lineWidth = 3; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(160 + s * 18, 168 + i * 11); x.quadraticCurveTo(160 + s * 50, 154 + i * 11 + f, 160 + s * 84, 164 + i * 11); x.stroke(); }
  },
  literapps(x, t) {
    x.fillStyle = '#ffa65c'; x.fillRect(0, 0, W, H); dots(x, '#ffbd80', 14, (a) => 6 * (a / W));
    const c = [P.coral, P.teal, P.sun, P.violet, P.white, P.leaf, P.lilac];
    for (let r = 0; r < 2; r++) { let a = 26; for (let i = 0; i < 9; i++) {
      const w = 20 + ((i * 7 + r * 5) % 4) * 4, h = 58 + ((i * 13 + r * 3) % 4) * 7, up = Math.floor(t * 1.2) % 18 === i + r * 9 ? 16 * Math.sin((t * 1.2 % 1) * 3.14) : 0;
      box(x, c[(i * 3 + r) % 7], a, 104 + r * 104 - h - up, w, h, 4); x.fillStyle = P.ink; x.fillRect(a + 4, 104 + r * 104 - h + 10 - up, w - 8, 4); a += w + 2; }
      box(x, P.wood, 12, 104 + r * 104, 296, 14); }
  },
};
export const artSize = [W, H];
export function drawArt(id, x, t) { x.save(); x.clearRect(0, 0, W, H); (art[id] ?? art.snake)(x, t); x.restore(); }
