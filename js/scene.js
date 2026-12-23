// 3D-фон главной: сообщения летают вразнобой, затем собираются в ровный список.
import * as T from '../vendor/three/three.module.min.js';

const box = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
box.appendChild(renderer.domElement);

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(38, 1, 0.1, 80);
camera.position.z = 17;
scene.add(new T.HemisphereLight(0xffffff, 0x4a4f55, 2.6));
const sun = new T.DirectionalLight(0xffffff, 2.4);
sun.position.set(4, 7, 9);
scene.add(sun);

// Облачко сообщения со скруглёнными углами и хвостиком
function bubble(w, h, r, simple) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x - 0.16, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.lineTo(x - 0.16, y);
  const g = new T.ExtrudeGeometry(s, simple ? { depth: 0.3, bevelEnabled: false, curveSegments: 2 } : { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 });
  g.center();
  return g;
}

// Вопросы клиентов и примерные ответы бота (видны при нажатии на сообщение)
const TALK = [
  ['Сколько стоит?', 'Подскажите размеры, и я сориентирую по цене.'], ['Есть доставка?', 'Да, доставим. На какой адрес?'],
  ['Вы ещё работаете?', 'Да, принимаем заявки. Чем помочь?'], ['Можно на завтра?', 'Можно. Какое время удобно?'],
  ['Где вы находитесь?', 'Сейчас отправлю адрес и карту.'], ['Kaspi принимаете?', 'Да, можно оплатить через Kaspi.'],
  ['Есть рассрочка?', 'Расскажу условия. Что вас интересует?'], ['Можно фото работ?', 'Конечно, сейчас пришлю примеры.'],
  ['Когда перезвоните?', 'Передал менеджеру. Во сколько удобно?'], ['Бағасы қанша?', 'Өлшемін жазыңызшы, бағасын айтамын.'],
  ['Сколько ждать?', 'Уточню срок. Что вы заказываете?'], ['А замер платный?', 'Расскажу про замер. Какой у вас адрес?'],
  ['Есть места на субботу?', 'Проверяю. Вам утром или вечером?'], ['Это в наличии?', 'Проверю. Какая модель нужна?'],
  ['Можно дешевле?', 'Подберу вариант под ваш бюджет.'], ['Какая гарантия?', 'Расскажу условия. Какая услуга нужна?'],
  ['Как записаться?', 'Прямо здесь. На какой день?'], ['Жеткізу бар ма?', 'Иә, бар. Мекенжайыңызды жазыңызшы.'],
  ['Можно перенести запись?', 'Да. На какой день перенести?'], ['Какой размер выбрать?', 'Помогу. Подскажите ваши параметры.'],
  ['Сделаете до праздников?', 'Проверю график. Какой у вас объём?'], ['Во сколько открываетесь?', 'Подскажу часы работы. На какой день?'],
  ['А чек дадите?', 'Да, чек будет.'], ['Кто-нибудь ответит?', 'Да, я на связи. Чем помочь?'],
  ['Можно без предоплаты?', 'Уточню у менеджера и отвечу вам здесь.'], ['Есть другие цвета?', 'Есть. Какой цвет ищете?'],
  ['Бүгін ашықсыз ба?', 'Иә, ашықпыз. Немен көмектесейін?'], ['Сколько за 20 м²?', 'Посчитаю. Какой вариант нужен?'],
  ['Вы в Таразе?', 'Да, в Таразе. Какой у вас район?'], ['Можно самовывоз?', 'Да, можно забрать самим.'],
  ['Есть скидка на два?', 'Уточню. Что берёте?'], ['Где мой заказ?', 'Проверяю. Напишите номер заказа.'],
  ['Подскажите по составу', 'Конечно. О каком товаре речь?'], ['Можно подарочный набор?', 'Можно. На какую сумму собрать?'],
  ['Выезжаете за город?', 'Напишите, куда нужно, и я уточню.'], ['Ау, вы тут?', 'Я здесь. Слушаю вас.']
];
const AC = 4, AR = 9, CW = 512, CH = 168; // сетка текстов на одной картинке
const atlas = document.createElement('canvas');
atlas.width = AC * CW; atlas.height = AR * CH;
const map = new T.CanvasTexture(atlas);
map.colorSpace = T.SRGBColorSpace;
map.anisotropy = 4;
function write() {
  const g = atlas.getContext('2d');
  g.clearRect(0, 0, atlas.width, atlas.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  TALK.forEach(([q], n) => {
    g.font = '600 58px "Golos Text", system-ui, sans-serif';
    const x = (n % AC + 0.5) * CW, y = (Math.floor(n / AC) + 0.5) * CH, lines = [''];
    q.split(' ').forEach((w) => {
      const t = (lines[lines.length - 1] + ' ' + w).trim();
      if (g.measureText(t).width > CW - 40 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t;
    });
    const step = lines.length > 2 ? 50 : 66;
    if (lines.length > 2) g.font = '600 46px "Golos Text", system-ui, sans-serif';
    lines.forEach((l, k) => g.fillText(l, x, y + (k - (lines.length - 1) / 2) * step, CW - 24));
  });
  map.needsUpdate = true;
}
write();

const N = 63;
const mesh = new T.InstancedMesh(bubble(2.75, 0.95, 0.28), new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }), N);
// Текст: по плоскости спереди и сзади каждого облачка
const plane = new T.BufferGeometry();
{
  const w = 1.26, h = 0.413, z = 0.105, x = 0.08;
  plane.setAttribute('position', new T.Float32BufferAttribute([x - w, -h, z, x + w, -h, z, x + w, h, z, x - w, h, z, x + w, -h, -z, x - w, -h, -z, x - w, h, -z, x + w, h, -z], 3));
  plane.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
  plane.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const off = new Float32Array(N * 2);
  for (let n = 0; n < N; n++) { const k = n % TALK.length; off[n * 2] = (k % AC) / AC; off[n * 2 + 1] = 1 - (Math.floor(k / AC) + 1) / AR; }
  plane.setAttribute('off', new T.InstancedBufferAttribute(off, 2));
}
const ink = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
ink.onBeforeCompile = (sh) => {
  sh.vertexShader = 'attribute vec2 off;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv * vec2(' + (1 / AC).toFixed(6) + ',' + (1 / AR).toFixed(6) + ') + off;');
};
const words = new T.InstancedMesh(plane, ink, N);
mesh.frustumCulled = words.frustumCulled = false;
const group = new T.Group();
group.add(mesh, words);
// Скобки кода < > с аватарки: в порядке обнимают список, в хаосе вращаются
function bracket(color, dir) {
  const s = new T.Shape(), w = 3.4, h = 5.1, t = 1.05;
  [[w, h], [w - t, h], [0, 0], [w - t, -h], [w, -h], [t, 0]].forEach(([x, y], n) => (n ? s.lineTo(x * dir, y) : s.moveTo(x * dir, y)));
  const g = new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
  g.translate(-w / 2 * dir, 0, -0.25);
  return new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.4, side: T.DoubleSide }));
}
const left = bracket('#00C2D4', 1), right = bracket('#EBA043', -1);
group.add(left, right);
scene.add(group);

