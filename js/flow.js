// 3D-фон под разделами: одни и те же сообщения при прокрутке складываются в новую фигуру.
// Движение считает видеокарта, поэтому прокрутка не ждёт скрипт.
import * as T from '../vendor/three/three.module.min.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.createElement('canvas');
canvas.id = 'flow';
canvas.setAttribute('aria-hidden', 'true');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
document.body.prepend(canvas);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 0.1, 80);
camera.position.z = 17;

/* ---------- Фигуры: точки, куда прилетают сообщения ---------- */
const N = innerWidth < 900 ? 460 : 820;
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
// Равномерно расставляет точки вдоль отрезков [x1,y1,z1, x2,y2,z2]
function lines(segs, n, thick) {
  const len = segs.map((s) => Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2])), sum = len.reduce((a, b) => a + b, 0), out = [];
  for (let i = 0; i < n; i++) {
    let d = (i + 0.5) / n * sum, k = 0;
    while (k < len.length - 1 && d > len[k]) d -= len[k++];
    const s = segs[k], u = d / len[k], j = () => (rnd() - 0.5) * thick;
    out.push([s[0] + (s[3] - s[0]) * u + j(), s[1] + (s[4] - s[1]) * u + j(), s[2] + (s[5] - s[2]) * u + j()]);
  }
  return out;
}
const path = (pts, z = 0) => pts.slice(1).map((p, i) => [pts[i][0], pts[i][1], z, p[0], p[1], z]);
function rounded(w, h, r) {
  const pts = [];
  [[w - r, h - r, 0], [r - w, h - r, 1], [r - w, r - h, 2], [w - r, r - h, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } });
  return pts.concat([pts[0]]);
}
const fill = (x, y, w, h, n) => Array.from({ length: n }, () => [x + (rnd() - 0.5) * w, y + (rnd() - 0.5) * h, (rnd() - 0.5) * 0.5]);

const shapes = {
  // До первого раздела сообщения разбросаны
  chaos: () => Array.from({ length: N }, () => [(rnd() - 0.5) * 22, (rnd() - 0.5) * 13, (rnd() - 0.5) * 9]),
  // Бот: облачко с тремя точками «печатает»
  bot: () => {
    const n = Math.round(N * 0.2), dots = [-1.9, 0, 1.9].flatMap((x) => Array.from({ length: n }, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.62; return [x + Math.cos(a) * r, 0.5 + Math.sin(a) * r, (rnd() - 0.5) * 0.7]; }));
    const edge = rounded(4.4, 2.9, 1.3).map(([x, y]) => [x, y + 0.5]);
    return dots.concat(lines(path(edge).concat(path([[-3.6, -1.9], [-4.5, -4], [-1.9, -2.4]])), N - n * 3, 0.42));
  },
  // CRM: доска, три колонки с карточками
  crm: () => {
    const cards = [[0, 4], [1, 3], [2, 2]].flatMap(([c, k]) => Array.from({ length: k }, (_, r) => [(c - 1) * 3.3, 2.9 - r * 1.9]));
    return cards.flatMap(([x, y], i) => fill(x, y, 2.5, 1.2, Math.floor(N / 9) + (i < N % 9 ? 1 : 0)));
  },
  // Кейс NS: дом с потолком
  ns: () => {
    const w = 3.6, d = 2.4, b = -3.4, t = 0.9, top = 3.9, s = [];
    [-d, d].forEach((z) => s.push([-w, b, z, w, b, z], [-w, t, z, w, t, z], [-w, b, z, -w, t, z], [w, b, z, w, t, z], [-w - 0.7, t - 0.5, z, 0, top, z], [w + 0.7, t - 0.5, z, 0, top, z]));
    [[-w, b], [w, b], [-w, t], [w, t], [0, top]].forEach(([x, y]) => s.push([x, y, -d, x, y, d]));
    return lines(s, N, 0.2);
  },
  // Сайты: телефон с экраном
  work: () => {
    const f = Math.round(N * 0.6), g = Math.round(N * 0.22);
    return lines(path(rounded(2.4, 4.5, 0.75)), f, 0.42).concat(fill(0, 1.9, 3.2, 2.2, g), fill(0, -0.7, 3.2, 0.5, Math.round(N * 0.08)), fill(0, -2.6, 2.4, 0.8, N - f - g - Math.round(N * 0.08)));
  },
  // Калькулятор: воронка, через которую утекают заявки
  calc: () => Array.from({ length: N }, (_, i) => {
    const u = i / N, a = i * 2.399, y = 4 - u * 8, r = u < 0.72 ? 4.3 - u * 5.1 : 0.62;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }),
  // Контакты: сообщения кружат вокруг аватарки
  contact: () => Array.from({ length: N }, (_, i) => { const a = i / N * 6.283, r = 4.9 + (rnd() - 0.5) * 0.9; return [Math.cos(a) * r, Math.sin(a) * r * 0.86 + (rnd() - 0.5) * 0.5, Math.sin(a * 2) * 1.6]; })
};
const order = ['chaos', 'bot', 'crm', 'ns', 'work', 'calc', 'contact'];
const cloud = order.map((k) => { const a = new Float32Array(N * 3); shapes[k]().slice(0, N).forEach((p, i) => a.set(p, i * 3)); return a; });

/* ---------- Сообщение: плоское облачко с хвостиком ---------- */
const s = new T.Shape();
[[-0.62, -0.38], [0.36, -0.38], [0.5, -0.24], [0.5, 0.24], [0.36, 0.38], [-0.36, 0.38], [-0.5, 0.24], [-0.5, -0.18]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
const base = new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
const geo = new T.InstancedBufferGeometry();
geo.setAttribute('position', base.getAttribute('position'));
geo.setAttribute('normal', base.getAttribute('normal'));
const from = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3), to = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
geo.setAttribute('a', from); geo.setAttribute('b', to);
geo.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: N * 3 }, rnd), 3));
geo.instanceCount = N;

