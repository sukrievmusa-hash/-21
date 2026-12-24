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
// Мягкие отражения на корпусе: светлые полосы, как от окон
{
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#15181a'; g.fillRect(0, 0, 256, 128);
  g.filter = 'blur(5px)';
  [[30, 18, 26, 74, '#fff'], [112, 10, 40, 30, '#dfe8ea'], [196, 24, 18, 70, '#9fe6ee'], [160, 60, 12, 50, '#ffd9a6']].forEach(([x, y, w, h, f]) => { g.fillStyle = f; g.fillRect(x, y, w, h); });
  const e = new T.CanvasTexture(c); e.mapping = T.EquirectangularReflectionMapping; e.colorSpace = T.SRGBColorSpace;
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); e.dispose();
  scene.environmentIntensity = 0.7;
}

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
// Картинка всегда рисуется точка в точку под экран посетителя, поэтому буквы не мылятся
let sharp = 0;
const sheets = new Set();
function sheet(w, h) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const s = { g, w, h, mesh: new T.Mesh(new T.PlaneGeometry(w / U, h / U), new T.MeshBasicMaterial({ transparent: true })) };
  s.fit = () => {
    if (s.map) s.map.dispose();
    c.width = Math.round(w * sharp); c.height = Math.round(h * sharp);
    g.setTransform(sharp, 0, 0, sharp, 0, 0); g.textBaseline = 'middle';
    s.map = new T.CanvasTexture(c);
    s.map.colorSpace = T.SRGBColorSpace; s.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    s.map.generateMipmaps = false; s.map.minFilter = T.LinearFilter;
    s.mesh.material.map = s.map; s.mesh.material.needsUpdate = true;
  };
  if (sharp) s.fit();
  sheets.add(s);
  return s;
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
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 5, curveSegments: 22 });
  g.translate(0, 0, -depth - 0.03); // лицевая сторона ровно на нуле
  return new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
}

/* ---------- Телефон ---------- */
const PW = 290, PH = 560;
const phone = new T.Group(), screen = sheet(PW, PH), B = 8; // B: чёрная рамка вокруг экрана
screen.mesh.position.z = 0.006;
phone.add(plate(PW / U, PH / U, 0.4, 0.26, '#8A9095', 0.26, 0.9), screen.mesh);
[[1.2, 0.7], [0.2, 0.45]].forEach(([y, h]) => { const b = new T.Mesh(new T.BoxGeometry(0.05, h, 0.09), new T.MeshStandardMaterial({ color: '#8A9095', roughness: 0.26, metalness: 0.9 })); b.position.set(PW / U / 2 + 0.03, y, -0.14); phone.add(b); });
world.add(phone);