// Название бизнеса посетителя складывается из маленьких сообщений
const M = 900;
const mini = new T.InstancedMesh(bubble(0.86, 0.74, 0.2, true), new T.MeshBasicMaterial(), M);
mini.frustumCulled = false; mini.count = 0;
group.add(mini);
const dust = Array.from({ length: M }, () => ({ from: new T.Vector3(), to: new T.Vector3(), delay: Math.random() * 0.5, r: Math.random() * 6 }));
let name = '', named = 0, namedGoal = 0, dot = 0.1;
function spell() {
  if (!name) return;
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = 900; c.height = 560;
  // Длинное название делим на строки по словам
  const lines = [''], limit = Math.max(8, Math.ceil(name.length / 3));
  name.split(' ').forEach((w) => { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (t.length > limit && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; });
  const font = (s) => { g.font = '700 ' + s + 'px "Golos Text", system-ui, sans-serif'; };
  font(100);
  const fs = Math.min(100 * 880 / Math.max(...lines.map((l) => g.measureText(l).width)), 540 / lines.length / 1.05, 330);
  font(fs); g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, k) => g.fillText(l, 450, 280 + (k - (lines.length - 1) / 2) * fs * 1.05));
  const d = g.getImageData(0, 0, 900, 560).data;
  let step = 9, pts;
  do {
    pts = [];
    for (let y = step / 2; y < 560; y += step) for (let x = step / 2; x < 900; x += step) if (d[((y | 0) * 900 + (x | 0)) * 4 + 3] > 120) pts.push([x, y]);
    step += 0.5;
  } while (pts.length > M);
  step -= 0.5;
  const k = (narrow ? 4.6 : 7.7) / 900, a = new T.Color('#00C2D4'), b = new T.Color('#F7F7F6'), o = new T.Color('#EBA043'), col = new T.Color();
  dot = step * k * 1.02;
  mini.count = pts.length;
  pts.forEach(([x, y], i) => {
    const it = dust[i], an = Math.random() * 6.28, r = 5 + Math.random() * 6;
    it.to.set((x - 450) * k, (280 - y) * k, 0.6);
    it.from.set(Math.cos(an) * r, Math.sin(an) * r * (narrow ? 0.4 : 0.8), (Math.random() - 0.5) * 8);
    const u = x / 900;
    mini.setColorAt(i, u < 0.5 ? col.lerpColors(a, b, u * 2) : col.lerpColors(b, o, u * 2 - 1));
  });
  mini.instanceColor.needsUpdate = true;
}
function setName() {
  name = window.BIZ || '';
  if (!name) return;
  clearTimeout(hint); clearTimeout(auto);
  pop.hidden = true;
  spell();
  named = still ? 1 : 0; namedGoal = 1;
  setGoal(1);
  if (still) { pose(); renderer.render(scene, camera); }
}

