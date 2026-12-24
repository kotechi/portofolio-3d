import { P } from '../core/palette.js';

// Game Snake kecil di dalam dialog: panah / WASD, atau geser jari.
export function mountSnake(host, sound) {
  const W = 20, H = 13, S = 32;
  host.innerHTML = `<div class="snk"><canvas width="${W * S}" height="${H * S}" aria-label="Game Snake"></canvas><p><span>Skor <b>0</b></span><span>Rekor <b>0</b></span></p></div>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), [sc, hi] = host.querySelectorAll('b');
  let body, dir, queue, food, dead, score, started, timer; let best = +localStorage.getItem('snake') || 0; hi.textContent = best;
  const place = () => { do food = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; while (body.some((b) => b[0] === food[0] && b[1] === food[1])); };
  const reset = () => { body = [[6, 6], [5, 6], [4, 6]]; dir = [1, 0]; queue = []; dead = false; score = 0; sc.textContent = 0; place(); };
  const msg = (a, b) => { x.fillStyle = 'rgba(27,16,51,.62)'; x.fillRect(0, 0, cv.width, cv.height); x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = P.ink; x.fillStyle = P.white; x.font = '84px Bangers'; x.lineWidth = 16; x.strokeText(a, cv.width / 2, 200); x.fillText(a, cv.width / 2, 200); x.font = '700 26px "Comic Neue"'; x.fillText(b, cv.width / 2, 256); };
  function draw() {
    x.fillStyle = '#0c7f7b'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#11918c';
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if ((i + j) % 2) x.fillRect(i * S, j * S, S, S);
    const c = (p) => [p[0] * S + S / 2, p[1] * S + S / 2];
    x.beginPath(); x.arc(...c(food), 12, 0, 7); x.fillStyle = P.coral; x.fill(); x.lineWidth = 5; x.strokeStyle = P.ink; x.stroke();
    x.lineCap = x.lineJoin = 'round';
    for (const [w, k] of [[S - 2, P.ink], [S - 12, P.sun]]) { x.lineWidth = w; x.strokeStyle = k; x.beginPath(); body.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...c(p))); x.stroke(); }
    const [a, b] = c(body[0]); x.fillStyle = P.ink; for (const s of [-1, 1]) { x.beginPath(); x.arc(a + dir[0] * 4 + dir[1] * s * 6, b + dir[1] * 4 + dir[0] * s * 6, 3.4, 0, 7); x.fill(); }
    if (!started) msg('SIAP?', 'Tekan panah atau geser layar'); else if (dead) msg('GAME OVER', 'Tekan panah atau ketuk untuk ulang');
  }
  function step() {
    if (!started || dead) return;
    if (queue.length) dir = queue.shift();
    const h = [body[0][0] + dir[0], body[0][1] + dir[1]];
    if (h[0] < 0 || h[1] < 0 || h[0] >= W || h[1] >= H || body.slice(0, -1).some((b) => b[0] === h[0] && b[1] === h[1])) { dead = true; sound.play('lose'); if (score > best) { best = score; hi.textContent = best; localStorage.setItem('snake', best); } return draw(); }
    body.unshift(h);
    if (h[0] === food[0] && h[1] === food[1]) { score += 10; sc.textContent = score; sound.play('coin'); place(); } else body.pop();
    draw();
  }
  const loop = () => { step(); timer = setTimeout(loop, Math.max(70, 135 - score * 0.6)); };
  const turn = (d) => { if (dead) { reset(); started = true; return; } started = true; const l = queue.at(-1) ?? dir; if ((d[0] !== -l[0] || d[1] !== -l[1]) && (d[0] !== l[0] || d[1] !== l[1]) && queue.length < 3) queue.push(d); };
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  const key = (e) => { if (D[e.code]) { e.preventDefault(); turn(D[e.code]); } };
  let sx, sy; cv.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; cv.setPointerCapture(e.pointerId); if (dead) turn(dir); });
  cv.addEventListener('pointermove', (e) => { if (sx == null) return; const a = e.clientX - sx, b = e.clientY - sy; if (Math.hypot(a, b) < 24) return; turn(Math.abs(a) > Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]); sx = e.clientX; sy = e.clientY; });
  cv.addEventListener('pointerup', () => { sx = null; });
  addEventListener('keydown', key); reset(); started = false; draw(); loop();
  return () => { clearTimeout(timer); removeEventListener('keydown', key); };
}
