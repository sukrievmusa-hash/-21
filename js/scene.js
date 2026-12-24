// Первый экран: вопросы клиентов влетают в 3D-телефон, бот отвечает, из чата выходит готовая заявка.
import * as T from '../vendor/three/three.module.min.js';

const box = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
box.appendChild(renderer.domElement);

// Единица сцены равна 100 пикселям страницы, поэтому всё расставляем в пикселях
const U = 100, FOV = 28;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, 0.1, 200), world = new T.Group();
scene.add(world, new T.HemisphereLight(0xffffff, 0x4a4f55, 2.4));
const sun = new T.DirectionalLight(0xffffff, 2.6);
sun.position.set(-4, 7, 9);
scene.add(sun);

/* ---------- Рассказ ---------- */
// Примеры разговоров: общий, доставка еды, салон
const STORY = [
  { talk: [['Сколько стоит?', 'Здравствуйте! Подскажу цену. На какой день вам нужно?'], ['Можно на завтра?', 'Можно. Утром или после обеда?'], ['Утром', 'Записал. Передаю менеджеру.']], card: ['Узнать цену', 'Завтра утром'] },
  { talk: [['Есть доставка?', 'Здравствуйте! Да. Что вам привезти?'], ['Сет на двоих', 'Принял. К какому времени?'], ['К семи вечера', 'Записал. Передаю на кухню.']], card: ['Сет на двоих', 'Сегодня к 19:00'] },
  { talk: [['Есть места на субботу?', 'Здравствуйте! Есть. На какую услугу?'], ['Стрижка', 'Утром или вечером?'], ['Утром', 'Записал. Ждём вас в субботу.']], card: ['Стрижка', 'Суббота, утро'] }
];
const FLY = 0.9, ROUND = 2.3;
const land = (i) => FLY + i * ROUND, reply = (i) => land(i) + 1.05; // когда вопрос попал в чат и когда бот ответил
const HOLD = land(0) + 0.25, CARD = reply(2) + 0.6, END = CARD + 1.4;
let story = STORY[0], name = 'Ваш бизнес', t = still ? END : 0, on = still;

/* ---------- Рисование на картинках ---------- */
const font = (g, s, w = 500) => { g.font = w + ' ' + s + 'px "Golos Text", system-ui, sans-serif'; };
function sheet(w, h, k) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'), map = new T.CanvasTexture(c);
  g.scale(k, k); g.textBaseline = 'middle';
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return { g, map, w, h, mesh: new T.Mesh(new T.PlaneGeometry(w / U, h / U), new T.MeshBasicMaterial({ map, transparent: true })) };
}
function pill(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function wrap(g, s, max) {
  const out = [''];
  s.split(' ').forEach((w) => { const l = (out[out.length - 1] + ' ' + w).trim(); if (g.measureText(l).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = l; });
  return out;
}
// Скруглённая пластина
function plate(w, h, r, depth, color, rough = 0.45, metal = 0.1) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth - 0.025); // лицевая сторона ровно на нуле
  return new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
}

/* ---------- Телефон ---------- */
const PW = 290, PH = 560;
const phone = new T.Group(), screen = sheet(PW - 14, PH - 14, 2.5);
screen.mesh.position.z = 0.006;
phone.add(plate(PW / U, PH / U, 0.4, 0.26, '#5A5F64', 0.3, 0.55), screen.mesh);
[[1.2, 0.7], [0.2, 0.45]].forEach(([y, h]) => { const b = new T.Mesh(new T.BoxGeometry(0.05, h, 0.09), new T.MeshStandardMaterial({ color: '#5A5F64', roughness: 0.3, metalness: 0.55 })); b.position.set(PW / U / 2 + 0.03, y, -0.14); phone.add(b); });
world.add(phone);