const palette = [['#00C2D4', '#001A1D'], ['#F7F7F6', '#0B0B0B'], ['#F7F7F6', '#0B0B0B'], ['#EBA043', '#170C00'], ['#2B2D30', '#FFFFFF']].map((c) => c.map((x) => new T.Color(x)));
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const items = [];
for (let i = 0; i < N; i++) {
  const a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, d = 3 + rnd() * 4.6, k = Math.sqrt(1 - u * u);
  items.push({
    from: new T.Vector3(Math.cos(a) * k * d, u * d, Math.sin(a) * k * d * 0.8), to: new T.Vector3(),
    rot: new T.Euler((rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.3, (rnd() - 0.5) * 1.1), // наклон небольшой, чтобы текст читался
    delay: rnd() * 0.45, spin: 0.2 + rnd() * 0.5, pop: 0
  });
  const c = palette[Math.floor(rnd() * palette.length)];
  mesh.setColorAt(i, c[0]); words.setColorAt(i, c[1]);
}
function grid(cols, rows, layers) {
  mesh.count = words.count = cols * rows * layers;
  for (let i = 0; i < mesh.count; i++) {
    const c = i % cols, r = Math.floor(i / cols) % rows, l = Math.floor(i / (cols * rows));
    items[i].to.set((c - (cols - 1) / 2) * 3.1, ((rows - 1) / 2 - r) * 1.24, (1 - l) * 2.2);
  }
}

const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), q0 = new T.Quaternion(), one = new T.Vector3(1, 1, 1), e = new T.Euler();
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
let order = still ? 1 : 0, goal = order, time = 0, px = 0, py = 0, narrow = false;

