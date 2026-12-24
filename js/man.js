// Человечек-подсказчик: стикман без лица. Ходит по нижнему краю, показывает рукой, что нажать,
// а его можно ткнуть, поднять и бросить. Когда ничего не происходит, стоит и не тратит кадры.
(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const box = document.createElement('div');
box.id = 'man'; box.hidden = true;
box.innerHTML = '<div id="manSay" role="status" hidden><span></span><button type="button" hidden>Спрятать</button></div>';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', '-50 -104 100 108'); svg.setAttribute('aria-hidden', 'true');
box.append(svg);
document.body.append(box);
const say = box.firstChild, text = say.firstChild, bye = say.lastChild;

/* ---------- Рисунок: сначала белый контур всех частей, поверх сами части ---------- */
const parts = {};
const shape = (g, name, cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); g.append(p); (parts[name] = parts[name] || []).push(p); };
const fig = document.createElementNS(NS, 'g');
svg.append(fig);
['armB', 'legB', 'legF', 'footB', 'footF', 'body', 'head', 'armF'].forEach((n) => shape(fig, n, 'line'));
['armB', 'legB', 'footB', 'legF', 'footF'].forEach((n) => shape(fig, n, n.slice(0, 4) === 'foot' ? 'foot' : 'limb'));
shape(fig, 'body', 'shirt'); shape(fig, 'head', 'head'); shape(fig, 'hair', 'hair'); shape(fig, 'armF', 'edge'); shape(fig, 'armF', 'limb');
const put = (n, d) => parts[n].forEach((p) => p.setAttribute('d', d));

// Углы: 0 вниз, плюс вперёд. bend сгибает колено назад, а локоть вперёд
const STAND = { lean: 0, head: 0, lf: 0.13, kf: 0.05, lb: -0.13, kb: 0.05, af: 0.2, ef: 0.25, ab: -0.2, eb: 0.2, turn: 0 };
const SIT = { lean: -0.12, head: 0.15, lf: 1.45, kf: 0.1, lb: 1.3, kb: 0.05, af: 0.5, ef: 0.5, ab: -0.6, eb: 0, turn: 0 };
const UP = { lean: 0, head: -0.1, lf: 0.35, kf: 0.5, lb: -0.35, kb: 0.5, af: 2.6, ef: 0.2, ab: -2.6, eb: -0.2, turn: 0 };
let now = { ...STAND }, aim = { ...STAND };
const f = (n) => n.toFixed(1);
function draw() {
  const P = now, step = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
  const leg = (a, k) => { const n = step(0, 0, a, 18), s = step(n[0], n[1], a - k, 18); return [n, s]; };
  const F = leg(P.lf, P.kf), B = leg(P.lb, P.kb);
  const hip = -Math.max(F[1][1], B[1][1], F[0][1], B[0][1], 7) - 2.5; // самая низкая точка стоит на полу
  const L = ([n, s]) => `M0 ${f(hip)}L${f(n[0])} ${f(n[1] + hip)}L${f(s[0])} ${f(s[1] + hip)}`;
  const foot = ([, s], a) => `M${f(s[0])} ${f(s[1] + hip)}l${f(Math.cos(a) * 7)} ${f(-Math.sin(a) * 7)}`;
  put('legF', L(F)); put('legB', L(B)); put('footF', foot(F, P.lf - P.kf)); put('footB', foot(B, P.lb - P.kb));
  const up = (x, y) => [x * Math.cos(P.lean) + y * Math.sin(P.lean), hip + x * Math.sin(P.lean) - y * Math.cos(P.lean)];
  const pt = (x, y) => up(x, y).map(f).join(' ');
  put('body', `M${pt(-6, 28)}Q${pt(0, 32)} ${pt(6, 28)}L${pt(9, -8)}Q${pt(0, -11)} ${pt(-9, -8)}Z`);
  const arm = (a, e, sh) => { const n = step(sh[0], sh[1], a, 14), s = step(n[0], n[1], a + e, 14); return `M${f(sh[0])} ${f(sh[1])}L${f(n[0])} ${f(n[1])}L${f(s[0])} ${f(s[1])}`; };
  put('armF', arm(P.af, P.ef, up(4, 24))); put('armB', arm(P.ab, P.eb, up(-4, 24)));
  const [hx, hy] = up(0, 42).map(Number), at = `translate(${f(hx)} ${f(hy)}) rotate(${f((P.head + P.lean) * 57.3)})`;
  put('head', 'M-12 0A12 12 0 1 1 12 0A12 12 0 1 1 -12 0Z');
  put('hair', 'M-13 -1C-15 -11 -8 -16 2 -15C10 -15 14 -10 12.5 -4L7 -8L1 -9.5L-7 -7L-10 -4ZM-12 3L-7 7L0 8.5L7 7L12 3C12 11 7 17 0 18C-7 17 -12 11 -12 3Z'); // причёска и борода с аватарки, лица нет
  parts.head.concat(parts.hair).forEach((p) => p.setAttribute('transform', at));
  fig.setAttribute('transform', `scale(${side} 1) rotate(${f(P.turn * 57.3)} 0 -40)`);
}

