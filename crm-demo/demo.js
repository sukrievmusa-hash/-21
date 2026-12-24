// Демо CRM: вместо сервера выдуманные клиенты в памяти страницы. Ничего не отправляется и не сохраняется.
(() => {
const MIN = 6e4, DAY = 864e5, now = Date.now();
const ago = (m) => new Date(now - m * MIN).toISOString();
const day = (d) => new Date(now + 5 * 36e5 + d * DAY).toISOString().slice(0, 10); // дата в Казахстане
const at = (d, time) => new Date(day(d) + 'T' + time + ':00+05:00').toISOString();
const teams = [{ id: 1, name: 'Бригада Ержана', code: 'ДЕМО-1', phone: '' }, { id: 2, name: 'Бригада Сергея', code: 'ДЕМО-2', phone: '' }];
let mode = 'all', msgId = 1;
const leads = [], chats = {};
// Реплика: [кто, минут назад, текст]
function add(name, f, talk) {
  const id = leads.length + 1, phone = '7000000' + String(id).padStart(4, '0');
  chats[id] = talk.map(([role, m, text]) => ({ id: msgId++, role, text, created_at: ago(m) }));
  leads.push({ id, name, phone: '+' + phone, wa_chat: phone + '@c.us', bot_on: false, status: 'new', temp: 'info', amount: null, note: null, last_at: null, ...f });
}
const C = 'client', B = 'bot', H = 'manager';
add('Айгуль', { status: 'measure', temp: 'hot', next_at: day(0), measure_at: at(0, '15:00'), area_m2: 42, district: 'центр', stage: 'после штукатурки' }, [
  [C, 190, 'Здравствуйте, сколько стоит натяжной потолок?'], [B, 190, 'Здравствуйте! Помогу посчитать. Какая площадь комнат?'], [C, 187, 'Около 42 квадратов, две комнаты и коридор'],
  [B, 187, 'Поняла вас. На какой стадии ремонт?'], [C, 184, 'Штукатурка готова'], [B, 184, 'Отлично, уже можно делать замер. Он бесплатный. Когда удобно?'], [C, 180, 'Сегодня после обеда'], [B, 180, 'Записала вас на сегодня в 15:00. Замерщик привезёт образцы.']]);
add('Данияр', { status: 'measure', temp: 'hot', next_at: day(1), measure_at: at(1, '11:00'), area_m2: 20, district: 'мкр Астана' }, [
  [C, 1300, 'Салем, зал 20 кв, матовый'], [B, 1300, 'Здравствуйте! Матовый для зала подойдёт. Сколько светильников планируете?'], [C, 1290, '6 штук и люстра'], [B, 1290, 'Записала. Замер завтра в 11:00 подойдёт?'], [C, 1284, 'Да']]);
add('Марина', { status: 'measure', temp: 'hot', next_at: day(3), area_m2: 62, district: 'мкр Салтанат', note: 'Хочет теневой профиль' }, [
  [C, 2900, 'Делаете теневой профиль?'], [B, 2900, 'Здравствуйте! Да, делаем. Какая площадь?'], [C, 2880, '62 м², дом'], [H, 2700, 'Марина, здравствуйте! Приеду и покажу варианты профиля.']]);
add('Ольга', { bot_on: true, area_m2: 18, help: { at: ago(12), text: 'Клиент просит рассрочку на 6 месяцев, у бота нет условий' } }, [
  [C, 25, 'Здравствуйте, спальня 18 м²'], [B, 25, 'Здравствуйте! Посчитаю. Нужны светильники?'], [C, 12, 'А рассрочка на 6 месяцев есть?']]);
add('Тимур', { bot_on: true, area_m2: 35, stage: 'черновая отделка' }, [
  [C, 9, 'Добрый день! Квартира 35 м², что посоветуете?'], [B, 9, 'Здравствуйте! Для квартиры чаще берут матовый: он похож на ровную побелку. На какой стадии ремонт?'], [C, 6, 'Пока черновая'], [B, 6, 'Тогда лучше сделать замер после штукатурки. Когда планируете закончить?']]);
add('Гульнара', { bot_on: true }, [
  [C, 48, 'Сәлеметсіз бе! Төбе қанша тұрады?'], [B, 48, 'Сәлеметсіз бе! Есептеп берейін. Бөлменің ауданы қанша?']]);
add('Виктор', { bot_on: true, temp: 'remind', next_at: day(5), area_m2: 54, note: 'Ждёт электрика' }, [
  [C, 1500, 'Мне пока рано, жду электрика'], [B, 1500, 'Хорошо! Напишу вам в назначенный день.']]);
add('Асель', { status: 'deal', temp: 'hot', next_at: day(-3), area_m2: 48, amount: 264000, district: 'центр' }, [
  [H, 4400, 'Асель, расчёт готов: 264 000 ₸ со светильниками.'], [C, 4380, 'Подходит, давайте оформлять']]);
add('Руслан', { status: 'deal', temp: 'hot', next_at: day(-5), area_m2: 70, amount: 385000, district: 'мкр Каратау', mount_at: at(0, '10:00'), mount_team: 1, mount_dur: 1440, crew_status: 'arrived' }, [
  [H, 1440, 'Руслан, завтра в 10:00 приедет бригада.'], [C, 1430, 'Жду']]);
add('Наталья', { status: 'deal', temp: 'hot', next_at: day(-4), area_m2: 31, amount: 170000, district: 'мкр Мынбулак', mount_at: at(2, '09:00'), mount_team: 2, mount_dur: 480 }, [
  [H, 2800, 'Наталья, монтаж назначен. Напомним накануне.'], [C, 2790, 'Спасибо!']]);

const find = (id) => leads.find((l) => l.id === +id);
const say = (id, role, text) => { (chats[id] = chats[id] || []).push({ id: msgId++, role, text, created_at: new Date().toISOString() }); };
const seen = (id) => (chats[id] || []).filter((m) => m.role !== 'system');
const last = (id) => seen(id).slice(-1)[0] || null;
const team = () => ({ teams: teams.map((t) => ({ ...t })) });

const api = {
  bot(b) {
    if (b.op === 'list') return { role: 'owner', bot_mode: mode, company: 'Потолки CRM', estimators: [], leads: leads.map((l) => { const m = last(l.id); return { ...l, last: m, last_at: m ? m.created_at : l.last_at }; }) };
    if (b.op === 'settings') return { catalog: [{ name: 'Матовый под ключ', price: 5500 }] };
    if (b.op === 'lead') return { messages: chats[b.id] || [] };
    if (b.op === 'reply') say(b.id, H, b.text);
    if (b.op === 'update') Object.assign(find(b.id), b.patch);
    if (b.op === 'bot_mode') mode = b.mode;
    return { bot_mode: mode };
  },
  last: () => ({ wa_only: [], map: Object.fromEntries(leads.map((l) => [l.id, { last: last(l.id), help: l.help || null, out: seen(l.id).some((m) => m.role !== C) }])) }),
  plan(b) {
    if (b.op === 'create') {
      const id = Math.max(...leads.map((l) => l.id)) + 1;
      leads.push({ id, name: b.name, phone: b.phone || '', address: b.address || '', note: b.note || null, source: 'сарафан', status: 'new', temp: 'hot', bot_on: false, last_at: new Date().toISOString() });
      return { id };
    }
    if (b.op === 'call') { say(b.id, 'system', b.dir === 'in' ? 'Клиент звонил нам' : 'Мы позвонили клиенту'); return {}; }
    const { id, code, op, ...patch } = b;
    Object.assign(find(id), patch);
    return {};
  },
  hint(b) { const l = find(b.lead_id); say(l.id, B, b.text); l.help = null; return { reply: b.text }; },
  ai() {
    const names = (f) => leads.filter(f).map((l) => l.name).join(', ') || 'никого';
    return { answer: 'Это демо, поэтому отвечаю готовой сводкой.\n• Сегодня замер: ' + names((l) => l.status === 'measure' && l.next_at === day(0)) + '\n• Боту нужна помощь: ' + names((l) => l.help) + '\n• Договоры: ' + names((l) => l.status === 'deal') };
  },
  assist: () => ({ group: '', filled: [], summary: '' }),
  fin(b) {
    if (b.op === 'deal_amount') find(b.id).amount = +b.amount;
    if (b.op === 'chat_clear') chats[b.id] = [];
    if (b.op === 'lead_delete') b.ids.forEach((id) => leads.splice(leads.indexOf(find(id)), 1));
    return {};
  },
  team(b) {
    const t = teams.find((x) => x.id === +b.id);
    if (b.op === 'team_add') { const id = Math.max(0, ...teams.map((x) => x.id)) + 1; teams.push({ id, name: 'Бригада ' + id, code: 'ДЕМО-' + id, phone: '' }); }
    if (b.op === 'team_del') teams.splice(teams.indexOf(t), 1);
    if (b.op === 'team_save' && b.name) t.name = b.name;
    return team();
  },
  send() { throw new Error('в демо файлы не отправляются'); }
};
window.fetch = async (url, o = {}) => {
  const f = api[String(url).replace(/^demo:\/potolki-/, '')];
  let out = {}, status = 200;
  try { if (f) out = f(JSON.parse(o.body || '{}')); } catch (e) { out = { error: e.message }; status = 400; }
  return new Response(JSON.stringify(out), { status, headers: { 'content-type': 'application/json' } });
};
// Терять в демо нечего, поэтому подтверждения не спрашиваем
window.confirm = () => true;
if (self !== top) document.documentElement.classList.add('framed');
// Номера выдуманы: звонки и WhatsApp из демо не открываем
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="tel:"], a[href*="wa.me"], #gearBtn');
  if (!a) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const box = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = a.id === 'gearBtn' ? 'В демо настройки закрыты' : 'Это демо, номер выдуман';
  document.getElementById('toastUndo').classList.add('hidden');
  box.classList.remove('hidden');
  setTimeout(() => box.classList.add('hidden'), 2500);
}, true);
})();