function pose() {
  for (let i = 0; i < mesh.count; i++) {
    const it = items[i], t = ease(Math.min(1, Math.max(0, (order * 1.45 - it.delay))));
    p.copy(it.from);
    if (narrow) p.set(p.x * 0.62, p.y * 0.42, p.z * 0.8); // на телефоне держим сообщения под кнопками
    p.y += Math.sin(time * it.spin + i) * 0.35;
    p.lerp(it.to, t);
    e.set(it.rot.x + Math.sin(time * it.spin + i) * 0.25, it.rot.y + Math.cos(time * it.spin + i) * 0.3, it.rot.z);
    q.setFromEuler(e).slerp(q0.identity(), t);
    p.z -= named * 7;
    one.setScalar(Math.max(0.0001, (1 + it.pop * 0.22) * (1 - ease(Math.min(1, named * 1.6)))));
    m.compose(p, q, one);
    mesh.setMatrixAt(i, m); words.setMatrixAt(i, m);
  }
  const t = ease(order), far = narrow ? 2.9 : 5.3;
  left.scale.setScalar(narrow ? 0.72 : 1); right.scale.copy(left.scale);
  left.position.set(-far - (1 - t) * 1.5, (1 - t) * 1.6, -2.6); right.position.set(far + (1 - t) * 1.5, (t - 1) * 1.6, -2.6);
  left.rotation.set((1 - t) * 0.7, (1 - t) * (0.8 + Math.sin(time * 0.4) * 0.5), (1 - t) * 0.5);
  right.rotation.set((t - 1) * 0.6, (t - 1) * (0.7 + Math.cos(time * 0.4) * 0.5), (1 - t) * 0.6);
  mini.visible = named > 0; mesh.visible = words.visible = named < 0.99;
  if (mini.visible) {
    for (let i = 0; i < mini.count; i++) {
      const it = dust[i], u = ease(Math.min(1, Math.max(0, named * 1.5 - it.delay)));
      p.lerpVectors(it.from, it.to, u);
      p.z += Math.sin(time * 1.6 + it.to.x * 1.1) * 0.22 * u;
      e.set((1 - u) * it.r, (1 - u) * it.r, (1 - u) * it.r * 0.5);
      one.setScalar(dot * Math.min(1, named * 5));
      mini.setMatrixAt(i, m.compose(p, q.setFromEuler(e), one));
    }
    mini.instanceMatrix.needsUpdate = true;
  }
  mesh.instanceMatrix.needsUpdate = words.instanceMatrix.needsUpdate = true;
  // При прокрутке фигура поворачивается и летит навстречу
  const away = still ? 0 : Math.min(1, scrollY / box.clientHeight);
  group.position.z = away * 1.5;
  group.rotation.set(0.08 + py * 0.12 + away * 0.15, away * 0.3 - 0.32 * (1 - named * 0.6) + Math.sin(time * 0.25) * 0.07 + px * 0.22, 0);
}

let wasNarrow = null, weak = false, slow = 0, count = 0;
function size() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  narrow = w < 900;
  renderer.setPixelRatio(weak ? 1 : Math.min(devicePixelRatio, narrow ? 1.5 : 1.75));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // На компьютере фигура справа от текста, на телефоне под ним
  grid(narrow ? 2 : 3, narrow ? 5 : 7, 3);
  group.position.set(narrow ? 0 : 4.9, narrow ? -3.3 : 0, 0);
  group.scale.setScalar(narrow ? 0.72 : 0.75);
  if (wasNarrow !== narrow) { wasNarrow = narrow; spell(); }
  pose();
  renderer.render(scene, camera);
}
new ResizeObserver(size).observe(box);
size();

