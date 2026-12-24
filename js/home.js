// Главная: демо бота, доска CRM, калькулятор, мелкие эффекты.
{
const $ = (i) => document.getElementById(i);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const press = (all, b) => all.forEach((x) => x.setAttribute('aria-pressed', x === b));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Демо бота ---------- */
const DEMO = [
  { name: 'Потолки', hi: 'Здравствуйте, сколько стоит натяжной потолок?', first: 'Здравствуйте! Помогу посчитать. ', end: 'Спасибо, всё записал. Передаю замерщику, он свяжется с вами.', done: 'Готово: нужен замер',
    steps: [['Площадь', 'Какая площадь комнаты?', ['15 м²', '20 м²', '45 м²']], ['Когда', 'Когда нужен монтаж?', ['На этой неделе', 'Через месяц']], ['Ремонт', 'На какой стадии ремонт?', ['Стены готовы', 'Ещё черновой']]] },
  { name: 'Доставка еды', hi: 'Здравствуйте, вы ещё работаете?', first: 'Здравствуйте! Да, принимаем заказы. ', end: 'Заказ записал и передал на кухню. Скоро подтвердим.', done: 'Готово: заказ на кухне',
    steps: [['Заказ', 'Что для вас приготовить?', ['Сет роллов', 'Пицца 30 см']], ['Получение', 'Доставить или заберёте сами?', ['Доставка', 'Самовывоз']], ['Оплата', 'Как удобнее оплатить?', ['Kaspi', 'Наличными']]] },
  { name: 'Салон', hi: 'Здравствуйте, можно записаться?', first: 'Здравствуйте! Запишу вас. ', end: 'Записал вас. Накануне пришлю напоминание.', done: 'Готово: клиент записан',
    steps: [['Услуга', 'На какую услугу?', ['Стрижка', 'Маникюр', 'Окрашивание']], ['День', 'На какой день?', ['Завтра', 'В субботу']], ['Время', 'Какое время удобно?', ['11:00', '15:00', '18:30']]] }
];
const log = $('log'), ans = $('ans'), fields = $('fields'), state = $('state');
let run = 0;
const WA = 'https://wa.me/77075269442?text=';
let biz = '';
const wa = (t) => WA + encodeURIComponent('Здравствуйте, Муса! ' + (biz ? 'Мой бизнес: ' + biz + '. ' : '') + t);
let current;
const say = (t, out) => { const p = el('p', out ? 'o' : '', t), s = el('small', '', '23:12'); if (out) s.append(el('i', '', '✓✓')); p.append(s); log.append(p); log.scrollTop = log.scrollHeight; };
const bot = (t, id, next) => {
  const d = el('p', 'o dots'); d.append(el('i'), el('i'), el('i')); log.append(d); log.scrollTop = log.scrollHeight;
  setTimeout(() => { if (id !== run) return; d.remove(); say(t, true); next(); }, calm ? 0 : 800);
};
// Кнопки ответов меняют высоту чата: последнее сообщение остаётся на виду
new ResizeObserver(() => { log.scrollTop = log.scrollHeight; }).observe(log);
function start(d) {
  current = d;
  const id = ++run, cells = {};
  log.textContent = ans.textContent = fields.textContent = '';
  state.className = 'state'; state.textContent = 'Бот собирает данные'; $('want').hidden = true;
  d.steps.forEach(([k]) => { const r = el('div'); cells[k] = el('dd', '', '…'); r.append(el('dt', '', k), cells[k]); fields.append(r); });
  say(d.hi);
  const ask = (i, pre) => {
    if (i === d.steps.length) return bot(d.end, id, () => {
      state.classList.add('ok'); state.textContent = d.done;
      $('want').hidden = false; $('want').href = wa('Хочу бота для WhatsApp. Попробовал демо «' + d.name + '».');
      const b = el('button', '', 'Пройти ещё раз'); b.type = 'button'; b.onclick = () => start(d); ans.append(b);
    });
    const [k, q, opts] = d.steps[i];
    bot(pre + q, id, () => opts.forEach((o) => {
      const b = el('button', '', o); b.type = 'button';
      b.onclick = () => { ans.textContent = ''; say(o); cells[k].textContent = o; cells[k].className = 'new'; ask(i + 1, ''); };
      ans.append(b);
    }));
  };
  ask(0, biz ? d.first.replace('! ', '! Это ' + biz + '. ') : d.first);
}
DEMO.forEach((d, i) => {
  const b = el('button', '', d.name); b.type = 'button'; b.setAttribute('aria-pressed', !i);
  b.onclick = () => { press($('biz').querySelectorAll('button'), b); start(d); };
  $('biz').append(b);
});
start(DEMO[0]);

/* ---------- Имя бизнеса: сайт подстраивается под посетителя ---------- */
function setBiz(v) {
  biz = v.replace(/\s+/g, ' ').trim().slice(0, 24);
  if (!biz) return;
  window.BIZ = biz;
  dispatchEvent(new Event('biz')); // 3D-сцена складывает название из сообщений
  $('chatName').textContent = biz + ', бот в WhatsApp';
  document.querySelectorAll('[data-biz]').forEach((x) => { x.textContent = biz; });
  $('yours').hidden = false;
  $('endH').textContent = 'Давайте разберём ' + biz;
  $('write').href = wa('Хочу обсудить бота, CRM или сайт.');
  const l = el('a', '', 'Теперь посмотрите вашего бота'); l.href = '#bot';
  $('nameMsg').replaceChildren(l);
  // Пример разговора подбираем по названию, если оно говорит о деле
  const n = /барбер|салон|бьюти|beauty|barber|студи|клиник|стомат/i.test(biz) ? 2 : /кафе|кофе|пицц|суши|ролл|доставк|донер|ресторан|food|pizza/i.test(biz) ? 1 : -1;
  if (n < 0) start(current); else $('biz').querySelectorAll('button')[n].click();
  calc();
}
$('nameForm').onsubmit = (e) => { e.preventDefault(); $('bizName').blur(); setBiz($('bizName').value); };

/* ---------- Доска CRM ---------- */
const board = $('board'), COL = ['Новые', 'Замер', 'Договор'];
const people = [['Айгуль', '45 м²', 0, 'в WhatsApp'], ['Данияр', '20 м²', 0, 'в тетради'], ['Марина', '62 м²', 1, 'в памяти'], ['Ержан', '33 м²', 0, 'в звонках'], ['Ольга', '18 м²', 1, 'на листке']];
const spot = [[.02, .06, -7], [.62, .02, 5], [.36, .4, -3], [.94, .42, 7], [.12, .74, 5]];
let messy = true;
const cols = COL.map((n) => { const c = el('div', 'col', n); c.append(el('span')); board.append(c); return c; });
const cards = people.map((p) => {
  const c = el('button', 'card'); c.type = 'button'; c.append(el('b', '', p[0]), el('small'));
  c.onclick = () => { if (messy) return set(false); p[2] = (p[2] + 1) % 3; place(); };
  board.append(c); return c;
});
function place() {
  const W = board.clientWidth, sm = W < 640, gap = sm ? 8 : 20, cw = (W - gap * 2) / 3, pad = sm ? 6 : 14, top = sm ? 44 : 64, h = sm ? 56 : 76, n = [0, 0, 0], most = messy ? 4 : Math.max(3, ...[0, 1, 2].map((k) => people.filter((p) => p[2] === k).length)), H = top + most * (h + 8) + pad;
  board.style.height = H + 'px';
  board.classList.toggle('mess', messy);
  cols.forEach((c, i) => { c.style.left = i * (cw + gap) + 'px'; c.style.width = cw + 'px'; });
  cards.forEach((c, i) => {
    const p = people[i], w = cw - pad * 2;
    c.style.width = w + 'px'; c.style.height = h + 'px';
    c.lastChild.textContent = messy ? p[3] : p[1];
    c.classList.toggle('done', !messy && p[2] === 2);
    c.setAttribute('aria-label', messy ? p[0] + ', ' + p[3] : p[0] + ', ' + p[1] + ', этап: ' + COL[p[2]] + '. Перевести дальше');
    const s = spot[i], k = n[p[2]]++;
    c.style.transform = messy ? `translate(${s[0] * (W - w)}px,${s[1] * (H - h) + 10}px) rotate(${s[2]}deg)` : `translate(${p[2] * (cw + gap) + pad}px,${top + k * (h + 8)}px)`;
  });
  cols.forEach((c, i) => { c.lastChild.textContent = n[i]; });
}
const sw = $('sw').querySelectorAll('button');
function set(v) { messy = v; press(sw, sw[v ? 0 : 1]); $('hint').textContent = v ? 'Клиенты записаны где попало. Включите CRM.' : 'Нажмите на клиента, и он перейдёт на следующий этап.'; place(); }
sw[0].onclick = () => set(true); sw[1].onclick = () => set(false);
new ResizeObserver(place).observe(board);
set(true);

/* ---------- Демо CRM поверх страницы ---------- */
const demo = $('demo');
$('crmDemo').onclick = (e) => {
  if (e.ctrlKey || e.metaKey || !demo.showModal) return;
  e.preventDefault();
  const f = el('iframe'); f.src = e.currentTarget.href; f.title = 'Демо CRM';
  demo.append(f); demo.showModal();
};
demo.querySelector('button').onclick = () => demo.close();
demo.onclick = (e) => { if (e.target === demo) demo.close(); };
demo.onclose = () => { const f = demo.querySelector('iframe'); if (f) f.remove(); };

/* ---------- Калькулятор ---------- */
const a = $('perDay'), b = $('missed');
for (let i = 0; i < 10; i++) $('ten10').append(el('i'));
const calc = () => {
  $('perDayV').textContent = a.value; $('missedV').textContent = b.value + ' из 10';
  const n = Math.round(a.value * 30 * b.value / 10).toLocaleString('ru-RU');
  $('lost').textContent = n;
  $('ten10').childNodes.forEach((x, i) => x.classList.toggle('no', i >= 10 - b.value));
  $('fix').href = wa('У меня около ' + a.value + ' обращений в день, без ответа остаются ' + b.value + ' из 10. Как это исправить?');
};
a.oninput = b.oninput = calc; calc();

// Личная ссылка: jazylam.kz/?n=Арман сразу открывает сайт с названием клиента
const fromLink = new URLSearchParams(location.search).get('n');
if (fromLink) { $('bizName').value = fromLink.slice(0, 24); setBiz(fromLink); }

/* ---------- Эффекты ---------- */
if (!calm && matchMedia('(hover:hover)').matches) document.querySelectorAll('.sites a').forEach((s) => {
  s.onpointermove = (e) => { const r = s.getBoundingClientRect(); s.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 34 + 'deg'); s.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 22 + 'deg'); };
  s.onpointerleave = () => { s.style.removeProperty('--ry'); s.style.removeProperty('--rx'); };
});
// Сайты в телефонах листаются, только пока их видно
const pan = new IntersectionObserver((v) => v.forEach((x) => x.target.classList.toggle('go', x.isIntersecting)), { threshold: .3 });
document.querySelectorAll('.phone').forEach((x) => pan.observe(x));
const tenIO = new IntersectionObserver((x) => { if (x[0].isIntersecting) { $('ten').classList.add('on'); tenIO.disconnect(); } }, { threshold: .4 });
tenIO.observe($('ten'));
// Числа кейса досчитываются, когда их видно
if (!calm) document.querySelectorAll('.facts b').forEach((x) => {
  const end = parseInt(x.textContent, 10), tail = x.textContent.replace(/\d+/, '');
  const io = new IntersectionObserver((v) => {
    if (!v[0].isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const go = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / 1100)); x.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + tail; if (k < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  }, { threshold: 1 });
  io.observe(x);
});
// Текущий раздел подсвечен в меню
const nav = new IntersectionObserver((v) => v.forEach((x) => { if (x.isIntersecting) document.querySelectorAll('.bar nav a').forEach((l) => l.classList.toggle('cur', l.hash === '#' + x.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('.hero, section').forEach((x) => nav.observe(x));
addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; $('prog').style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; }, { passive: true });
}