let spots = []; // где в чате стоят вопросы клиента, туда они и летят
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
function ticks(g, x, y) {
  g.strokeStyle = '#0A8C9A'; g.lineWidth = 1.3; g.lineCap = g.lineJoin = 'round';
  [0, 4].forEach((d) => { g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + 2.6, y + 2.8); g.lineTo(x + d + 8, y - 3.2); g.stroke(); });
}
function chat() {
  const { g } = screen, w = PW - B * 2, h = PH - B * 2;
  g.clearRect(0, 0, PW, PH);
  pill(g, 0, 0, PW, PH, 40, '#050505');
  g.save(); g.translate(B, B); g.beginPath(); g.roundRect(0, 0, w, h, 33); g.clip();
  g.fillStyle = '#E6EAEB'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#101213'; g.fillRect(0, 0, w, 84);
  // Строка состояния: время, вырез, сеть и батарея
  g.textAlign = 'left'; g.fillStyle = '#fff'; font(g, 12, 600); g.fillText('23:12', 24, 17);
  pill(g, w / 2 - 32, 8, 64, 18, 9, '#000');
  [4, 6, 8, 10].forEach((b, i) => pill(g, w - 60 + i * 4.5, 22 - b, 3, b, 1, '#fff'));
  g.strokeStyle = '#8A9093'; g.lineWidth = 1; g.beginPath(); g.roundRect(w - 38, 12, 19, 10, 3); g.stroke(); pill(g, w - 36, 14, 12, 6, 1.5, '#fff');
  // Шапка чата
  g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(19, 50); g.lineTo(13, 56); g.lineTo(19, 62); g.stroke();
  pill(g, 28, 39, 34, 34, 17, '#00C2D4');
  g.textAlign = 'center'; g.fillStyle = '#001A1D'; font(g, 17, 700); g.fillText(name[0].toUpperCase(), 45, 57);
  g.textAlign = 'left'; g.fillStyle = '#fff'; font(g, 16, 600);
  let n = name; while (g.measureText(n).width > w - 84) n = n.replace('…', '').slice(0, -1) + '…';
  g.fillText(n, 71, 49);
  const typing = story.talk.some((q, i) => t > reply(i) - 0.7 && t < reply(i));
  g.fillStyle = typing ? '#5FE0EC' : '#A9AFB2'; font(g, 12); g.fillText(typing ? 'печатает…' : 'бот в WhatsApp', 71, 67);
  let y = 95; spots = [];
  const say = (text, mine, at) => {
    font(g, 15);
    const lines = wrap(g, text, w * 0.72 - 22), meta = mine ? 56 : 41, lw = lines.map((l) => g.measureText(l).width), lastW = lw[lw.length - 1];
    // Время встаёт в последнюю строку, если для него есть место
    const bw = Math.max(...lw, Math.min(w * 0.72, lastW + meta + 6)) + 22, own = lastW + meta + 6 > bw - 22, bh = lines.length * 19 + 13 + (own ? 13 : 0), x = mine ? w - 12 - bw : 12;
    if (!mine) spots.push([x + bw / 2 - w / 2, h / 2 - y - bh / 2]);
    const a = still ? 1 : out((t - at) / 0.28), dy = (1 - a) * 10;
    if (a > 0) {
      g.globalAlpha = a;
      g.shadowColor = 'rgba(0,20,25,.16)'; g.shadowBlur = 2 * sharp; g.shadowOffsetY = sharp;
      g.fillStyle = mine ? '#C4F3F7' : '#fff'; g.beginPath(); g.roundRect(x, y + dy, bw, bh, mine ? [13, 13, 3, 13] : [13, 13, 13, 3]); g.fill();
      g.shadowColor = 'transparent';
      font(g, 15); g.fillStyle = '#0B0B0B'; lines.forEach((l, i) => g.fillText(l, x + 11, y + dy + 16.5 + i * 19));
      font(g, 10.5); g.fillStyle = mine ? '#3F6A70' : '#6B7073'; g.fillText('23:12', x + bw - meta + 4, y + dy + bh - 9);
      if (mine) ticks(g, x + bw - 21, y + dy + bh - 9);
      g.globalAlpha = 1;
    } else if (mine && t > at - 0.7) { // бот печатает
      pill(g, w - 66, y, 54, 32, 13, '#C4F3F7');
      for (let k = 0; k < 3; k++) { g.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - k * 0.9)); pill(g, w - 52 + k * 10, y + 13, 6, 6, 3, '#0A5A62'); }
      g.globalAlpha = 1;
    }
    y += bh + (mine ? 9 : 5);
  };
  story.talk.forEach(([q, a], i) => { say(q, false, land(i)); say(a, true, reply(i)); });
  pill(g, 10, h - 52, w - 66, 38, 19, '#fff');
  g.fillStyle = '#6B7073'; font(g, 14); g.fillText('Сообщение', 26, h - 32);
  pill(g, w - 48, h - 52, 38, 38, 19, '#00C2D4');
  g.fillStyle = '#001A1D'; g.beginPath(); g.moveTo(w - 36, h - 41); g.lineTo(w - 20, h - 33); g.lineTo(w - 36, h - 25); g.lineTo(w - 33, h - 33); g.closePath(); g.fill();
  pill(g, w / 2 - 42, h - 7, 84, 3.5, 2, '#0B0B0B');
  g.restore();
  screen.map.needsUpdate = true;
}
// Что сейчас видно в чате: пока ключ тот же, рисовать заново не нужно
function key() {
  let k = '';
  story.talk.forEach((q, i) => {
    [land(i), reply(i)].forEach((at) => { k += t < at ? 0 : t < at + 0.28 ? t : 1; });
    if (t > reply(i) - 0.7 && t < reply(i)) k += 'п' + Math.floor(t * 15);
  });
  return k;
}

