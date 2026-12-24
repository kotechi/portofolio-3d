import * as THREE from 'three';
import { Comic } from './core/comic.js';
import { Input } from './core/input.js';
import { Sound } from './core/audio.js';
import { Physics } from './core/physics.js';
import { shared, paint } from './core/ink.js';
import { P } from './core/palette.js';
import { FX, starPath } from './world/fx.js';
import { Hero } from './world/hero.js';
import { buildWorld } from './world/world.js';
import { panels, panelAt, zoneAt } from './world/layout.js';
import { Tint } from './world/tint.js';
import { views, animateArt, esc } from './ui/pages.js';
import { mountSnake } from './ui/snake.js';
import { skills } from './data/content.js';

const $ = (s) => document.querySelector(s);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = THREE.MathUtils.clamp, damp = (k, dt) => 1 - Math.exp(-k * dt);
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function createGame({ calm, touch, openReader }) {
  const mobile = touch || innerWidth < 700;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.3, 900);
  const comic = new Comic($('#scene'), { mobile, calm }), sound = new Sound(), phys = new Physics();
  const fx = new FX(scene, camera), input = new Input($('#scene'), $('#stick'), $('#knob'));
  const hero = new Hero({ scene, phys, fx, sound }), tint = new Tint({ calm });
  const world = buildWorld({ scene, phys, fx, sound, mobile, emit });
  comic.resize(camera); addEventListener('resize', () => comic.resize(camera));

  let mode = 'cover', t = 0, paused = false, spot = null, panel = null, last = panels.find((p) => p.id === 'title'), intro = 0, wipe = null, talk = null, speed = 0, reveal = null, wide = 0;
  const cam = { yaw: 0, pitch: 0.25, dist: mobile ? 11 : 9.6, pos: new THREE.Vector3(), look: new THREE.Vector3(0, 1.6, 8), free: 0 };
  const from = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  hero.root.visible = false;

  /* ---------- penanda interaksi ---------- */
  const mark = fx.board(paint(256, 256, (c) => {
    starPath(c, 128, 112, 108, 82, 10); c.fillStyle = P.ink; c.fill(); c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = P.ink; c.stroke();
    c.beginPath(); c.moveTo(100, 180); c.lineTo(156, 180); c.lineTo(128, 246); c.fill();
    starPath(c, 128, 112, 98, 74, 10); c.fillStyle = P.sun; c.fill();
    c.font = '120px Bangers'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = P.ink; c.fillText(touch ? '!' : 'E', 126, 120);
  }), 1.15, 1.15, { colored: true }); mark.visible = false;

  /* ---------- HUD ---------- */
  const fill = (p, big) => (tint.has(p.id) ? p.color : `url(#tn${big})`);
  const outline = (big) => `<svg viewBox="-43 -51 86 98" aria-hidden="true"><defs><pattern id="tn${+big}" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.6" height="2.6" fill="#fff"/><circle cx="1.3" cy="1.3" r=".62" fill="#111"/></pattern></defs><rect x="-42" y="-50" width="84" height="96" fill="#fff"/>${panels.map((p) => {
    const cx = p.pts.reduce((a, q) => a + q[0] / 4, 0), cy = p.pts.reduce((a, q) => a + q[1] / 4, 0);
    return `<g data-p="${p.id}"><polygon points="${p.pts.map((q) => q.join()).join(' ')}" fill="${fill(p, +big)}"/>${big ? `<text x="${cx}" y="${cy + 1.8}">${esc(p.name)}</text>` : ''}</g>`; }).join('')}<path class="me" d="M0 -4.4 3.4 3.6 0 1.8-3.4 3.6Z"/></svg>`;
  $('#map').innerHTML = outline(false); const me = $('#map .me');
  $('#n-bug').textContent = `0/${world.bugTotal}`; $('#n-skill').textContent = `0/${Math.min(12, skills.length)}`;
  let capT = 0, toastT = 0;
  const caption = (s, sec = 2.6, hint = '') => { const c = $('#cap'); c.textContent = s; if (hint) c.append(Object.assign(document.createElement('small'), { textContent: hint })); c.classList.add('on'); capT = sec; };
  const toast = (html, sec = 3.4) => { const c = $('#toast'); c.innerHTML = html; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); toastT = sec; };
  /* ---------- hitam putih -> berwarna ---------- */
  const count = () => { $('#n-tint').textContent = `${tint.done.size}/${tint.total}`; for (const p of panels) $(`#map [data-p=${p.id}] polygon`).setAttribute('fill', fill(p, 0));
    const n = tint.done.size; $('#c-tip').textContent = !n ? 'Dunianya masih hitam putih. Jelajahi panelnya untuk memberi warna.' : n < tint.total ? `${n} dari ${tint.total} panel sudah kamu warnai. Lanjutkan sisanya.` : 'Semua panel sudah kamu warnai.'; }; count();
  function colour(at) {
    const p = zoneAt(at.x, at.z); if (!tint.paint(p.id, at.x, at.z)) return false;
    count(); wide = 2.6; sound.play('ink'); fx.boom('WARNA!', A.set(at.x, Math.max(hero.pos.y, 0) + 4.6, at.z), p.color === P.night ? P.teal : p.color, 3.5, 1.3); fx.confetti(hero.pos.clone().setY(hero.pos.y + 1.5), 50, 9);
    if (tint.done.size === tint.total) reward('Semua panel berwarna! Manganya tamat, manhuanya dimulai.');
    else caption(`${p.name} kini berwarna. ${tint.done.size} dari ${tint.total} panel.`, 3.4);
    return true;
  }
  function emit(type, d) {
    if (type === 'touch') { if (mode === 'play') colour(d); return; }
    if (type === 'skill') {
      $('#n-skill').textContent = `${d.count}/${d.total}`;
      toast(`<i style="background:${d.color}">${esc(d.skill.glyph)}</i><div><b>${esc(d.skill.name)}</b><span>${esc(d.skill.text)}</span></div>`);
      if (d.count === d.total && !hero.canDouble) { hero.canDouble = true; reward('Lompat ganda terbuka! Tekan lompat sekali lagi di udara.'); }
    }
    if (type === 'bug') {
      $('#n-bug').textContent = `${d.count}/${d.total}`;
      if (d.count === d.total) { hero.cape.visible = true; reward('Semua bug beres. Jubah emas jadi milikmu!'); } else caption(`Bug ke-${d.count} beres, sisa ${d.total - d.count}.`, 2);
    }
    colour(d.at);
  }
  const reward = (s) => { caption(s, 6); sound.play('win'); fx.confetti(hero.pos.clone().setY(hero.pos.y + 2), 90, 10); comic.u.uFlash.value = calm ? 0 : 0.7; };

  /* ---------- dialog ---------- */
  const dlg = $('#dlg'), inner = $('#dlg-in'); let stop = null, focus = null;
  function show(name, arg) {
    stop?.(); inner.innerHTML = `<button class="x btn sm" data-do="close">Tutup</button>${views[name] ? views[name](arg) : arg}`;
    stop = animateArt(inner, calm); input.enabled = false; input.keys.clear(); mode = 'dialog';
    if (!dlg.open) { dlg.showModal(); sound.play('open'); } inner.scrollTop = 0;
  }
  dlg.addEventListener('close', () => { stop?.(); stop = null; focus = null; sound.play('close'); if (mode === 'dialog') { mode = 'play'; input.enabled = true; } });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) return dlg.close();
    const g = e.target.closest('[data-go]'), d = e.target.closest('[data-do]')?.dataset.do, p = e.target.closest('[data-p]');
    if (g) { const i = +g.dataset.go; show('project', i); sound.play('open'); inner.querySelector(`[data-go]`)?.focus(); focus = world.spots.filter((s) => s.action.type === 'project')[i].focus; }
    if (d === 'reset') { tint.reset(); count(); dlg.close(); caption('Halaman kembali hitam putih.'); }
    if (d === 'close') dlg.close();
    if (d === 'snake') { stop?.(); stop = mountSnake($('#stage'), sound); e.target.closest('button').remove(); }
    if (p) { dlg.close(); travel(p.dataset.p); }
  });
  const openMap = () => { show('map', `<div class="tale mapbig"><h2 id="dlg-t">Lompat ke panel</h2><div class="mb">${outline(true)}<div class="go">${panels.map((p) => `<button class="btn sm" data-p="${p.id}">${esc(p.name)}</button>`).join('')}</div></div><p class="mb-note">${tint.done.size === tint.total ? 'Semua panel sudah berwarna.' : `${tint.done.size} dari ${tint.total} panel sudah berwarna. Periksa atau tabrak benda di dalamnya untuk mewarnai sisanya.`}${tint.done.size ? ' <button class="btn sm" data-do="reset">Ulang dari hitam putih</button>' : ''}</p></div>`); inner.querySelector('.me').setAttribute('transform', (me.getAttribute('transform') ?? '').replace('scale(1.5)', 'scale(.85)')); };
  function run(s) {
    const a = s.action, first = colour(s);
    if (a.type === 'fn') return a.fn();
    if (a.type === 'say') { talk = { ...a, i: 0 }; return speak(); }
    const open = () => { focus = s.focus; show(a.type, a.index); };
    // pertama kali: beri waktu melihat warna menyebar sebelum dialog menutupi layar
    if (!first || calm) return open();
    mode = 'reveal'; input.enabled = false; input.keys.clear(); reveal = { t: 1.7, open };
  }
  function speak() {
    const b = $('#say'); if (!talk || talk.i >= talk.lines.length) { talk = null; b.hidden = true; return; }
    b.hidden = false; b.querySelector('b').textContent = talk.who; b.querySelector('p').textContent = talk.lines[talk.i++]; sound.play('open');
  }

  /* ---------- pindah panel dengan transisi halftone ---------- */
  function travel(id) {
    const p = panels.find((q) => q.id === id); if (!p || wipe || mode === 'reveal') return;
    sound.play('wipe'); comic.u.uWipeCol.value.set(tint.has(id) ? p.color : '#0c0c0c');
    wipe = { t: 0, done: false, fn: () => { hero.teleport(...p.spawn); last = p; cam.yaw = p.spawn[2] + Math.PI; cam.pitch = 0.25; cam.look.copy(hero.pos).setY(2.3); cam.snap = true; } };
  }
  $('#map').onclick = (e) => { const p = !touch && e.target.closest('[data-p]'); p ? travel(p.dataset.p) : openMap(); $('#map').blur(); };
  $('#home').onclick = () => { mode = 'cover'; reveal = null; input.enabled = false; from.t = 0; $('#hud').hidden = true; $('#cover').classList.remove('off'); $('#cover').inert = false; };
  $('#b-read').onclick = openReader;
  const snd = () => { $('#b-snd').textContent = `Suara: ${sound.on ? 'nyala' : 'mati'}`; $('#b-snd').setAttribute('aria-pressed', sound.on); }; snd();
  $('#b-snd').onclick = () => { sound.toggle(); snd(); $('#b-snd').blur(); };
  $('#prompt').onclick = () => { if (spot) run(spot); $('#prompt').blur(); };
  $('#say button').onclick = speak;
  const jp = $('#t-jump'); jp.addEventListener('pointerdown', () => { input.press('Space'); input.hold = true; }); for (const e of ['pointerup', 'pointercancel']) jp.addEventListener(e, () => { input.hold = false; });

  function start() {
    sound.start(); sound.play('wipe'); mode = 'intro'; intro = 0; from.pos.copy(camera.position); from.look.copy(cam.look0 ?? cam.look);
    last = panels.find((p) => p.id === 'title'); hero.teleport(0, 7); hero.pos.y = 30; hero.grounded = false; hero.root.visible = true; cam.yaw = 0; cam.pitch = 0.25;
    $('#cover').classList.add('off'); $('#cover').inert = true; $('#play').blur();
  }

  /* ---------- kamera ---------- */
  function follow(dt, snap) {
    if (input.look.x || input.look.y) { cam.free = 1.6; const k = touch ? 0.0062 : 0.0045; cam.yaw -= input.look.x * k; cam.pitch = clamp(cam.pitch + input.look.y * k, 0.06, 1.25); }
    if (input.zoom) cam.dist = clamp(cam.dist + input.zoom * 0.9, 5, 20);
    cam.free -= dt; const mv = Math.hypot(hero.vel.x, hero.vel.z), diff = wrap(hero.yaw + Math.PI - cam.yaw);
    if (cam.free < 0 && mv > 2 && Math.abs(diff) < 2.5) cam.yaw += diff * dt * 0.85 * Math.min(1, mv / 7);
    A.set(hero.pos.x, Math.max(-3, hero.pos.y) + 2.3, hero.pos.z);
    cam.look.x += (A.x - cam.look.x) * (snap ? 1 : damp(12, dt)); cam.look.z += (A.z - cam.look.z) * (snap ? 1 : damp(12, dt)); cam.look.y += (A.y - cam.look.y) * (snap ? 1 : damp(6, dt));
    B.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
    const want = phys.clearDistance(cam.look, B, cam.dist * (cam.pull = (cam.pull ?? 1) + ((wide > 0 && !calm ? 1.5 : 1) - (cam.pull ?? 1)) * damp(3.2, dt))); cam.d = snap || want < (cam.d ?? 0) ? want : (cam.d ?? want) + (want - (cam.d ?? want)) * damp(4, dt);
    cam.pos.copy(cam.look).addScaledVector(B, cam.d); cam.pos.y = Math.max(cam.pos.y, 0.6);
  }
  function coverCam() {
    const wide = camera.aspect > 1.05, a = 0.42 + (calm ? 0 : Math.sin(t * 0.16) * 0.1), R = wide ? 86 : 118, h = wide ? 66 : 104;
    A.set(Math.sin(a) * R, h, Math.cos(a) * R); B.set(0, 0, wide ? -4 : 0); C.subVectors(B, A).cross(camera.up).normalize();
    B.addScaledVector(C, wide ? -25 * Math.min(1.35, camera.aspect / 1.5) : 0); if (!wide) B.y -= 30;
    cam.look0 = B.clone(); return [A, B];
  }

  /* ---------- putaran utama ---------- */
  function frame(dt) {
    t += dt; wide -= dt; tint.update(dt); input.poll(); const play = mode === 'play';
    if (mode === 'reveal' && reveal && (reveal.t -= dt) <= 0) { const { open } = reveal; reveal = null; open(); }
    if (mode !== 'cover') {
      if (mode === 'intro') { intro += dt; if (intro < (calm ? 0 : 1)) hero.pos.y = 30, hero.vel.y = 0; }
      if (play && input.hit('KeyM')) openMap();
      if (talk && (input.hit('KeyE') || input.hit('Space'))) { speak(); input.pressed.clear(); }
      hero.update(dt, t, input, cam.yaw); phys.step(dt, hero);
      if (hero.pos.y < -20 && !wipe) travel(last.id);
      if (mode === 'intro') { const k = ease(clamp(intro / (calm ? 0.01 : 1.9), 0, 1)); follow(dt, true); cam.look.y = 2.3; cam.pos.copy(cam.look).addScaledVector(B, cam.dist); camera.position.lerpVectors(from.pos, cam.pos, k); A.lerpVectors(from.look, cam.look, k); camera.lookAt(A);
        if (k >= 1 && hero.grounded) { mode = 'play'; input.enabled = true; $('#hud').hidden = false; fx.boom('TADAA!', hero.pos.clone().setY(3.8), P.teal, 3.2); fx.confetti(hero.pos.clone().setY(1), 40, 8); panel = last; caption('Suatu hari di halaman pertama…', 5, tint.has('title') ? '' : last.hint); $('#keys').classList.remove('off'); setTimeout(() => $('#keys').classList.add('off'), 11000); } }
      else if (focus) { cam.focusK = Math.min(1, (cam.focusK ?? 0) + dt * 1.6); follow(dt); camera.position.lerp(focus.pos, damp(6, dt)); cam.lk ??= cam.look.clone(); cam.lk.lerp(focus.look, damp(6, dt)); camera.lookAt(cam.lk); }
      else {
        follow(dt, cam.snap); cam.snap = false;
        if (cam.lk) { cam.lk.lerp(cam.look, damp(8, dt)); camera.position.lerp(cam.pos, damp(8, dt)); camera.lookAt(cam.lk); if (cam.lk.distanceTo(cam.look) < 0.08 && camera.position.distanceTo(cam.pos) < 0.1) cam.lk = null; }
        else { camera.position.copy(cam.pos); camera.lookAt(cam.look); }
      }
    } else { const [p, l] = coverCam(); if (from.t !== undefined && from.t < 1 && !calm) { from.t += dt / 1.4; const k = damp(4, dt); camera.position.lerp(p, k); cam.look.lerp(l, k); camera.lookAt(cam.look); if (from.t >= 1 && camera.position.distanceTo(p) > 0.4) from.t = 0.9; } else { camera.position.copy(p); camera.lookAt(l); } }

    // objek terdekat yang bisa diperiksa
    let best = null, bd = 1e9;
    if (play && !talk && !wipe) for (const s of world.spots) { const d = Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z); if (d < s.r && d < bd) { bd = d; best = s; } }
    if (best !== spot) { spot = best; $('#prompt').hidden = !spot; if (spot) $('#prompt span').textContent = spot.label; }
    mark.visible = !!spot; if (spot) { mark.position.set(hero.pos.x, hero.pos.y + 2.95 + Math.sin(t * 5) * 0.08, hero.pos.z); if (input.hit('KeyE')) run(spot); }

    if (play) {
      const p = panelAt(hero.pos.x, hero.pos.z);
      if (p && p !== panel) { if (!tint.has(p.id)) caption(p.caption || 'Panel ini masih hitam putih.', 5, p.hint); else if (p.caption && hero.grounded) caption(p.caption); last = p; } if (p) panel = p;
      me.setAttribute('transform', `translate(${hero.pos.x.toFixed(1)} ${hero.pos.z.toFixed(1)}) rotate(${(180 - THREE.MathUtils.radToDeg(hero.yaw)).toFixed(0)}) scale(1.5)`);
      if (talk && hero.vel.length() > 5) { const s = world.spots.find((q) => q.action.who === talk.who); if (Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z) > 6) { talk = null; $('#say').hidden = true; } }
    }
    if (capT > 0 && (capT -= dt) <= 0) $('#cap').classList.remove('on');
    if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').classList.remove('on');
    if (wipe) { wipe.t += dt * (calm ? 6 : 2.4); if (wipe.t >= 1 && !wipe.done) { wipe.done = true; wipe.fn(); } comic.u.uWipe.value = wipe.t < 1 ? wipe.t : Math.max(0, 2 - wipe.t); if (wipe.t >= 2) { wipe = null; comic.u.uWipe.value = 0; } }
    speed += ((play && hero.boost && Math.hypot(hero.vel.x, hero.vel.z) > 9 && !calm ? 1 : 0) - speed) * damp(6, dt);
    comic.u.uHazeK.value += ((mode === 'cover' ? 0.12 : 0.55) - comic.u.uHazeK.value) * damp(3, dt);
    comic.u.uSpeed.value = speed; comic.u.uFlash.value *= Math.exp(-dt * 5); camera.fov += ((mode === 'cover' ? 38 : (camera.aspect < 0.9 ? 56 : 42) + speed * 7) - camera.fov) * damp(5, dt); camera.updateProjectionMatrix();
    shared.uHeroPos.value.copy(hero.pos); world.update(dt, t, hero, camera); fx.update(dt, t); input.flush();
    comic.render(scene, camera, t);
  }
  let prev = performance.now();
  comic.renderer.setAnimationLoop((now) => { const raw = Math.max(0, now - prev) / 1000; prev = now; if (paused || document.hidden) return; frame(Math.min(raw, 1 / 20)); comic.adapt(raw, camera, world.sun); });
  frame(1 / 60);
  const api = { start, pause(v) { paused = v; prev = performance.now(); if (v && sound.c) sound.c.suspend(); else sound.c?.resume(); } };
  if (import.meta.env.DEV) window.__g = { ...api, hero, cam, camera, input, travel, run, world, comic, phys, frame, scene, fx, tint, state: () => ({ mode, spot: spot?.id, panel: panel?.id }) };
  return api;
}