/* ---------- Движение ---------- */
let x = -60, h = 0, vx = 0, vy = 0, side = 1, goal = null, mode = 'idle', step = 0, clock = 0, then = null, target = null, raf = 0, last = 0, until = 0;
const W = () => document.documentElement.clientWidth;
const place = () => { box.style.transform = `translate3d(${f(x)}px,${f(-h)}px,0)`; };
function pointAt() {
  // Рука тянется точно к кнопке, даже если страницу немного прокрутили
  const r = target.getBoundingClientRect(), k = svg.clientHeight / 108, dx = r.left + r.width / 2 - x, dy = innerHeight - 66 * k - (r.top + r.height / 2);
  side = dx < 0 ? -1 : 1;
  const a = Math.max(1.3, Math.min(2.45, Math.PI - Math.atan2(Math.abs(dx), dy))); // рука не закрывает голову
  aim = { ...STAND, af: a, ef: 0, ab: -0.5, eb: 0.9, lean: 0.05, head: -0.2 };
}
function frame(t) {
  raf = 0;
  const dt = Math.min(0.04, (t - last) / 1000 || 0.016);
  last = t; clock += dt;
  let busy = true;
  if (mode === 'walk') {
    const d = goal - x, v = Math.max(110, Math.min(420, Math.abs(d) * 1.1)), move = Math.min(Math.abs(d), v * dt);
    side = d < 0 ? -1 : 1; x += side * move; step += move / 15;
    const s = Math.sin(step), c = Math.cos(step), big = 0.42 + v / 1400;
    aim = { ...STAND, lean: 0.06 + v / 2600, lf: s * big, kf: Math.max(0, c) * 0.9, lb: -s * big, kb: Math.max(0, -c) * 0.9, af: -s * 0.55, ef: 0.45, ab: s * 0.55, eb: 0.45 };
    if (Math.abs(goal - x) < 1) { mode = 'idle'; aim = STAND; if (then) { const g = then; then = null; g(); } }
  } else if (mode === 'point') {
    pointAt();
    if (clock > until) aside();
  } else if (mode === 'held') {
    const s = Math.sin(clock * 11);
    aim = { ...UP, lf: 0.3 + s * 0.5, kf: 0.5, lb: -0.1 - s * 0.5, kb: 0.6, af: 2.5 + s * 0.3, ab: -2.5 + s * 0.3, turn: Math.max(-0.7, Math.min(0.7, vx / 1300)) * side };
    vx *= 0.9;
  } else if (mode === 'air') {
    vy -= 2100 * dt; x += vx * dt; h += vy * dt;
    if (x < 26 || x > W() - 26) { x = Math.max(26, Math.min(W() - 26, x)); vx *= -0.55; }
    if (h <= 0) {
      h = 0;
      if (vy < -520) { vy *= -0.32; vx *= 0.5; hard = true; } else {
        vx = vy = 0;
        if (hard) { mode = 'sit'; until = clock + 1.1; aim = { ...SIT }; talk(next(LAND)); } else aside();
        hard = false;
      }
    }
  } else if (mode === 'sit') {
    if (clock > until) aside();
  } else busy = false;
  const k = calm ? 1 : 1 - Math.exp(-dt * (mode === 'walk' ? 26 : 13));
  let rest = 0;
  for (const n in now) { const d = aim[n] - now[n]; now[n] += d * k; rest += Math.abs(d); }
  draw(); place(); if (!say.hidden) seat();
  if (busy || rest > 0.01) go();
}
// Подсказал и отошёл к краю, чтобы не стоять на тексте
function aside() {
  goal = x < W() / 2 ? 28 : W() - 28;
  if (calm) x = goal;
  mode = 'walk';
}
const go = () => { if (!raf && !box.hidden) { raf = requestAnimationFrame(frame); } };
let hard = false;

/* ---------- Реплики ---------- */
const turn = new Map(), next = (list) => { const n = turn.get(list) || 0; turn.set(list, n + 1); return list[n % list.length]; };
const POKE = ['Щекотно!', 'Эй, я работаю', 'Меня можно поднять и бросить', 'Всё, я присел'];
const LAND = ['Ух!', 'Я летал!', 'Ещё раз?', 'Мягкая посадка'];
let quiet = 0;
function seat() { // реплика над головой и всегда внутри экрана
  const w = say.offsetWidth, l = Math.max(10 - x, Math.min(W() - 10 - w - x, -w / 2));
  say.style.left = f(l) + 'px'; say.style.setProperty('--tail', f(-l) + 'px');
}
function talk(t, ms = 2200, hide = false) {
  text.textContent = t; bye.hidden = !hide; say.hidden = false; seat();
  clearTimeout(quiet); quiet = setTimeout(() => { say.hidden = true; }, ms);
}
bye.onclick = () => { box.remove(); io.disconnect(); clearTimeout(quiet); box.hidden = true; };