let spots = []; // где в чате стоят вопросы клиента, туда они и летят
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
function chat() {
  const { g, w, h } = screen;
  g.clearRect(0, 0, w, h);
  g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 34); g.clip();
  g.fillStyle = '#E4E7E8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0B0B0B'; g.fillRect(0, 0, w, 74);
  pill(g, w / 2 - 34, 9, 68, 15, 8, '#2B2D30');
  pill(g, 14, 32, 32, 32, 16, '#00C2D4');
  g.textAlign = 'center'; g.fillStyle = '#001A1D'; font(g, 16, 700); g.fillText(name[0].toUpperCase(), 30, 49);
  g.textAlign = 'left'; g.fillStyle = '#fff'; font(g, 16, 600);
  let n = name; while (g.measureText(n).width > w - 74) n = n.slice(0, -2) + '…';
  g.fillText(n, 56, 41);
  g.fillStyle = '#9DA3A6'; font(g, 12); g.fillText('бот в WhatsApp', 56, 59);
  let y = 86; spots = [];
  const say = (text, mine, at) => {
    font(g, 15);
    const lines = wrap(g, text, w * 0.7), bw = Math.max(...lines.map((l) => g.measureText(l).width)) + 24, bh = lines.length * 19 + 15, x = mine ? w - 12 - bw : 12;
    if (!mine) spots.push([x + bw / 2 - w / 2, h / 2 - y - bh / 2]);
    const a = out((t - at) / 0.3);
    if (a > 0) {
      g.globalAlpha = a;
      pill(g, x, y + (1 - a) * 10, bw, bh, 13, mine ? '#BDEFF4' : '#fff');
      g.fillStyle = '#0B0B0B'; lines.forEach((l, i) => g.fillText(l, x + 12, y + (1 - a) * 10 + 17.5 + i * 19));
      g.globalAlpha = 1;
    } else if (mine && t > at - 0.7) { // бот печатает
      pill(g, w - 64, y, 52, 30, 13, '#BDEFF4');
      for (let k = 0; k < 3; k++) { g.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - k * 0.9)); pill(g, w - 50 + k * 10, y + 12, 6, 6, 3, '#0A5A62'); }
      g.globalAlpha = 1;
    }
    y += bh + 7;
  };
  story.talk.forEach(([q, a], i) => { say(q, false, land(i)); say(a, true, reply(i)); });
  pill(g, 12, h - 50, w - 24, 36, 18, '#fff');
  g.fillStyle = '#8A9093'; font(g, 14); g.fillText('Сообщение', 28, h - 31);
  g.restore();
  screen.map.needsUpdate = true;
}

/* ---------- Готовая заявка ---------- */
const CW = 270, CH = 178, cards = [];
function card(i) {
  const c = new T.Group(), s = sheet(CW, CH, 2.5);
  s.mesh.position.z = 0.03;
  c.add(plate(CW / U, CH / U, 0.14, 0.08, i ? '#C9CCCE' : '#FFFFFF', 0.6, 0), s.mesh);
  world.add(c); cards.push({ c, s });
}
card(0); card(1); card(2);
function fill() {
  cards.forEach(({ s }, i) => {
    const { g } = s;
    g.clearRect(0, 0, CW, CH);
    if (i) return; // за первой видны только края следующих заявок
    pill(g, 16, 16, 122, 28, 5, '#EBA043');
    g.textAlign = 'left'; g.fillStyle = '#170C00'; font(g, 14, 600); g.fillText('Новая заявка', 28, 31);
    g.textAlign = 'right'; g.fillStyle = '#6B7073'; font(g, 13); g.fillText('пример', CW - 18, 31);
    g.textAlign = 'left'; g.fillStyle = '#0B0B0B'; font(g, 23, 700); g.fillText('Айгуль', 17, 73);
    [['Что', story.card[0]], ['Когда', story.card[1]]].forEach(([k, v], n) => {
      const y = 112 + n * 34;
      g.fillStyle = '#DDE0E1'; g.fillRect(17, y - 17, CW - 34, 1);
      g.fillStyle = '#6B7073'; font(g, 14); g.fillText(k, 17, y + 1);
      g.fillStyle = '#0B0B0B'; font(g, 15, 600); g.fillText(v, 74, y + 1);
    });
    s.map.needsUpdate = true;
  });
}

