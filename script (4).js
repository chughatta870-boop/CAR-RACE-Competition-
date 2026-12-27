'use strict';
const $ = id => document.getElementById(id);
const cv = $('game'), c = cv.getContext('2d');
const LANES = [75, 145, 215, 285], GOAL = 2000, KEY = 'carRaceBest';
const COLORS = ['#2563eb', '#f97316', '#9333ea', '#0d9488'];
let me, rivals, traffic, dist, time, running = false, last, boost, fuel, stun, spawn, road = 0, audio;

function reset() {
  me = { lane: 1, x: LANES[1], y: 480 };
  rivals = COLORS.map((col, i) => ({ col, x: LANES[i], d: 30 + i * 15, v: 62 + i * 4 + Math.random() * 4 }));
  traffic = []; dist = time = boost = stun = 0; spawn = 1; fuel = 100;
}
function beep(freq, len) {
  try {
    audio = audio || new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = 0.08;
    o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + len);
  } catch (e) {}
}
function car(x, y, col) {
  c.fillStyle = '#000';
  for (const dx of [-24, 16]) for (const dy of [-30, 14]) c.fillRect(x + dx, y + dy, 8, 18);
  c.fillStyle = col; c.fillRect(x - 19, y - 38, 38, 76);
  c.fillStyle = '#bae6fd'; c.fillRect(x - 14, y - 16, 28, 14); c.fillRect(x - 14, y + 16, 28, 9);
}
function draw() {
  c.fillStyle = '#4d7c0f'; c.fillRect(0, 0, 360, 600);
  c.fillStyle = '#374151'; c.fillRect(40, 0, 280, 600);
  for (let y = -60 + road % 60; y < 600; y += 60) {
    c.fillStyle = '#fff';
    for (const x of [110, 180, 250]) c.fillRect(x - 2, y, 4, 30);
    c.fillStyle = '#dc2626'; c.fillRect(32, y, 8, 30); c.fillRect(320, y, 8, 30);
  }
  const finish = me.y - (GOAL - dist) * 8;
  if (finish > -20) for (let i = 0; i < 28; i++) {
    c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(40 + i * 10, finish, 10, 16);
  }
  traffic.forEach(t => car(t.x, t.y, '#d1d5db'));
  rivals.forEach(r => car(r.x, me.y - (r.d - dist) * 8, r.col));
  car(me.x, me.y, '#dc2626');
  c.fillStyle = '#000'; c.fillRect(10, 10, 104, 12);
  c.fillStyle = '#facc15'; c.fillRect(12, 12, fuel, 8);
}
const position = () => 1 + rivals.filter(r => r.d > dist).length;
function update(dt) {
  time += dt;
  const on = boost && fuel > 0;
  fuel = Math.max(0, Math.min(100, fuel + (on ? -35 : 5) * dt));
  stun = Math.max(0, stun - dt);
  const speed = stun ? 30 : on ? 100 : 70;
  dist += speed * dt; road += speed * 8 * dt;
  me.x += (LANES[me.lane] - me.x) * Math.min(1, dt * 14);
  rivals.forEach(r => r.d += r.v * dt);
  spawn -= dt;
  if (spawn <= 0) {
    traffic.push({ x: LANES[Math.random() * 4 | 0], y: -60 });
    spawn = 0.65 + Math.random() * 0.5;
  }
  traffic.forEach(t => {
    t.y += speed * 4 * dt;
    if (!t.hit && Math.abs(t.x - me.x) < 36 && Math.abs(t.y - me.y) < 70) {
      t.hit = true; stun = 1.2; beep(100, 0.3);
      if (navigator.vibrate) navigator.vibrate(150);
    }
  });
  traffic = traffic.filter(t => t.y < 660);
  $('pos').textContent = `Position ${position()}/5`;
  $('dist').textContent = `${Math.min(GOAL, dist | 0)} / ${GOAL} m`;
  $('time').textContent = `${time.toFixed(1)} s`;
  if (dist >= GOAL) end();
}
function loop(now) {
  if (!running) return;
  update(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now;
  draw();
  if (running) requestAnimationFrame(loop);
}
function scores() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
}
function showBoard(list) {
  $('board').replaceChildren(...list.map(s => {
    const li = document.createElement('li');
    li.textContent = `${s.n}: ${s.t} s`;
    return li;
  }));
}
function end() {
  running = false; boost = 0;
  const p = position(), n = $('name').value.trim() || 'Player';
  const list = [...scores(), { n, t: +time.toFixed(1) }].sort((a, b) => a.t - b.t).slice(0, 5);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  showBoard(list);
  $('msg').textContent = p === 1 ? `Mubarak ${n}! Aap jeet gaye (${time.toFixed(1)} s)` : `${n}, aap number ${p} par aaye. Dobara koshish karein!`;
  $('start').textContent = 'Race again';
  $('menu').hidden = false;
  beep(p === 1 ? 880 : 220, 0.5);
}
function start() {
  reset(); $('menu').hidden = true; $('name').blur();
  running = true; last = performance.now(); beep(520, 0.2);
  requestAnimationFrame(loop);
}
const move = d => { if (running) me.lane = Math.max(0, Math.min(3, me.lane + d)); };
$('start').onclick = start;
$('left').onpointerdown = () => move(-1);
$('right').onpointerdown = () => move(1);
$('nitro').onpointerdown = () => boost = 1;
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => boost = 0);
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') move(-1);
  if (e.key === 'ArrowRight') move(1);
  if (e.key === 'ArrowUp') boost = 1;
});
addEventListener('keyup', e => { if (e.key === 'ArrowUp') boost = 0; });
reset(); draw(); showBoard(scores());
if (new URLSearchParams(location.search).get('action') === 'start') start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