/* ---------- Подсказки: каждая один раз, когда кнопка уже на экране ---------- */
const HINTS = [
  ['#nameForm .b', 'Впишите название и нажмите сюда'], ['#ans', 'Отвечайте боту этими кнопками'], ['#sw', 'Нажмите «С CRM»'],
  ['#ten', 'Было 1 из 10, стало 4 из 10'], ['#crmDemo', 'Откройте CRM и понажимайте'], ['.sites a', 'Нажмите на сайт, он откроется'], ['#perDay', 'Подвигайте ползунок'], ['#write', 'Написать Мусе можно здесь']
];
function guide(el, t) {
  const r = el.getBoundingClientRect(), c = r.left + r.width / 2, m = 44;
  target = el;
  goal = Math.max(m, Math.min(W() - m, c + (c > W() / 2 ? -1 : 1) * Math.min(150, W() * 0.24)));
  const show = () => { mode = 'point'; until = clock + 4.5; talk(t, 4500); go(); };
  if (calm || Math.abs(goal - x) < 40) { if (calm) x = goal; show(); } else { say.hidden = true; mode = 'walk'; then = show; go(); }
}
let ready = false, wait = 0;
const seen = new Set();
function check() {
  if (!ready || mode === 'held' || mode === 'air' || (mode === 'walk' && then)) return;
  for (const [q, t] of HINTS) {
    const el = document.querySelector(q);
    if (!el || seen.has(q)) continue;
    const r = el.getBoundingClientRect();
    if (r.top > 70 && r.top < innerHeight * 0.72 && r.height) { seen.add(q); return guide(el, t); }
  }
}
// Ждём, пока прокрутка остановится: на ходу человечек не мешает
const later = () => { clearTimeout(wait); wait = setTimeout(check, 450); };
const io = { disconnect: () => { removeEventListener('scroll', later); clearTimeout(wait); ready = false; } };
addEventListener('scroll', later, { passive: true });
addEventListener('resize', () => { if (x > W() - 26) { x = W() - 44; place(); } });

/* ---------- Ему можно помешать ---------- */
let press = null, pokes = 0;
svg.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  e.preventDefault(); svg.setPointerCapture(e.pointerId);
  press = { x: e.clientX, y: e.clientY, dx: x - e.clientX, dy: h + e.clientY, t: e.timeStamp, far: false };
});
svg.addEventListener('pointermove', (e) => {
  if (!press) return;
  if (!press.far && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) return;
  if (!press.far) { press.far = true; mode = 'held'; then = null; vx = vy = 0; talk('Э, отпустите!', 1600); svg.classList.add('held'); press.lx = e.clientX; press.ly = e.clientY; press.t = e.timeStamp; }
  const dt = Math.max(8, e.timeStamp - press.t) / 1000;
  vx = vx * 0.5 + (e.clientX - press.lx) / dt * 0.5; vy = vy * 0.5 + (press.ly - e.clientY) / dt * 0.5;
  press.lx = e.clientX; press.ly = e.clientY; press.t = e.timeStamp;
  x = Math.max(20, Math.min(W() - 20, e.clientX + press.dx)); h = Math.max(0, Math.min(innerHeight - 130, press.dy - e.clientY));
  go();
});
const cap = (v) => Math.max(-1100, Math.min(1100, v));
const drop = (e) => {
  if (!press) return;
  const p = press; press = null; svg.classList.remove('held');
  if (p.far) { if (e.timeStamp - p.t > 90) vx = vy = 0; vx = cap(vx); vy = cap(vy); hard = h > 60; mode = 'air'; aim = UP; return go(); }
  if (e.type !== 'pointerup' || mode === 'air') return;
  const n = pokes++ % POKE.length; then = null;
  if (n === 3) { mode = 'sit'; until = clock + 4; aim = SIT; talk(POKE[3], 4000, true); }
  else { mode = 'air'; aim = UP; vy = 430; vx = e.clientX < x ? 70 : -70; talk(POKE[n]); }
  go();
};
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);

// Радуется, когда посетитель сделал то, что подсказали
const cheer = (t) => { if (!ready || mode === 'held' || mode === 'air') return; then = null; mode = 'air'; aim = UP; vy = 480; vx = 0; talk(t, 2600); go(); };
addEventListener('biz', () => cheer('Готово. Листайте вниз'));
document.querySelectorAll('#sw button')[1].addEventListener('click', () => cheer('Вот теперь порядок'));

// Появляется не сразу: сначала человек читает первый экран
setTimeout(() => { ready = true; box.hidden = false; draw(); place(); if (calm) { x = 44; place(); } check(); if (mode === 'idle' && x < 0) { goal = 44; mode = 'walk'; go(); } }, 2500);
})();