/* ---------- Вопросы клиентов вокруг ---------- */
const COLORS = [['#00C2D4', '#001A1D'], ['#F7F7F6', '#0B0B0B'], ['#EBA043', '#170C00'], ['#2B2D30', '#FFFFFF']];
function bubble(text, n) {
  const g0 = document.createElement('canvas').getContext('2d'); font(g0, 17, 600);
  const w = Math.ceil(g0.measureText(text).width) + 36, h = 44, b = new T.Group(), s = sheet(w, h, 2), [bg, ink] = COLORS[n % 4];
  s.mesh.position.z = 0.03;
  const p = plate(w / U, h / U, 0.14, 0.12, bg, 0.42, 0.05);
  // Хвостик сообщения
  const tail = new T.Shape(); tail.moveTo(0, 0); tail.lineTo(-0.14, -0.1); tail.lineTo(0.2, -0.1); tail.lineTo(0.2, 0.06); tail.closePath();
  const tm = new T.Mesh(new T.ExtrudeGeometry(tail, { depth: 0.12, bevelEnabled: false }), p.material);
  tm.position.set(-w / U / 2, -h / U / 2 + 0.08, -0.13);
  b.add(p, tm, s.mesh);
  const draw = () => { s.g.clearRect(0, 0, w, h); s.g.textAlign = 'center'; s.g.fillStyle = ink; font(s.g, 17, 600); s.g.fillText(text, w / 2, h / 2 + 1); s.map.needsUpdate = true; };
  draw(); world.add(b);
  return { b, draw, w, free: () => { world.remove(b); b.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } };
}
// Место каждого вопроса вокруг телефона: x, y в пикселях, глубина. Первые три говорит наш клиент
const WIDE = [[-205, 215, 0.7], [215, 150, 0.8], [-215, -95, 0.9], [225, 265, -1], [-185, 60, -1.2], [245, 20, -0.6], [-190, -235, -0.8], [235, -110, 0.3], [150, -275, 0.6], [-60, 318, -1]];
const TIGHT = [[-120, 150, 0.7], [125, 90, 0.8], [-125, -30, 0.9], [120, 190, -0.8], [-135, 70, -1], [135, 10, -0.6], [-120, -120, -0.6], [130, -75, 0.3], [90, -170, 0.6], [-40, 225, -1]];
const OTHERS = ['Kaspi принимаете?', 'Бағасы қанша?', 'Где вы находитесь?', 'Жеткізу бар ма?', 'Есть рассрочка?', 'Вы ещё работаете?', 'Ау, вы тут?'];
let asks = [];
const others = OTHERS.map((q, n) => bubble(q, n + 3));
function cast() {
  asks.forEach((a) => a.free());
  asks = story.talk.map(([q], n) => bubble(q, n));
  fill();
}

// Скобки кода < > с аватарки обнимают телефон
function bracket(color, dir) {
  const s = new T.Shape(), w = 1.5, h = 2.5, k = 0.46;
  [[w, h], [w - k, h], [0, 0], [w - k, -h], [w, -h], [k, 0]].forEach(([x, y], n) => (n ? s.lineTo(x * dir, y) : s.moveTo(x * dir, y)));
  const g = new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
  g.translate(-w / 2 * dir, 0, -0.12);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.4 }));
  world.add(m); return m;
}
const left = bracket('#00C2D4', 1), right = bracket('#EBA043', -1);

/* ---------- Кадр ---------- */
let narrow = false, time = 0, px = 0, py = 0, drawn = -1;
const v = new T.Vector3();
function pose() {
  // Чат перерисовываем, только когда в нём что-то меняется
  if (t !== drawn && (t < CARD || drawn < CARD)) { drawn = t; chat(); }
  const done = ease((t - CARD) / 1.1), at = narrow ? TIGHT : WIDE;
  phone.rotation.set(0.04 + py * 0.08, (narrow ? 0.16 : 0.26) + Math.sin(time * 0.5) * 0.05 + px * 0.2, -0.02);
  phone.position.set(narrow ? 0 : -done * 0.35, Math.sin(time * 0.7) * 0.04, 0);
  phone.updateMatrix();
  const float = (o, n, go) => {
    const [x, y, z] = at[n], k = ease(go), s = n < 3 && !still ? spots[n] : null;
    v.set(s ? s[0] / U : 0, s ? s[1] / U : (n % 2 ? 0.8 : -0.4), s ? 0.12 : -0.6).applyMatrix4(phone.matrix);
    o.b.position.set(x / U, y / U + Math.sin(time * 0.8 + n * 1.7) * 0.08, z).lerp(v, k);
    o.b.position.z += Math.sin(k * Math.PI) * (n < 3 ? 1.1 : -0.9); // наш клиент летит перед телефоном, остальные за ним, чтобы не закрывать чат
    o.b.rotation.set(Math.sin(time * 0.6 + n) * 0.12 * (1 - k), ((x < 0 ? 0.32 : -0.32) + Math.cos(time * 0.5 + n) * 0.1) * (1 - k) + phone.rotation.y * k, (n % 2 ? 0.07 : -0.07) * (1 - k));
    const size = (narrow ? 0.8 : 1) * (1 - k * 0.15) * (go >= 1 ? 0 : n < 3 ? 1 : 1 - ease((go - 0.7) / 0.3));
    o.b.visible = size > 0.01; o.b.scale.setScalar(Math.max(0.01, size));
  };
  asks.forEach((o, n) => float(o, n, (t - land(n) + FLY) / FLY));
  others.forEach((o, n) => float(o, n + 3, (t - land(1) + 0.2 - n * 0.42) / FLY));
  cards.forEach(({ c }, i) => {
    const k = ease((t - CARD - i * 0.16) / 1);
    c.visible = k > 0.001;
    const x = narrow ? 0.3 : 1.2, y = narrow ? -0.65 : -1.75;
    c.position.set(k * (x + i * 0.13) - (1 - k) * 0.1, k * (y + i * 0.17) - (1 - k) * 0.6 + Math.sin(time * 0.7 + 1) * 0.05, k * (0.95 - i * 0.22) - (1 - k) * 0.2);
    c.rotation.set(0, -0.2 * k + px * 0.12, 0.03 * k - i * 0.02);
    c.scale.setScalar(0.5 + 0.5 * k);
  });
  const far = narrow ? 1.72 : 2.3, b = narrow ? 0.8 : 1.05;
  left.scale.setScalar(b); right.scale.setScalar(b);
  left.position.set(-far, 0, -1.6); right.position.set(far, 0, -1.6);
  left.rotation.y = 0.25 + Math.sin(time * 0.4) * 0.12; right.rotation.y = -0.25 + Math.sin(time * 0.4) * 0.12;
}

