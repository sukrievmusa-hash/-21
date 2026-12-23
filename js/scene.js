// 3D-фон главной: сообщения летают вразнобой, затем собираются в ровный список.
import * as T from '../vendor/three/three.module.min.js';

const box = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
box.appendChild(renderer.domElement);

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(38, 1, 0.1, 80);
camera.position.z = 17;
scene.add(new T.HemisphereLight(0xffffff, 0x2f7a5f, 2.4));
const sun = new T.DirectionalLight(0xffffff, 2.4);
sun.position.set(4, 7, 9);
scene.add(sun);

// Облачко сообщения со скруглёнными углами и хвостиком
function bubble(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x - 0.16, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.lineTo(x - 0.16, y);
  const g = new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 });
  g.center();
  return g;
}

const COLS = 4, ROWS = 9, LAYERS = 3, N = COLS * ROWS * LAYERS;
const mesh = new T.InstancedMesh(bubble(1.7, 0.62, 0.2), new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }), N);
const group = new T.Group();
group.add(mesh);
scene.add(group);

const palette = ['#25D366', '#F3FBF6', '#F3FBF6', '#8FE9B2', '#17794F'].map((c) => new T.Color(c));
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const items = [];
for (let i = 0; i < N; i++) {
  const c = i % COLS, r = Math.floor(i / COLS) % ROWS, l = Math.floor(i / (COLS * ROWS));
  const a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, d = 3 + rnd() * 5, k = Math.sqrt(1 - u * u);
  items.push({
    from: new T.Vector3(Math.cos(a) * k * d, u * d, Math.sin(a) * k * d * 0.8),
    to: new T.Vector3((c - (COLS - 1) / 2) * 2.15, ((ROWS - 1) / 2 - r) * 0.92, (1 - l) * 2),
    rot: new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
    delay: rnd() * 0.45, spin: 0.2 + rnd() * 0.5
  });
  mesh.setColorAt(i, palette[Math.floor(rnd() * palette.length)]);
}

const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), q0 = new T.Quaternion(), one = new T.Vector3(1, 1, 1), e = new T.Euler();
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
let order = still ? 1 : 0, goal = order, time = 0, px = 0, py = 0, narrow = false;

function pose() {
  for (let i = 0; i < N; i++) {
    const it = items[i], t = ease(Math.min(1, Math.max(0, (order * 1.45 - it.delay))));
    p.copy(it.from);
    p.y += Math.sin(time * it.spin + i) * 0.35;
    p.lerp(it.to, t);
    e.set(it.rot.x + time * it.spin * 0.4, it.rot.y + time * it.spin * 0.3, it.rot.z);
    q.setFromEuler(e).slerp(q0.identity(), t);
    mesh.setMatrixAt(i, m.compose(p, q, one));
  }
  mesh.instanceMatrix.needsUpdate = true;
  group.rotation.set(0.12 + py * 0.12, -0.5 + Math.sin(time * 0.25) * 0.07 + px * 0.22, 0);
}

function size() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  narrow = w < 900;
  renderer.setPixelRatio(Math.min(devicePixelRatio, narrow ? 1.5 : 1.75));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // На компьютере фигура справа от текста, на телефоне под ним
  group.position.set(narrow ? 0 : 5, narrow ? -3.7 : 0, 0);
  group.scale.setScalar(narrow ? 0.6 : 0.9);
  pose();
  renderer.render(scene, camera);
}
new ResizeObserver(size).observe(box);
size();

let seen = true, last = 0, raf = 0;
function frame(now) {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  time += dt;
  order += Math.sign(goal - order) * Math.min(Math.abs(goal - order), dt * 0.55);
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
  btn.textContent = v ? 'Вернуть хаос' : 'Навести порядок';
  if (still) { order = v; pose(); renderer.render(scene, camera); }
  play();
}
btn.hidden = false;
btn.onclick = () => { clearTimeout(auto); setGoal(goal ? 0 : 1); };
setGoal(goal);
const auto = still ? 0 : setTimeout(() => setGoal(1), 2600);
play();