/* ---------- Готовая заявка ---------- */
const CW = 270, CH = 178, cards = [];
function card(i) {
  const c = new T.Group(), s = sheet(CW, CH);
  s.mesh.position.z = 0.03;
  c.add(plate(CW / U, CH / U, 0.14, 0.08, i ? '#C9CCCE' : '#FFFFFF', 0.6, 0), s.mesh);
  // Тень под заявкой, чтобы она отрывалась от телефона
  const d = document.createElement('canvas'); d.width = 256; d.height = 180;
  const g = d.getContext('2d'); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26; g.shadowOffsetX = 400; g.fillRect(40 - 400, 40, 176, 100);
  const sh = new T.Mesh(new T.PlaneGeometry(CW / U * 1.45, CH / U * 1.75), new T.MeshBasicMaterial({ map: new T.CanvasTexture(d), transparent: true, depthWrite: false }));
  sh.position.set(0, -0.12, -0.16); sh.visible = !i;
  c.add(sh);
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
  const w = Math.ceil(g0.measureText(text).width) + 36, h = 44, b = new T.Group(), s = sheet(w, h), [bg, ink] = COLORS[n % 4];
  s.mesh.position.z = 0.03;
  const p = plate(w / U, h / U, 0.14, 0.12, bg, 0.42, 0.05);
  // Хвостик сообщения
  const tail = new T.Shape(); tail.moveTo(0, 0); tail.lineTo(-0.14, -0.1); tail.lineTo(0.2, -0.1); tail.lineTo(0.2, 0.06); tail.closePath();
  const tm = new T.Mesh(new T.ExtrudeGeometry(tail, { depth: 0.12, bevelEnabled: false }), p.material);
  tm.position.set(-w / U / 2, -h / U / 2 + 0.08, -0.13);
  b.add(p, tm, s.mesh);
  const draw = () => { s.g.clearRect(0, 0, w, h); s.g.textAlign = 'center'; s.g.fillStyle = ink; font(s.g, 17, 600); s.g.fillText(text, w / 2, h / 2 + 1); s.map.needsUpdate = true; };
  if (sharp) draw();
  world.add(b);
  return { b, draw, w, free: () => { world.remove(b); sheets.delete(s); b.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } };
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
  if (sharp) fill();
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
let narrow = false, time = 0, px = 0, py = 0, drawn = '';
const v = new T.Vector3();
function pose() {
  const now = key();
  if (now !== drawn) { drawn = now; chat(); }
  const done = ease((t - CARD) / 1.1), at = narrow ? TIGHT : WIDE;
  phone.rotation.set(0.04 + py * 0.08, (narrow ? 0.12 : 0.24) + Math.sin(time * 0.5) * (narrow ? 0.025 : 0.04) + px * 0.2, -0.02);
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

let ratio = Math.min(devicePixelRatio, 3), slow = 0, count = 0;
function size() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  narrow = w < 900;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = h / U / 2 / Math.tan(FOV * Math.PI / 360);
  camera.updateProjectionMatrix();
  left.visible = narrow || w > 1180; // на планшете скобка легла бы на текст
  // На компьютере телефон справа от текста, на телефоне под формой
  const k = narrow ? 0.86 : Math.min(1.08, (h - 90) / PH), form = document.getElementById('nameForm').getBoundingClientRect(), top = form.bottom - box.getBoundingClientRect().top + 16;
  world.scale.setScalar(k);
  world.position.set(narrow ? 0 : (Math.min(w * 0.7, w - 330 * k) - w / 2) / U, narrow ? (h / 2 - top - PH * k / 2) / U : 0, 0);
  // Плотность картинок под настоящий размер телефона на экране
  const d = Math.min(4, Math.max(1.5, k * ratio * 1.08));
  if (Math.abs(d - sharp) > 0.05) { sharp = d; sheets.forEach((s) => s.fit()); redraw(); }
  show();
}
function redraw() { asks.concat(others).forEach((o) => o.draw()); fill(); drawn = ''; }
function show() { pose(); renderer.render(scene, camera); }

let seen = true, last = 0, raf = 0;
function frame(now) {
  raf = 0;
  const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016);
  // Слабому телефону немного снижаем чёткость, но не ниже двух точек на пиксель
  if (ratio > 2 && gap < 250 && ++count > 20) { slow += (gap - slow) * 0.04; if (count > 90 && slow > 28) { ratio = 2; size(); } }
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
  on = true; drawn = '';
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
Promise.all([500, 600, 700].map((w) => document.fonts.load(w + ' 17px "Golos Text"', 'Привет Қанша ұ'))).then(() => { cast(); redraw(); show(); }).catch(() => {});
