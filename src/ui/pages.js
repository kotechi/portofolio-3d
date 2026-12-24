import { profile, origin, certificates, projects, skills, contacts } from '../data/content.js';
import { drawArt, artSize } from './art.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = (href, label, cls = '') => `<a class="btn ${cls}" href="${esc(href)}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`;
export const canvas = (id, name) => `<canvas class="art" data-art="${id}" width="${artSize[0]}" height="${artSize[1]}" role="img" aria-label="Ilustrasi ${esc(name)}"></canvas>`;
export const liveContacts = contacts.filter((c) => c.href);

// Menjalankan semua kanvas ilustrasi yang sedang terlihat.
export function animateArt(root, calm) {
  const seen = new Set(), all = [...root.querySelectorAll('canvas[data-art]')]; let id, last = 0;
  const paint = (c, t) => drawArt(c.dataset.art, c.getContext('2d'), t);
  all.forEach((c, i) => paint(c, 1.9 + i));
  if (calm) return () => {};
  const io = new IntersectionObserver((es) => es.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target))); all.forEach((c) => io.observe(c));
  const loop = (ms) => { id = requestAnimationFrame(loop); if (ms - last < 80) return; last = ms; for (const c of seen) paint(c, ms / 1000); };
  id = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(id); io.disconnect(); };
}

const projectBody = (p) => `
  <p class="bubble">${esc(p.text)}</p>
  <ul class="pts">${p.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <p class="stack">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</p>`;

export const views = {
  project: (i) => { const p = projects[i], n = projects.length; return `
    <div class="spread" style="--c:${p.color}">
      <div class="stage" id="stage">${canvas(p.art, p.title)}</div>
      <div class="txt"><p class="kind">${esc(p.kind)}</p><h2 id="dlg-t">${esc(p.title)}</h2>${projectBody(p)}
        <p class="links">${p.playable ? '<button class="btn hot" data-do="snake">Mainkan di sini</button>' : ''}${p.live ? ext(p.live, 'Buka versi asli', p.playable ? '' : 'hot') : ''}${p.code ? ext(p.code, 'Lihat kode') : ''}</p></div>
    </div>
    <footer class="pager"><button class="btn sm" data-go="${(i + n - 1) % n}">Sebelumnya</button><span>${i + 1} dari ${n}</span><button class="btn sm" data-go="${(i + 1) % n}">Berikutnya</button></footer>`; },
  origin: () => `
    <div class="tale" style="--c:var(--coral)"><p class="kind">${esc(profile.city)}</p><h2 id="dlg-t">${esc(origin.title)}</h2>
      <ol class="strip">${origin.frames.map((f) => `<li><b>${esc(f.caption)}</b><p>${esc(f.text)}</p></li>`).join('')}</ol>
      <blockquote>${esc(origin.quote)}</blockquote>
      <p class="meta"><b>${esc(profile.name)}</b> · ${esc(profile.school)} · Bahasa: ${origin.languages.map(esc).join(', ')}</p></div>`,
  cert: () => `
    <div class="tale" style="--c:var(--orange)"><h2 id="dlg-t">Sertifikat</h2>
      <ul class="certs">${certificates.map((c) => `<li><b>${esc(c.name)}</b><span>${esc(c.by)}, ${esc(c.date)}</span></li>`).join('')}</ul></div>`,
  contact: () => `
    <div class="tale" style="--c:var(--rain)"><h2 id="dlg-t">Halo? Ini ${esc(profile.name.split(' ')[0])}.</h2>
      <p class="bubble">Ada ide game, aplikasi web, atau sekadar mau ngobrol soal bug aneh? Hubungi lewat sini.</p>
      <ul class="calls">${liveContacts.map((c) => `<li><a href="${esc(c.href)}" ${c.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><b>${esc(c.label)}</b><span>${esc(c.value)}</span></a></li>`).join('')}</ul></div>`,
};

// Bagian versi baca mulai hitam putih, lalu berwarna begitu sampai di tengah layar.
export function inkOnRead(root) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('inked'); io.unobserve(e.target); } }), { root, rootMargin: '0px 0px -38% 0px' });
  root.querySelectorAll('.manga, .r-sec').forEach((c) => io.observe(c));
}

export const reader = () => `
  <header class="r-top"><button class="btn sm" data-do="play">Masuk ke dunia 3D</button><nav aria-label="Bagian"><a href="#r-proyek">Proyek</a><a href="#r-skill">Skill</a><a href="#r-kisah">Kisah</a><a href="#r-kontak">Kontak</a></nav></header>
  <section class="r-hero"><h1>${esc(profile.name)}</h1><p>${esc(profile.role)}. ${esc(profile.city)}.</p></section>
  <section class="r-sec" id="r-proyek"><h2>Proyek</h2><div class="r-grid">${projects.map((p) => `
    <article class="manga" style="--c:${p.color}">${canvas(p.art, p.title)}<div><p class="kind">${esc(p.kind)}</p><h3>${esc(p.title)}</h3>${projectBody(p)}${p.live || p.code ? `<p class="links">${p.live ? ext(p.live, 'Buka', 'hot') : ''}${p.code ? ext(p.code, 'Lihat kode') : ''}</p>` : ''}</div></article>`).join('')}</div></section>
  <section class="r-sec teal" id="r-skill"><h2>Skill</h2><ul class="r-skill manga">${skills.map((s) => `<li><i>${esc(s.glyph)}</i><div><b>${esc(s.name)}</b><span>${esc(s.text)}</span></div></li>`).join('')}</ul></section>
  <section class="r-sec coral" id="r-kisah"><h2>${esc(origin.title)}</h2><ol class="strip manga">${origin.frames.map((f) => `<li><b>${esc(f.caption)}</b><p>${esc(f.text)}</p></li>`).join('')}</ol>
    <h3>Sertifikat</h3><ul class="certs">${certificates.map((c) => `<li><b>${esc(c.name)}</b><span>${esc(c.by)}, ${esc(c.date)}</span></li>`).join('')}</ul></section>
  <section class="r-sec sun" id="r-kontak"><h2>Kontak</h2><ul class="calls">${liveContacts.map((c) => `<li><a href="${esc(c.href)}" ${c.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><b>${esc(c.label)}</b><span>${esc(c.value)}</span></a></li>`).join('')}</ul></section>`;