let weak = false, slow = 0, count = 0;
function size() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  narrow = w < 900;
  renderer.setPixelRatio(weak ? 1 : Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = h / U / 2 / Math.tan(FOV * Math.PI / 360);
  camera.updateProjectionMatrix();
  left.visible = narrow || w > 1180; // на планшете скобка легла бы на текст
  // На компьютере телефон справа от текста, на телефоне под формой
  const k = narrow ? 0.86 : Math.min(1.08, (h - 90) / PH), form = document.getElementById('nameForm').getBoundingClientRect(), top = form.bottom - box.getBoundingClientRect().top + 16;
  world.scale.setScalar(k);
  world.position.set(narrow ? 0 : (Math.min(w * 0.7, w - 330 * k) - w / 2) / U, narrow ? (h / 2 - top - PH * k / 2) / U : 0, 0);
  show();
}
function show() { pose(); renderer.render(scene, camera); }

let seen = true, last = 0, raf = 0;
function frame(now) {
  raf = 0;
  const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016);
  // Если телефон не успевает, снижаем чёткость, а не плавность
  if (!weak && gap < 250 && ++count > 5) { slow += (gap - slow) * 0.06; if (count > 50 && slow > 25) { weak = true; size(); } }
  last = now;
  time += dt;
  const was = t;
  t = Math.min(on ? END : HOLD, t + dt);
  if (was < END && t === END) dispatchEvent(new Event('told'));
  show();
  play();
}
function play() { if (!raf && seen && !document.hidden && !still) raf = requestAnimationFrame(frame); }
function tell(again) {
  clearTimeout(auto);
  on = true; drawn = -1;
  if (still) t = END; else if (again) t = 0;
  show(); play();
}

cast();
new ResizeObserver(size).observe(box);
size();
new IntersectionObserver((x) => { seen = x[0].isIntersecting; play(); }).observe(box);
document.addEventListener('visibilitychange', play);
addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });

function setName() {
  if (!window.BIZ) return;
  name = window.BIZ; story = STORY[window.BIZ_KIND] || STORY[0];
  cast(); tell(true);
}
// Первый вопрос ждёт ответа, пока человечек не нажмёт кнопку; без него рассказ пойдёт сам
const auto = still ? 0 : setTimeout(() => tell(), 8000);
addEventListener('biz', setName);
addEventListener('show', () => tell());
box.addEventListener('click', () => { if (t === END) tell(true); }); // нажали на телефон: показать ещё раз
setName();
play();

// Шрифт сайта подгружается позже: переписываем тексты, когда он готов
Promise.all([500, 600, 700].map((w) => document.fonts.load(w + ' 17px "Golos Text"', 'Привет Қанша ұ'))).then(() => { others.forEach((o) => o.draw()); cast(); drawn = -1; show(); }).catch(() => {});