let seen = true, last = 0, raf = 0;
function frame(now) {
  raf = 0;
  const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016);
  // Если телефон не успевает, снижаем чёткость, а не плавность
  if (!weak && gap < 250 && ++count > 5) { slow += (gap - slow) * 0.06; if (count > 50 && slow > 25) { weak = true; size(); } }
  last = now;
  time += dt;
  named += Math.sign(namedGoal - named) * Math.min(Math.abs(namedGoal - named), dt * 0.6);
  order += Math.sign(goal - order) * Math.min(Math.abs(goal - order), dt * 0.55);
  for (const it of items) it.pop = Math.max(0, it.pop - dt * 1.6);
  pose();
  renderer.render(scene, camera);
  play();
}
function play() { if (!raf && seen && !document.hidden && !still) raf = requestAnimationFrame(frame); }
new IntersectionObserver((x) => { seen = x[0].isIntersecting; play(); }).observe(box);
document.addEventListener('visibilitychange', play);
addEventListener('pointermove', (ev) => { px = ev.clientX / innerWidth - 0.5; py = ev.clientY / innerHeight - 0.5; }, { passive: true });

const btn = document.getElementById('sort');
function setGoal(v) {
  goal = v;
  btn.textContent = namedGoal ? 'Вернуть вопросы' : v ? 'Вернуть хаос' : 'Навести порядок';
  if (still) { order = v; pose(); renderer.render(scene, camera); }
  play();
}
btn.hidden = false;
btn.onclick = () => {
  clearTimeout(auto);
  if (namedGoal) { namedGoal = 0; if (still) named = 0; return setGoal(1); }
  setGoal(goal ? 0 : 1);
};
setGoal(goal);
const auto = still ? 0 : setTimeout(() => setGoal(1), 2600);
play();

// Шрифт сайта подгружается позже: переписываем тексты, когда он готов
document.fonts.load('600 58px "Golos Text"', 'Привет Қанша ұ м²').then(() => { write(); spell(); renderer.render(scene, camera); play(); }).catch(() => {});

// Нажатие на сообщение: показываем вопрос и ответ бота
const ray = new T.Raycaster(), v = new T.Vector2(), pop = document.getElementById('talk');
function hit(ev) {
  const r = box.getBoundingClientRect();
  v.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2);
  ray.setFromCamera(v, camera);
  mesh.boundingSphere = null; // облачка двигаются, границы считаем заново
  const h = ray.intersectObject(mesh)[0];
  return h ? h.instanceId : -1;
}
let hide = 0;
box.addEventListener('click', (ev) => {
  const n = hit(ev), r = box.getBoundingClientRect();
  clearTimeout(hint);
  if (n < 0 || namedGoal) { pop.hidden = true; return; }
  open(n, ev.clientX - r.left, ev.clientY - r.top);
});
function open(n, x, y) {
  clearTimeout(hide);
  items[n].pop = 1;
  const [q, a] = TALK[n % TALK.length], r = box.getBoundingClientRect();
  pop.firstElementChild.textContent = q; pop.lastElementChild.textContent = a;
  pop.hidden = true; void pop.offsetWidth; pop.hidden = false;
  pop.style.left = Math.max(12, Math.min(r.width - pop.offsetWidth - 12, x - pop.offsetWidth / 2)) + 'px';
  pop.style.top = Math.max(12, Math.min(r.height - pop.offsetHeight - 84, y - pop.offsetHeight / 2)) + 'px';
  hide = setTimeout(() => { pop.hidden = true; }, 6000);
  play();
}
// Один раз показываем сами, что на вопросы можно нажимать
const hint = still ? 0 : setTimeout(() => {
  if (!goal || !seen) return;
  const n = narrow ? 3 : 7;
  mesh.getMatrixAt(n, m);
  p.setFromMatrixPosition(m).applyMatrix4(group.matrixWorld).project(camera);
  open(n, (p.x + 1) / 2 * box.clientWidth, (1 - p.y) / 2 * box.clientHeight);
}, 6500);
let tick = 0;
box.addEventListener('pointermove', (ev) => {
  if (ev.pointerType !== 'mouse' || ev.timeStamp - tick < 80) return;
  tick = ev.timeStamp;
  box.style.cursor = namedGoal || hit(ev) < 0 ? '' : 'pointer';
});

addEventListener('biz', setName);
setName();
