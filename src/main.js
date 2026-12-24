import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/comic-neue/latin-400.css';
import '@fontsource/comic-neue/latin-700.css';
import './style.css';
import { profile } from './data/content.js';
import { reader, animateArt, inkOnRead } from './ui/pages.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

$('#c-title').textContent = $('#h-title').textContent = profile.handle.toUpperCase();
$('#c-name').textContent = profile.name; $('#c-role').textContent = profile.role; $('#c-city').textContent = profile.city.split(',')[0];
$('#c-ctl').textContent = touch ? 'Jempol kiri untuk jalan, geser layar untuk melihat sekeliling.' : 'WASD atau panah untuk jalan, spasi untuk lompat.';

/* ---------- versi baca ---------- */
let game = null, stopArt = null;
function openReader() {
  const r = $('#reader');
  const fresh = !r.innerHTML; if (fresh) r.innerHTML = reader();
  r.hidden = false; if (fresh) inkOnRead(r); r.scrollTop = 0; r.focus(); document.body.classList.add('reading');
  stopArt?.(); stopArt = animateArt(r, calm); game?.pause(true);
}
function closeReader() {
  history.replaceState(null, '', location.pathname + location.search);
  $('#reader').hidden = true; document.body.classList.remove('reading'); stopArt?.(); stopArt = null;
  game?.pause(false); if (!game) boot();
}
$('#read').onclick = openReader;
$('#reader').addEventListener('click', (e) => {
  if (e.target.closest('[data-do=play]')) return closeReader();
  const a = e.target.closest('a[href^="#r-"]'); if (a) { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
});

/* ---------- dunia 3D ---------- */
let booting = false;
async function boot() {
  if (booting) return; booting = true;
  const bar = (v, s) => { $('#bar').style.transform = `scaleX(${v})`; if (s) $('#play-t').textContent = s; };
  try {
    bar(0.15);
    const [mod] = await Promise.all([import('./game.js'), ...['400 40px "Dela Gothic One"', '400 40px Bangers', '700 40px "Comic Neue"'].map((f) => document.fonts.load(f)), document.fonts.load('400 40px "Dela Gothic One"', 'ドン')]);
    bar(0.55); await new Promise((r) => setTimeout(r, 30));
    game = mod.createGame({ calm, touch, openReader });
    bar(1, 'Masuk ke komik'); $('#play').disabled = false; $('#play').classList.add('ready');
    $('#play').onclick = () => game.start();
    if (!$('#reader').hidden) game.pause(true);
  } catch (err) {
    console.error(err);
    $('#play-t').textContent = '3D tidak didukung di perangkat ini'; $('#c-tip').textContent = 'Tenang, versi baca berisi semua konten yang sama.'; $('#c-ctl').hidden = true;
    $('#read').classList.add('hot'); booting = false;
  }
}
if (location.hash === '#baca') openReader(); else boot();