const U = { t: { value: 0 }, time: { value: 0 }, size: { value: 0.34 } };
const mat = new T.ShaderMaterial({
  uniforms: U,
  vertexShader: `
    attribute vec3 a, b, seed; uniform float t, time, size; varying vec3 col;
    mat3 rot(vec3 r) { vec3 c = cos(r), s = sin(r);
      return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x); }
    void main() {
      float u = clamp(t * 1.5 - seed.x * .5, 0., 1.); u = u * u * (3. - 2. * u);
      float fly = sin(u * 3.14159);
      vec3 p = mix(a, b, u) + (seed - .5) * vec3(9., 7., 9.) * fly;
      float w = fly * 1.6; p.xz = mat2(cos(w), sin(w), -sin(w), cos(w)) * p.xz;
      p.y += sin(time * .9 + seed.y * 6.28) * .07;
      mat3 r = rot((seed - .5) * (.7 + fly * 7.));
      vec3 n = normalize(mat3(modelViewMatrix) * r * normal);
      // Цвета аватарки: слева бирюзовый, справа оранжевый
      col = mix(vec3(0., .76, .83), vec3(.92, .63, .26), step(0., p.x + (seed.z - .5) * 2.4)) * (.62 + .42 * max(0., dot(n, normalize(vec3(.3, .5, .9)))));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p + r * position * size * (.75 + seed.y * .5), 1.);
    }`,
  fragmentShader: 'varying vec3 col; void main() { gl_FragColor = vec4(col, 1.); }'
});
const mesh = new T.Mesh(geo, mat);
mesh.frustumCulled = false;
scene.add(mesh);

/* ---------- Прокрутка ---------- */
const parts = order.slice(1).map((id) => document.getElementById(id)), hero = document.querySelector('.hero');
let tops = [], heroEnd = 0, narrow = false, vh = 1, halfW = 5;
function measure() {
  tops = parts.map((x) => x.getBoundingClientRect().top + scrollY);
  heroEnd = hero.getBoundingClientRect().bottom + scrollY;
}
// Номер фигуры с дробью: 1.5 значит «на полпути от бота к CRM»
function goal() {
  const c = scrollY + vh * 0.5;
  let v = 0;
  tops.forEach((top) => { v += Math.min(1, Math.max(0, (c - top) / (vh * 0.8) + 0.45)); });
  return still ? Math.round(v) : v;
}
let ratio = 0, level = 0;
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  narrow = w < 900; vh = innerHeight;
  ratio = level ? 1 : Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  halfW = Math.tan(camera.fov * Math.PI / 360) * 17 * camera.aspect;
  measure(); draw();
}

const BASE = [0.5, 0.26, 0.26, 0.42, 0.3, 0.26, 0.6]; // на чёрных разделах фигура заметнее
let stage = 0, seg = -1, way = 0, time = 0;
function draw() {
  const i = Math.min(order.length - 2, Math.floor(stage)), f = stage - i;
  if (i !== seg) {
    seg = i;
    from.array.set(cloud[i]); to.array.set(cloud[i + 1]);
    from.needsUpdate = to.needsUpdate = true;
  }
  U.t.value = f; U.time.value = time;
  // Фигура чуть поворачивается вслед за прокруткой
  mesh.rotation.set(Math.sin(way * 0.9) * 0.12, Math.sin(way * 1.3) * 0.55 + Math.sin(time * 0.3) * 0.08, 0);
  mesh.position.set(narrow ? 0 : halfW * 0.48, Math.sin(way) * 0.5, 0);
  mesh.scale.setScalar(narrow ? Math.min(0.62, halfW / 5.4) : 1);
  // Между разделами фигура яркая, под текстом бледнеет
  const fly = Math.sin(Math.min(1, Math.max(0, f)) * Math.PI);
  const calm = BASE[i] + (BASE[i + 1] - BASE[i]) * f;
  canvas.style.opacity = (calm + fly * ((narrow ? 0.62 : 0.86) - calm)).toFixed(3);
  renderer.render(scene, camera);
}

let raf = 0, last = 0, slow = 0, count = 0, skip = false;
function frame(now) {
  raf = 0;
  const gap = now - last, dt = Math.min(0.05, gap / 1000);
  last = now;
  // Слабый телефон: сначала снижаем чёткость, потом число сообщений, потом рисуем только при прокрутке
  if (gap < 250 && ++count > 5) slow += (gap - slow) * 0.06;
  if (count > 50 && slow > 25 && level < 3) { level++; count = 0; slow = 0; if (level === 1) return size(), play(); if (level === 2) geo.instanceCount = Math.round(N * 0.55); }
  time += dt;
  const g = goal(), w = scrollY / vh, moving = Math.abs(g - stage) > 0.002 || Math.abs(w - way) > 0.002;
  const k = 1 - Math.exp(-dt * 7);
  stage += (g - stage) * k; way += (w - way) * k;
  skip = !moving && !skip; // без прокрутки хватает половины кадров
  if (!skip) draw();
  if (moving || level < 3) play();
}
const shown = () => scrollY + vh > heroEnd && !document.hidden;
function play() {
  if (!shown()) return;
  if (still) { stage = goal(); return draw(); }
  if (!raf) raf = requestAnimationFrame(frame);
}
addEventListener('scroll', play, { passive: true });
document.addEventListener('visibilitychange', play);
new ResizeObserver(size).observe(canvas);
new ResizeObserver(() => { measure(); play(); }).observe(document.body);
play();
