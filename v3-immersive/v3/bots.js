/* V3 · раздел «ИИ-боты».
   0  вводная сцена: фильм (3D, голос CALM-1) + оглавление пяти ботов;
   1–4 B01–B04: единый движок сценариев (данные → узлы → варианты), у каждого бота свой вид и свои карточки;
   5  B05 Telegram: мини-фильм создания магазина — одна машина состояний ведёт видеослой (свет/камера) и живой DOM.
   Всё локально: ничего не отправляется, ссылок на мессенджеры и номеров нет. Все таймеры/обработчики — через ctx. */
(() => {
'use strict';
const { film, txt, scr, wa, $, $$, esc, RM, LITE, chat, SUBS, MSG } = V3;
const fmt = (n) => n.toLocaleString('ru-RU') + ' ₸';
const NOAUTO = RM || LITE;

/* ===== Иконки (свои, inline SVG) ===== */
const I = {
  wa: '<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  win: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 4v16M5 12h14"/>',
  sofa: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3Z"/><path d="M5 17v2M19 17v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
  nail: '<path d="M9 21V10a3 3 0 0 1 6 0v11"/><path d="M9 14h6"/><path d="M10.5 7.5c.5-1 2.5-1 3 0"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>',
  sci: '<circle cx="6" cy="18" r="2.5"/><circle cx="6" cy="6" r="2.5"/><path d="M8 8l12 10M8 16 20 6"/>',
  wave: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0"/><path d="M3 15c3-3 6 3 9 0s6 3 9 0"/>',
  leaf: '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15Z"/><path d="M5 19 13 11"/>',
  hands: '<path d="M7 20c-2-2-3-5-3-8l3-3 2 2"/><path d="M17 20c2-2 3-5 3-8l-3-3-2 2"/><path d="M9 11c1.5 2 4.5 2 6 0"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6Z"/>',
  foot: '<path d="M8 21c-2 0-3-2-3-4 0-3 2-4 2-7 0-2 1-4 3-4s3 2 3 4-1 3-1 5 1 2 1 3-1 3-5 3Z"/><circle cx="15" cy="5" r="1.2"/><circle cx="17.5" cy="7.5" r="1.1"/>',
  talk: '<path d="M4 6h12v8H8l-4 3Z"/><path d="M16 9h4v8l-3-2h-6v-1"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z"/>',
  calm: '<circle cx="12" cy="12" r="8"/><path d="M8.5 14s1.2 1.5 3.5 1.5 3.5-1.5 3.5-1.5"/><path d="M9 10h.01M15 10h.01"/>',
  q: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.5a2.3 2.3 0 1 1 3 2.2c-.6.2-.8.6-.8 1.3"/><path d="M12 16h.01"/>',
  tg: '<path d="M21 4 3 11l6 2 2 6 3-4 5 4Z"/><path d="M9 13l9-7"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10 6 10.8 3.5 12 3c1.2.5 2 3 0 6.8ZM14.2 12c3.8-2 6.3-1.2 6.8 0-.5 1.2-3 2-6.8 0ZM12 14.2c2 3.8 1.2 6.3 0 6.8-1.2-.5-2-3 0-6.8ZM9.8 12C6 14 3.5 13.2 3 12c.5-1.2 3-2 6.8 0Z"/>',
  bag: '<path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
};
const ic = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ''}</svg>`;

/* ===== Вводная сцена ===== */
const INTRO = 'media/v3/bots-intro.mp4';
/* Голос CALM-1 (синтетический), тайминги — по распознаванию речи (см. project/v3/notes/bots.md) */
SUBS[INTRO] = [[0.8, 4.0, 'ИИ-администратор отвечает вашим клиентам,'], [4.0, 7.6, 'принимает заявки и передаёт разговор человеку.']];
MSG['bots'] = 'Здравствуйте! Интересует ИИ-бот для моего бизнеса: WhatsApp-администратор или Telegram-бот, как в примерах.';

const TOC = [
  [1, 'wa', 'WhatsApp', 'цена · заявка', '#25d39a'],
  [2, 'flower', 'Салон красоты', 'мастер · календарь', '#ff8fb1'],
  [3, 'leaf', 'Массаж', 'вид · длительность', '#ffc27a'],
  [4, 'heart', 'Ресурсный центр', 'запрос → специалист', '#a99cff']
];
/* оглавление — отдельный ряд под фильмом и заголовком: на 390×844 весь выбор виден на первом экране */
const tocHtml = `<nav class="btoc rv" style="--i:4" aria-label="Пять примеров ботов">${TOC.map(([n, k, t, s, c], i) => `<button type="button" class="bcard press" data-goto="${n}" style="--ac:${c};--k:${i}"><span class="bic">${ic(k)}</span><span class="bct"><b>${t}</b><small>${s}</small></span></button>`).join('')}`
  + `<button type="button" class="bcard tgc press" data-goto="5" style="--ac:#2aabee;--k:4"><span class="bic">${ic('tg')}</span><span class="bct"><b>Telegram-магазин</b><small>мини-фильм и живой бот: каталог, корзина, подписка</small></span><i aria-hidden="true">▶</i></button></nav>`;

const intro = {
  html: scr(film({ src: INTRO, poster: 'img/v3/bots-intro.webp', audio: 1, subs: 1, badge: 'Пример', label: 'ИИ-администратор отвечает клиенту и собирает заявку', cap: 'Клиент спрашивает о записи, ИИ-администратор предлагает время и передаёт заявку администратору.' }),
    txt({ kick: 'ИИ-боты', h: 'Создадим|вашего ИИ-|администратора', p: 'Отвечает клиентам, записывает и передаёт разговор человеку.', acts: wa('bots', 'Хочу такого бота') }) + tocHtml, 'bintro'),
  msg: 'bots'
};

/* ===== Движок B01–B04 ===== */
const phoneHtml = (o) => `<div class="bstage plx" data-bot="${o.id}" style="--ac:${o.ac}">
  <div class="phone bph"><div class="scrn">
    <div class="cht-h"><span class="av">${ic(o.ic)}</span><div><b>${o.name}</b><small data-st>в сети</small></div></div>
    <div class="msgs" aria-live="polite" aria-label="Переписка с ботом"></div>
    <div class="kb bkb" data-kb></div>
    <form class="inp" data-form autocomplete="off"><input name="q" maxlength="160" enterkeyhint="send" aria-label="Сообщение боту" placeholder="${o.ph || 'Напишите вопрос'}"><button type="submit" aria-label="Отправить">${ic('tg')}</button></form>
  </div><div class="finger" aria-hidden="true"></div><div class="bhint" aria-hidden="true">Управление у вас</div></div></div>`;
const sideHtml = (o) => txt({ tag: 'Интерактивный пример', h: o.h, p: o.p,
  more: `<div class="bq rv" style="--i:4"><span class="bql">Спросите сами:</span><div class="chips">${o.quick.map((q) => `<button type="button" class="press" data-quick="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`,
  acts: wa('bots', 'Хочу такого бота') + '<button type="button" class="btn press" data-replay>↻ Повторить</button><button type="button" class="btn ghost press" data-skip>Пропустить показ</button>' });

function botScene(cfg) {
  return { id: cfg.id, msg: 'bots', html: scr(phoneHtml(cfg), sideHtml(cfg), 'bscr'), enter: (ctx) => runBot(ctx, cfg) };
}

/* карточки внутри пузыря: каждая кнопка — вариант ответа (data-o), устаревшие гасятся по поколению (data-g) */
const VIEW = {
  svc: (os) => `<div class="bgrid">${os.map((o) => `<button type="button" class="bsvc press" ${o.a} style="--i:${o.i}"><span class="si">${ic(o.ic)}</span><b>${o.t}</b><small>${o.sub || ''}</small></button>`).join('')}</div>`,
  who: (os) => `<div class="bwho">${os.map((o) => `<button type="button" class="bper press" ${o.a} style="--i:${o.i}"><span class="mono" style="--h:${o.h || 190}">${o.mono || ic('user')}</span><span><b>${o.t}</b><small>${o.sub || ''}</small></span></button>`).join('')}</div>`,
  cal: (os) => `<div class="bcal" role="group" aria-label="День">${os.map((o) => `<button type="button" class="bday press" ${o.a} style="--i:${o.i}" aria-label="${o.t}"><small>${o.wd}</small><b>${o.d}</b></button>`).join('')}</div>`,
  slots: (os) => `<div class="bslots" role="group" aria-label="Время">${os.map((o) => `<button type="button" class="bslot press ${o.busy ? 'busy' : ''}" ${o.a} style="--i:${o.i}" ${o.busy ? 'aria-label="' + o.t + ', занято"' : ''}>${o.t}${o.busy ? '<small>занято</small>' : ''}</button>`).join('')}</div>`,
  dur: (os) => `<div class="bdur">${os.map((o) => `<button type="button" class="bdr press" ${o.a} style="--i:${o.i};--p:${o.p}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="tr"/><circle cx="18" cy="18" r="15" class="fg" pathLength="100"/></svg><b>${o.t}</b><small>${o.sub}</small></button>`).join('')}</div>`
};
const rowsHtml = (rows) => rows.filter((r) => r[1]).map(([k, v], i) => `<div class="lc-r" style="--i:${i}"><span>${k}</span><b>${esc(v)}</b></div>`).join('');

function runBot(ctx, cfg) {
  const root = ctx.el, st = $('.bstage', root), box = $('.msgs', st), kb = $('[data-kb]', st), stEl = $('[data-st]', st), form = $('[data-form]', st), inp = $('input', form), send = $('button', form), fg = $('.finger', st), hint = $('.bhint', st), skip = $('[data-skip]', root);
  const S = { busy: false, auto: !NOAUTO, state: {}, gen: 0, opts: {}, expect: null, node: null };
  box.innerHTML = ''; kb.innerHTML = ''; inp.value = ''; fg.className = 'finger'; hint.classList.remove('on'); st.classList.remove('done');
  inp.placeholder = cfg.ph || 'Напишите вопрос';
  skip.hidden = !S.auto;

  const status = (t) => { stEl.textContent = t; };
  async function say(p) {
    if (!ctx.alive()) return false;
    status('печатает…'); const ty = chat.typing(box);
    const ok = await ctx.wait(RM ? 0 : 420 + Math.min(900, p.length * 11)); ty.remove(); if (!ok) return false;
    status('в сети'); await chat.words(ctx, box, p); return ctx.alive();
  }
  function card(html, cls = '') { const m = chat.bubble(box, html, 'in mcard ' + cls, true); return m; }
  function setOpts(list) {
    S.gen++; S.opts = {}; const g = S.gen; const kbList = [], cardList = [];
    list.forEach((o, i) => { const k = 'o' + i; S.opts[k] = o; const x = { ...o, i, a: `data-o="${k}" data-g="${g}" data-t="${esc(o.t)}"` }; (o.kb ? kbList : cardList).push(x); });
    kb.innerHTML = kbList.map((o) => `<button type="button" class="press" ${o.a}>${o.t}</button>`).join('');
    kb.classList.toggle('on', kbList.length > 0);
    return cardList;
  }
  function lockOld() { $$('[data-o]', st).forEach((b) => { b.disabled = true; }); kb.innerHTML = ''; kb.classList.remove('on'); }

  async function run(id) {
    const n = cfg.nodes[id]; if (!n) return false; S.node = id;
    if (n.set) Object.assign(S.state, n.set(S.state));
    S.expect = n.expect || null; inp.placeholder = n.ph || cfg.ph || 'Напишите вопрос';
    const parts = [].concat(typeof n.say === 'function' ? n.say(S.state) : (n.say || []));
    for (const p of parts) if (!(await say(p))) return false;
    const opts = (typeof n.opts === 'function' ? n.opts(S.state) : (n.opts || [])).map((o) => (Array.isArray(o) ? { t: o[0], go: o[1], set: o[2], kb: 1 } : o));
    const cardOpts = setOpts(opts);
    if (n.lead) { const L = n.lead(S.state); const m = card(`<div class="lc"><b class="lc-h">${L.t}</b>${rowsHtml(L.rows)}<small class="lc-n">${L.note || 'Пример: заявка никуда не отправлена'}</small></div>`, 'mlead'); m.setAttribute('role', 'status'); st.classList.add('done'); }
    if (n.view) card((n.head ? `<p class="mh">${n.head(S.state)}</p>` : '') + VIEW[n.view](cardOpts) + (n.foot ? `<p class="mf">${n.foot}</p>` : ''), 'v-' + n.view);
    else if (n.rows) card(`<div class="lc sum"><b class="lc-h">${n.rowsT || 'Проверьте запись'}</b>${rowsHtml(n.rows(S.state))}${n.foot ? `<small class="lc-n">${n.foot}</small>` : ''}</div>`, 'msum');
    return true;
  }
  async function pick(o, said) {
    if (S.busy || !ctx.alive()) return; S.busy = true; lockOld();
    if (o.set) Object.assign(S.state, typeof o.set === 'function' ? o.set(S.state) : o.set);
    const m = chat.bubble(box, said || o.say || o.t, 'out');
    if (!(await chat.status(ctx, m))) return;
    await run(o.go);
    if (ctx.alive()) S.busy = false;
  }
  async function free(text) {
    if (S.busy || !ctx.alive()) return; const t = text.trim(); if (!t) return;
    const low = t.toLowerCase().replace(/ё/g, 'е');
    if (S.expect) { const k = S.expect; const n = cfg.nodes[S.node]; return pick({ t, go: n.next, set: { [k]: t.slice(0, 40) } }, t); }
    // 1) вариант на экране; 2) утверждённые сценарии по ключевым словам; 3) честное «не знаю»
    const cur = Object.values(S.opts).find((o) => o.t.length > 2 && (low.includes(o.t.toLowerCase().replace(/ё/g, 'е')) || o.t.toLowerCase().replace(/ё/g, 'е').startsWith(low)));
    if (cur && cur.go) return pick(cur, t);
    const hit = cfg.match.find(([re]) => re.test(low));
    if (hit && hit[1].go) return pick(hit[1], t);
    S.busy = true; const keep = Object.values(S.opts); lockOld();
    const m = chat.bubble(box, t, 'out'); if (!(await chat.status(ctx, m))) return;
    const a = hit ? hit[1].a : cfg.unknown;
    if (!(await say(a))) return;
    const back = keep.length ? keep : [];
    const extra = hit ? [] : [{ t: cfg.humanT || 'Передать администратору', go: 'human', kb: 1 }];
    const list = [...extra, ...back.filter((o) => o.go !== 'human')];
    const cardOpts = setOpts(list);
    if (cardOpts.length) { const n = cfg.nodes[S.node]; if (n && n.view) card(VIEW[n.view](cardOpts), 'v-' + n.view); }
    S.busy = false;
  }

  ctx.on(st, 'click', (e) => {
    const b = e.target.closest('[data-o]'); if (!b || b.disabled || +b.dataset.g !== S.gen || S.busy) return;
    const o = S.opts[b.dataset.o]; if (!o) return; b.classList.add('sel'); pick(o);
  });
  ctx.on(form, 'submit', (e) => { e.preventDefault(); if (S.busy) return; const v = inp.value; inp.value = ''; free(v); });
  ctx.on(root, 'click', (e) => {
    const q = e.target.closest('[data-quick]'); if (q) { stopAuto(); free(q.dataset.quick); return; }
    if (e.target.closest('[data-replay]')) { ctx.restart(); return; }
    if (e.target.closest('[data-skip]')) stopAuto(true);
  });
  /* касание передаёт управление: автопроигрыш останавливается, палец исчезает */
  function stopAuto(show = true) {
    if (!S.auto) return; S.auto = false; skip.hidden = true;
    fg.classList.remove('on', 'tap'); if (S.typingAuto) { inp.value = ''; S.typingAuto = false; }
    if (show) { hint.classList.add('on'); ctx.later(() => hint.classList.remove('on'), 1800); }
  }
  ctx.on(root, 'pointerdown', (e) => { if (e.isTrusted && !e.target.closest('[data-replay]')) stopAuto(); }, { capture: true });
  ctx.on(inp, 'keydown', () => stopAuto(false));

  const okAuto = () => S.auto && ctx.alive();
  function inView(el) { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); if (box.contains(el) && (r.top < b.top || r.bottom > b.bottom)) box.scrollTop += r.top - b.top - 12; }
  async function autoplay() {
    if (!(await ctx.wait(900))) return;
    for (const step of cfg.auto) {
      while (S.busy) if (!(await ctx.wait(120))) return;
      if (!okAuto() || !(await ctx.wait(700)) || !okAuto()) return;
      if (step.type) {
        if (!(await chat.finger(ctx, fg, inp, false)) || !okAuto()) return;
        S.typingAuto = true;
        for (const ch of step.type) { inp.value += ch; if (!(await ctx.wait(/[ ,.?]/.test(ch) ? 95 : 45)) || !okAuto()) return; }
        if (!(await chat.finger(ctx, fg, send)) || !okAuto()) return;
        S.typingAuto = false; const v = inp.value; inp.value = ''; fg.classList.remove('on'); free(v);
      } else {
        const b = $$('[data-o]', st).find((x) => +x.dataset.g === S.gen && x.dataset.t === step);
        if (!b) return; inView(b);
        if (!(await chat.finger(ctx, fg, b)) || !okAuto()) return;
        fg.classList.remove('on'); b.click();
      }
    }
    while (S.busy) if (!(await ctx.wait(120))) return;
    if (okAuto()) { S.auto = false; skip.hidden = true; fg.classList.remove('on'); }
  }

  (async () => { S.busy = true; const ok = await run('start'); if (!ok) return; S.busy = false; if (S.auto) autoplay(); })();
}

/* ===== Данные B01–B04 (компании вымышленные, цены — «цены примера») ===== */
const B01 = {
  id: 'b01', ic: 'wa', ac: '#25d39a', name: 'Клининг · ИИ-администратор', ph: 'Спросите о цене или услуге',
  h: 'Создадим|ИИ-администратора для WhatsApp', p: 'Отвечает на вопросы о ценах, ведёт клиента к заявке или к нужному специалисту и сам собирает карточку заявки для вас.',
  quick: ['Как оплатить?', 'Выезжаете в любой район?', 'Работаете в праздники?'],
  humanT: 'Передать администратору',
  unknown: 'На этот вопрос в примере нет утверждённого ответа, поэтому я не буду его выдумывать. Могу передать вопрос администратору — он ответит в этом чате.',
  auto: [{ type: 'Здравствуйте! Сколько стоит уборка квартиры?' }, '2 комнаты', 'Оставить заявку', 'Завтра, 10:00', { type: 'Алия' }],
  match: [
    [/уборк|квартир|комнат/, { go: 'rooms', set: { svc: 'Уборка квартиры' } }],
    [/окн|стекл/, { go: 'windows', set: { svc: 'Мойка окон' } }],
    [/диван|мебел|химчист|кресл|матрас/, { go: 'sofa', set: { svc: 'Химчистка мебели' } }],
    [/человек|менеджер|оператор|администратор|позов/, { go: 'human' }],
    [/бригад|специалист|мастер|кто приед/, { go: 'team' }],
    [/запис|заявк|заказат|оформ/, { go: 'when' }],
    [/оплат|карт|налич|перевод|kaspi|каспи/, { a: 'Оплата после уборки — наличными или переводом (условия примера). Предоплату не берём.' }],
    [/район|адрес|выезж|выезд|город/, { a: 'Выезжаем по всему городу, доплаты за район в примере нет. Точный адрес уточним при подтверждении.' }],
    [/средств|химия|пылесос|инвентар|свое|своё/, { a: 'Средства и инвентарь привозим с собой. Можно попросить гипоаллергенные — отметим в заявке.' }],
    [/сколько|цен|стоим|прайс|стоит/, { a: 'Цена зависит от услуги и объёма. Выберите услугу — посчитаю ориентир.' }],
    [/здравств|привет|добр/, { a: 'Здравствуйте! Подскажу цену и запишу на уборку. Выберите услугу ниже или напишите вопрос.' }]
  ],
  nodes: {
    start: { say: ['Здравствуйте! Я ИИ-администратор клининговой службы. Подскажу цену, отвечу на вопросы и запишу на удобное время.'],
      opts: [['Уборка квартиры', 'rooms', { svc: 'Уборка квартиры' }], ['Мойка окон', 'windows', { svc: 'Мойка окон' }], ['Химчистка мебели', 'sofa', { svc: 'Химчистка мебели' }], ['Позвать человека', 'human']] },
    rooms: { say: ['Уборка квартиры — от 15 000 ₸ за однокомнатную (цены примера). Сколько у вас комнат?'],
      opts: [['1 комната', 'price', { qty: '1 комната', sum: 15000 }], ['2 комнаты', 'price', { qty: '2 комнаты', sum: 20000 }], ['3 и больше', 'price', { qty: '3+ комнаты', sum: 26000 }]] },
    windows: { say: ['Мойка окон — от 2 500 ₸ за створку (цены примера). Сколько окон?'],
      opts: [['До 4 окон', 'price', { qty: 'до 4 окон', sum: 12000 }], ['5–8 окон', 'price', { qty: '5–8 окон', sum: 20000 }], ['Больше 8', 'price', { qty: 'больше 8 окон', sum: 28000 }]] },
    sofa: { say: ['Химчистка мебели на дому — от 12 000 ₸ за диван (цены примера). Что чистим?'],
      opts: [['Диван', 'price', { qty: 'диван', sum: 12000 }], ['Диван и 2 кресла', 'price', { qty: 'диван и 2 кресла', sum: 20000 }], ['Матрас', 'price', { qty: 'матрас', sum: 10000 }]] },
    price: { say: (s) => [`${s.svc}, ${s.qty} — примерно ${fmt(s.sum)}. Средства и инвентарь привозим с собой. Это цены примера: точную сумму подтвердит администратор.`],
      opts: [['Оставить заявку', 'when'], ['Выбрать специалиста', 'team'], ['Позвать человека', 'human']] },
    team: { say: ['Свободны две бригады (пример). Кого выбрать?'], view: 'who',
      opts: [{ t: 'Бригада «Север»', sub: '2 человека · эко-средства', mono: 'С', h: 160, go: 'when', set: { team: 'Бригада «Север»' } }, { t: 'Бригада «Юг»', sub: '3 человека · большие площади', mono: 'Ю', h: 30, go: 'when', set: { team: 'Бригада «Юг»' } }, { t: 'Любая свободная', sub: 'быстрее подберём время', go: 'when', set: { team: 'любая свободная' } }] },
    when: { say: ['Когда удобно? Вот ближайшие окна:'], view: 'slots',
      opts: [{ t: 'Завтра, 10:00', go: 'name', set: { when: 'завтра, 10:00' } }, { t: 'Завтра, 15:00', go: 'name', set: { when: 'завтра, 15:00' } }, { t: 'Суббота, 11:00', go: 'name', set: { when: 'суббота, 11:00' } }] },
    name: { say: ['Как к вам обращаться? Напишите имя — в примере подойдёт любое.'], expect: 'name', next: 'lead', ph: 'Ваше имя (пример)' },
    lead: { say: (s) => [`Спасибо, ${s.name}! Заявка готова — администратор подтвердит время в этом чате.`],
      lead: (s) => ({ t: 'Заявка · WhatsApp', rows: [['Услуга', s.svc], ['Объём', s.qty], ['Ориентир', s.sum && fmt(s.sum) + ' (цены примера)'], ['Специалист', s.team], ['Когда', s.when], ['Имя', s.name]] }),
      opts: [['Задать вопрос', 'ask'], ['Позвать человека', 'human']] },
    ask: { say: ['Спрашивайте — например, про оплату, районы или средства.'] },
    human: { say: (s) => [`Передаю разговор администратору${s.svc ? ' вместе с историей: ' + s.svc.toLowerCase() : ''}. Он продолжит в этом же чате.`],
      lead: (s) => ({ t: 'Передача человеку', rows: [['Тема', s.svc || 'общий вопрос'], ['Когда', s.when], ['История', 'передаётся целиком']], note: 'Пример: уведомление никому не отправлено' }), opts: [['Вернуться к услугам', 'start']] }
  }
};

const day = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d; };
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const B02 = {
  id: 'b02', ic: 'flower', ac: '#ff8fb1', name: 'Салон «Пион» · запись', ph: 'Спросите о процедуре',
  h: 'Создадим|бота записи для салона', p: 'Клиент выбирает процедуру, мастера и время в календаре. Занятое время бот видит и сразу предлагает соседнее свободное.',
  quick: ['Сколько стоит маникюр?', 'Можно перенести запись?', 'Есть парковка?'],
  unknown: 'Этого в примере нет, и выдумывать я не буду. Могу передать вопрос администратору салона.',
  auto: ['Маникюр', 'Айгерим', 'Завтра', '16:00', '17:30', 'Подтвердить'],
  match: [
    [/маник|ногт|педик/, { go: 'master', set: { svc: 'Маникюр', price: 6000 } }],
    [/окраш|цвет|блонд|тонир/, { go: 'master', set: { svc: 'Окрашивание', price: 18000 } }],
    [/стриж|подстри/, { go: 'master', set: { svc: 'Стрижка', price: 7000 } }],
    [/уклад|причес/, { go: 'master', set: { svc: 'Укладка', price: 5000 } }],
    [/человек|администратор|менеджер/, { go: 'human' }],
    [/сколько|цен|стоим|прайс/, { a: 'Цены примера: маникюр от 6 000 ₸, стрижка от 7 000 ₸, окрашивание от 18 000 ₸, укладка от 5 000 ₸. Точную стоимость назовёт мастер.' }],
    [/перенес|отмен|опозд/, { a: 'Перенести или отменить запись можно прямо здесь: напишите «перенести», и я покажу свободное время.' }]
  ],
  nodes: {
    start: { say: ['Здравствуйте! Я ИИ-администратор салона. Помогу выбрать процедуру и записаться к мастеру.'], view: 'svc', head: () => 'Что вас интересует? <span class="pm">цены примера</span>',
      opts: [{ t: 'Маникюр', sub: 'от 6 000 ₸', ic: 'nail', go: 'master', set: { svc: 'Маникюр', price: 6000 } }, { t: 'Окрашивание', sub: 'от 18 000 ₸', ic: 'drop', go: 'master', set: { svc: 'Окрашивание', price: 18000 } }, { t: 'Стрижка', sub: 'от 7 000 ₸', ic: 'sci', go: 'master', set: { svc: 'Стрижка', price: 7000 } }, { t: 'Укладка', sub: 'от 5 000 ₸', ic: 'wave', go: 'master', set: { svc: 'Укладка', price: 5000 } }] },
    master: { say: (s) => [`${s.svc} — отличный выбор. К кому записать?`], view: 'who',
      opts: [{ t: 'Айгерим', sub: 'ближайшее окно — завтра', mono: 'А', h: 330, go: 'date', set: { master: 'Айгерим' } }, { t: 'Дана', sub: 'ближайшее окно — послезавтра', mono: 'Д', h: 280, go: 'date', set: { master: 'Дана' } }, { t: 'Любой мастер', sub: 'подберу по времени', go: 'date', set: { master: 'любой мастер' } }] },
    date: { say: ['Выберите день:'], view: 'cal',
      opts: () => [0, 1, 2, 3, 4].map((k) => { const d = day(k + 1); const t = k ? `${WD[d.getDay()]} ${d.getDate()}` : 'Завтра'; return { t, wd: k ? WD[d.getDay()] : 'завтра', d: d.getDate(), go: 'time', set: { date: k ? t : 'завтра' } }; }) },
    time: { say: (s) => [`${s.date[0].toUpperCase() + s.date.slice(1)}, ${s.master === 'любой мастер' ? 'любой мастер' : 'мастер ' + s.master}. Свободное время:`], view: 'slots',
      opts: [{ t: '10:00', go: 'confirm', set: { time: '10:00' } }, { t: '12:30', go: 'confirm', set: { time: '12:30' } }, { t: '15:00', go: 'confirm', set: { time: '15:00' } }, { t: '16:00', busy: 1, go: 'busy' }, { t: '17:30', go: 'confirm', set: { time: '17:30' } }, { t: '19:00', go: 'confirm', set: { time: '19:00' } }] },
    busy: { say: (s) => [`16:00 ${s.master === 'любой мастер' ? 'у всех мастеров' : 'у мастера ' + s.master} уже занято. Рядом свободно 15:00 и 17:30 — подойдёт?`],
      opts: [['15:00', 'confirm', { time: '15:00' }], ['17:30', 'confirm', { time: '17:30' }], ['Другой день', 'date']] },
    confirm: { say: ['Проверьте, всё верно?'], rows: (s) => [['Процедура', s.svc], ['Мастер', s.master], ['Когда', `${s.date}, ${s.time}`], ['Стоимость', `от ${fmt(s.price)} (цены примера)`]],
      opts: [['Подтвердить', 'done'], ['Изменить время', 'time']] },
    done: { say: ['Готово, запись подтверждена! В настоящем боте здесь же придёт напоминание накануне.'],
      lead: (s) => ({ t: 'Запись · салон', rows: [['Процедура', s.svc], ['Мастер', s.master], ['Когда', `${s.date}, ${s.time}`], ['Стоимость', `от ${fmt(s.price)}`]], note: 'Пример: запись не создана, напоминание не отправлено' }), opts: [['Записаться ещё', 'start']] },
    human: { say: ['Передаю разговор администратору салона — он ответит здесь же.'], lead: (s) => ({ t: 'Передача человеку', rows: [['Тема', s.svc || 'вопрос клиента'], ['История', 'передаётся целиком']], note: 'Пример: уведомление никому не отправлено' }), opts: [['К процедурам', 'start']] }
  }
};

const MT = { 'Классический': 1, 'Расслабляющий': 1.1, 'Спортивный': 1.2, 'Массаж стоп': 0.8 };
const B03 = {
  id: 'b03', ic: 'leaf', ac: '#ffc27a', name: 'Массажный салон · запись', ph: 'Спросите о массаже',
  h: 'Создадим|бота для массажного салона', p: 'Помогает выбрать вид массажа и длительность, показывает свободное время и подтверждает запись. Без медицинских обещаний — только то, что вы утвердили.',
  quick: ['Массаж вылечит спину?', 'Что взять с собой?', 'Есть абонементы?'],
  unknown: 'На этот вопрос в примере нет утверждённого ответа — выдумывать не буду. Передать его администратору?',
  auto: [{ type: 'Хочу расслабляющий массаж после работы' }, '60 минут', 'Сегодня, 19:30', 'Подтвердить'],
  match: [
    [/лечи|вылеч|болит|боль|грыж|давлен|беремен|врач|медицин|остеохондроз|сколиоз|диагноз/, { a: 'Я не даю медицинских советов и не обещаю лечебного эффекта. Если есть боль, жалобы или противопоказания, сначала посоветуйтесь с врачом. Могу передать вопрос администратору.' }],
    [/расслаб|отдох|стресс|устал/, { go: 'dur', set: { kind: 'Расслабляющий' } }],
    [/классич/, { go: 'dur', set: { kind: 'Классический' } }],
    [/спорт|трениров/, { go: 'dur', set: { kind: 'Спортивный' } }],
    [/стоп|ног/, { go: 'dur', set: { kind: 'Массаж стоп' } }],
    [/с собой|взять|полотен|одежд|душ/, { a: 'Брать ничего не нужно: полотенца и всё необходимое есть в салоне (условия примера).' }],
    [/сколько|цен|стоим|прайс/, { a: 'Цены примера: 30 минут — от 6 000 ₸, 60 минут — от 10 000 ₸, 90 минут — от 14 000 ₸. Выберите вид массажа — посчитаю точнее.' }],
    [/человек|администратор|менеджер/, { go: 'human' }]
  ],
  nodes: {
    start: { say: ['Здравствуйте! Я ИИ-администратор массажного салона. Подберу вид массажа, длительность и удобное время.'], view: 'svc', head: () => 'Какой массаж интересует?',
      opts: [{ t: 'Классический', sub: 'всё тело, умеренный темп', ic: 'hands', go: 'dur', set: { kind: 'Классический' } }, { t: 'Расслабляющий', sub: 'мягкий темп, тёплое масло', ic: 'leaf', go: 'dur', set: { kind: 'Расслабляющий' } }, { t: 'Спортивный', sub: 'интенсивнее, для активных', ic: 'bolt', go: 'dur', set: { kind: 'Спортивный' } }, { t: 'Массаж стоп', sub: 'стопы и голени', ic: 'foot', go: 'dur', set: { kind: 'Массаж стоп' } }] },
    dur: { say: (s) => [`${s.kind} массаж. Какая длительность?`], view: 'dur', foot: 'Цены примера',
      opts: (s) => [30, 60, 90].map((m) => { const p = Math.round(({ 30: 6000, 60: 10000, 90: 14000 })[m] * MT[s.kind] / 500) * 500; return { t: m + ' минут', sub: fmt(p), p: m / 90 * 100, go: 'time', set: { min: m + ' минут', price: p } }; }) },
    time: { say: ['Свободное время:'], view: 'slots',
      opts: [{ t: 'Сегодня, 18:00', busy: 1, go: 'busy' }, { t: 'Сегодня, 19:30', go: 'confirm', set: { when: 'сегодня, 19:30' } }, { t: 'Завтра, 10:00', go: 'confirm', set: { when: 'завтра, 10:00' } }, { t: 'Завтра, 16:30', go: 'confirm', set: { when: 'завтра, 16:30' } }] },
    busy: { say: ['На 18:00 уже записались. Свободно сегодня в 19:30 или завтра в 10:00.'], opts: [['Сегодня, 19:30', 'confirm', { when: 'сегодня, 19:30' }], ['Завтра, 10:00', 'confirm', { when: 'завтра, 10:00' }]] },
    confirm: { say: ['Проверьте запись:'], rows: (s) => [['Массаж', s.kind], ['Длительность', s.min], ['Когда', s.when], ['Стоимость', fmt(s.price) + ' (цены примера)']],
      foot: 'Массаж — не медицинская услуга. Если есть противопоказания или сомнения, сначала посоветуйтесь с врачом.', opts: [['Подтвердить', 'done'], ['Изменить время', 'time']] },
    done: { say: ['Записал! Ждём вас. Если планы изменятся — напишите здесь, перенесу.'],
      lead: (s) => ({ t: 'Запись · массаж', rows: [['Массаж', s.kind], ['Длительность', s.min], ['Когда', s.when], ['Стоимость', fmt(s.price)]], note: 'Пример: запись не создана' }), opts: [['Записаться ещё', 'start']] },
    human: { say: ['Передаю вопрос администратору — он ответит здесь же.'], lead: (s) => ({ t: 'Передача человеку', rows: [['Тема', s.kind ? 'массаж: ' + s.kind.toLowerCase() : 'вопрос клиента'], ['История', 'передаётся целиком']], note: 'Пример: уведомление никому не отправлено' }), opts: [['К видам массажа', 'start']] }
  }
};

const SPEC = { 'Логопед': ['talk', 'речь и общение ребёнка'], 'Психолог': ['calm', 'тревога, стресс, состояние'], 'Семейный консультант': ['heart', 'отношения в семье'], 'Социальный педагог': ['q', 'учёба, документы, поддержка'] };
const specOpts = (go = 'format') => Object.entries(SPEC).map(([t, [k, sub]]) => ({ t, sub, ic: k, go, set: { spec: t } }));
const B04 = {
  id: 'b04', ic: 'heart', ac: '#a99cff', name: 'Ресурсный центр · консультации', ph: 'Опишите вопрос без имён',
  h: 'Создадим|бота для консультаций', p: 'Бережно выясняет запрос, подсказывает подходящего специалиста, записывает на консультацию и передаёт краткое описание — без лишних личных данных.',
  quick: ['Ребёнок плохо спит', 'Постоянная тревога', 'Сколько стоит консультация?'],
  unknown: 'Не уверен, что правильно понял, а гадать не буду. Могу передать вопрос дежурному консультанту — он подберёт специалиста.',
  humanT: 'Передать консультанту',
  auto: [{ type: 'Сыну 4 года, он мало говорит. К кому обратиться?' }, 'Записаться', 'Онлайн', 'Ср, 17:00'],
  match: [
    [/суицид|покончить|убить себя|не хочу жить|насили|бьет|избива/, { a: 'Если вам или кому-то рядом угрожает опасность — обратитесь в экстренные службы прямо сейчас. Этот бот не заменяет экстренную помощь. Могу передать ваш вопрос консультанту.' }],
    [/реч|говор|слов|звук|логопед|заика|молчит/, { go: 'dir', set: { spec: 'Логопед', topic: 'развитие речи ребёнка' } }],
    [/тревог|стресс|паник|страх|устал|выгор|грус|депресс|сон|спит|спать/, { go: 'dir', set: { spec: 'Психолог', topic: 'тревога и самочувствие' } }],
    [/семь|муж|жена|ссор|развод|подрост|родител|конфликт/, { go: 'dir', set: { spec: 'Семейный консультант', topic: 'отношения в семье' } }],
    [/школ|учеб|документ|пособи|льгот|инклюз/, { go: 'dir', set: { spec: 'Социальный педагог', topic: 'учёба и документы' } }],
    [/сколько|цен|стоим|платн|бесплат/, { a: 'Условия консультаций в этом примере не заданы — в настоящем боте здесь будут ваши утверждённые условия. Записать вас на первичную консультацию?' }],
    [/человек|консультант|администратор/, { go: 'human' }]
  ],
  nodes: {
    start: { say: ['Здравствуйте! Я ИИ-администратор ресурсного центра. Коротко опишите, с чем хотите прийти, — подскажу специалиста и запишу на консультацию.', 'Имена и личные подробности писать не нужно.'],
      opts: [['Развитие речи ребёнка', 'dir', { spec: 'Логопед', topic: 'развитие речи ребёнка' }], ['Трудности в семье', 'dir', { spec: 'Семейный консультант', topic: 'отношения в семье' }], ['Тревога и стресс', 'dir', { spec: 'Психолог', topic: 'тревога и самочувствие' }], ['Не знаю, к кому', 'unsure']] },
    unsure: { say: ['Ничего страшного. Опишите ситуацию своими словами в одном-двух предложениях — без имён.'] },
    dir: { say: (s) => [`Похоже, вам подойдёт ${s.spec.toLowerCase()}. На первичной консультации специалист выслушает и предложит, что делать дальше.`], view: 'svc', head: (s) => `Направление: <b>${s.spec}</b>`,
      opts: (s) => [{ t: 'Записаться', sub: s.spec.toLowerCase(), ic: SPEC[s.spec][0], go: 'format' }, { t: 'Другой специалист', sub: 'выбрать самому', ic: 'q', go: 'choose' }] },
    choose: { say: ['Выберите специалиста:'], view: 'svc', opts: () => specOpts() },
    format: { say: ['Как удобнее встретиться?'], opts: [['Очно', 'slot', { fmt: 'очно' }], ['Онлайн', 'slot', { fmt: 'онлайн' }]] },
    slot: { say: (s) => [`${s.spec}, ${s.fmt}. Ближайшее время:`], view: 'slots',
      opts: [{ t: 'Вт, 11:00', go: 'hand', set: { when: 'вторник, 11:00' } }, { t: 'Ср, 17:00', go: 'hand', set: { when: 'среда, 17:00' } }, { t: 'Чт, 10:30', go: 'hand', set: { when: 'четверг, 10:30' } }] },
    hand: { say: ['Записал. Передаю специалисту краткое описание запроса — без ваших личных данных. Он подтвердит время в этом чате.'],
      lead: (s) => ({ t: 'Передача специалисту', rows: [['Запрос', s.topic || 'по описанию клиента'], ['Специалист', s.spec], ['Формат', s.fmt], ['Когда', s.when], ['Личные данные', 'не собирались']], note: 'Пример: никому не передано' }), opts: [['Задать ещё вопрос', 'unsure']] },
    human: { say: ['Передаю ваш вопрос дежурному консультанту — он ответит в этом чате.'], lead: (s) => ({ t: 'Передача консультанту', rows: [['Запрос', s.topic || 'требует уточнения'], ['Личные данные', 'не собирались']], note: 'Пример: никому не передано' }), opts: [['Выбрать направление', 'choose']] }
  }
};
B04.nodes.choose.opts = () => specOpts();

/* ===== B05 · Telegram-магазин: мини-фильм → живое демо ===== */
const P = {
  m01: ['Водолазка «Бордо»', 12900, ['S', 'M', 'L'], 'бордовый'],
  m04: ['Свитер «Косы»', 21900, ['S', 'M', 'L'], 'молочный'],
  m05: ['Топ «Сатин»', 9900, ['XS', 'S', 'M'], 'шампань'],
  m02: ['Костюм «Кашемир»', 32900, ['S', 'M', 'L', 'XL'], 'бежевый'],
  m13: ['Худи «Облако»', 17900, ['S', 'M', 'L'], 'серый меланж']
};
const TGV = 'media/v3/bots-tg.mp4';
const PH = ['Задача', 'Меню', 'Каталог', 'Подписка', 'Ваш ход'];
const tgScene = {
  id: 'tg', msg: 'bots', manualFilm: true,
  html: scr(`<div class="tgstage plx" data-anchor>
    <video class="tgv" muted playsinline preload="none" disablepictureinpicture aria-hidden="true" poster="img/v3/bots-tg.webp"></video>
    <div class="tgtask" aria-hidden="true"><small>Задача</small><p data-task></p></div>
    <div class="tgph-w"><div class="phone tg tgph"><div class="scrn">
      <div class="cht-h"><span class="av">${ic('bag')}</span><div><b>LIZZA · магазин</b><small data-st>бот</small></div><span class="tgcart" data-cart aria-label="Корзина">${ic('bag')}<i>0</i></span></div>
      <div class="tgnote" data-note role="status"></div>
      <div class="msgs" role="log" aria-live="polite" aria-label="Переписка с ботом магазина"></div>
      <div class="kb tgkb" data-kb aria-label="Меню бота"></div>
    </div><div class="finger" aria-hidden="true"></div></div></div>
    <aside class="tglog" aria-label="События бота"><b>События <small>демо</small></b><ol data-log></ol></aside>
  </div>`,
  txt({ tag: 'Интерактивный пример', h: 'Создадим|Telegram-магазин', p: 'Каталог, корзина, запись на примерку и подписка на новинки — прямо в чате. Пример на товарах демо-магазина LIZZA: ничего не отправляется и не оплачивается.',
    more: `<div class="tgtl rv" style="--i:4" aria-hidden="true">${PH.map((t, i) => `<span data-ph="${i}"><i></i>${t}</span>`).join('')}</div><div class="acts rv" style="--i:4"><button type="button" class="btn press" data-replay>↻ Повторить</button><button type="button" class="btn ghost press" data-skip>Пропустить фильм</button></div>`,
    acts: wa('bots', 'Хочу такого бота') }), 'tgscr'),
  enter: (ctx) => runTg(ctx)
};

function runTg(ctx) {
  const root = ctx.el, stg = $('.tgstage', root), v = $('.tgv', stg), box = $('.msgs', stg), kb = $('[data-kb]', stg), note = $('[data-note]', stg), log = $('[data-log]', stg), stEl = $('[data-st]', stg), cartEl = $('[data-cart] i', stg), fg = $('.finger', stg), task = $('[data-task]', stg), skip = $('[data-skip]', root);
  const S = { auto: !NOAUTO, live: false, cart: [], size: {}, sub: false, order: 0, svc: null, q: Promise.resolve(), t0: performance.now(), seek: 0 };
  box.innerHTML = ''; kb.innerHTML = ''; log.innerHTML = ''; task.textContent = ''; note.className = 'tgnote'; cartEl.textContent = '0'; fg.className = 'finger';
  stg.className = 'tgstage plx'; skip.hidden = !S.auto;
  const clock = () => (performance.now() - S.t0) / 1000;

  /* --- видеослой: ведомый. Машина состояний — по своему часу; видео подтягивается к нему (свет/камера) --- */
  const vidOn = !LITE && !!v;
  if (vidOn) { ctx.track(v); v.muted = true; if (!v.getAttribute('src')) v.src = v.canPlayType('video/mp4; codecs="avc1.640028"') ? TGV : TGV.replace('.mp4', '.webm'); v.currentTime = 0; v.play().then(() => v.classList.add('live')).catch(() => {}); }
  /* поворот HTML-телефона повторяет облёт камеры в 3D-сцене (tools/v2-render/x/v3bots.js, tg: yaw) */
  const E = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const yaw = (t) => -0.16 + 0.12 * E((t - 2) / 3) + 0.1 * E((t - 5) / 4) - 0.06 * E((t - 9) / 3) + 0.1 * E((t - 12) / 2.6);
  function tick() {
    const t = Math.min(clock(), 15);
    if (!RM) stg.style.setProperty('--yaw', (-yaw(t) * 57.3 * 0.55).toFixed(2) + 'deg');
    const ph = t < 2 ? 0 : t < 5 ? 1 : t < 9 ? 2 : t < 12 ? 3 : 4;
    $$('[data-ph]', root).forEach((s) => { const i = +s.dataset.ph; s.classList.toggle('on', i === ph); s.classList.toggle('past', i < ph); });
    if (vidOn && v.readyState >= 3 && !v.seeking && !v.paused && Math.abs(v.currentTime - t) > 0.8 && t < 14 && performance.now() - S.seek > 2500) { S.seek = performance.now(); v.currentTime = t; }
    if (t < 15) ctx.later(tick, 120);
  }
  ctx.later(tick, 0);

  /* --- примитивы чата --- */
  const status = (t) => { stEl.textContent = t; };
  function ev(t, k = '') { const li = document.createElement('li'); li.className = k; const d = new Date(); li.innerHTML = `<time>${d.toTimeString().slice(0, 8)}</time><span>${esc(t)}</span>`; log.prepend(li); while (log.children.length > 8) log.lastChild.remove(); }
  function banner(t) { note.textContent = t; note.className = 'tgnote'; void note.offsetWidth; note.className = 'tgnote on'; if (!RM) ctx.later(() => { note.className = 'tgnote'; }, 2600); } /* RM: ctx.later сжат до 40 мс — уведомление остаётся до следующего */
  const out = (t) => chat.bubble(box, t, 'out read');
  async function bot(text, extra, fast) {
    status('печатает…'); const ty = chat.typing(box);
    const ok = await ctx.wait(RM ? 0 : fast ? 260 : 420); ty.remove(); if (!ok) return null;
    status('бот'); const m = chat.bubble(box, text, 'in');
    if (extra) { m.insertAdjacentHTML('beforeend', extra); box.scrollTop = box.scrollHeight; }
    return m;
  }
  const ib = (rows) => `<div class="ikb">${rows.map((r) => `<div>${r.map(([t, a, cls]) => `<button type="button" class="press ${cls || ''}" data-a="${a}" data-t="${esc(t)}">${t}</button>`).join('')}</div>`).join('')}</div>`;
  const MENU = [['Каталог', 'cat'], ['Новинки', 'news'], ['Примерка', 'try'], ['Подписка', 'sub'], ['Мои заказы', 'ord']];
  function menu(fly) { kb.innerHTML = MENU.map(([t, a], i) => `<button type="button" class="press ${fly ? 'fly' : ''}" data-a="${a}" data-t="${t}" style="--i:${i};--z:${[-260, 140, -380, 90, -180][i]}px">${t}</button>`).join(''); kb.classList.add('on'); }
  const cartSum = () => S.cart.reduce((s, x) => s + P[x.id][1], 0);
  function bump() { cartEl.textContent = String(S.cart.length); const c = cartEl.parentElement; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }

  /* --- действия бота (одна очередь: автопроигрыш и касания идут через неё же) --- */
  const A = {
    async start() { out('/start'); ev('Новый клиент: /start'); await bot('Здравствуйте! Это бот магазина LIZZA (демо). Каталог, примерка и новинки — в меню ниже.', null, true); menu(!RM); },
    async cat(say = true) {
      if (say) out('Каталог'); ev('Открыт каталог');
      await bot('Новинки недели — нажмите на товар:', `<div class="tgcards">${['m01', 'm04', 'm05', 'm02'].map((id, i) => `<button type="button" class="tgpc press" data-a="p:${id}" data-t="${P[id][0]}" style="--i:${i};--z:${[-220, 120, -320, 60][i]}px"><img src="demos/lizza/img/${id}-1.jpg" alt="" loading="lazy" width="132" height="150"><b>${P[id][0]}</b><small>${fmt(P[id][1])}</small></button>`).join('')}</div>`);
    },
    async p(id) {
      const [n, pr, sz, col] = P[id]; ev('Просмотр: ' + n);
      await bot(`${n}\n${fmt(pr)} · цвет: ${col}`, `<img class="tgimg" src="demos/lizza/img/${id}-1.jpg" alt="${n}" loading="lazy">` + ib([sz.map((s) => [s, `s:${id}:${s}`, 'sz']), [['В корзину', 'add:' + id, 'pri']]]), true);
    },
    async s(id, s, btn) { S.size[id] = s; $$(`[data-a^="s:${id}:"]`, box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.a === `s:${id}:${s}`))); ev(`Выбран вариант: ${P[id][0]}, ${s}`); },
    async add(id) {
      if (!S.size[id]) { await bot('Сначала выберите размер — кнопки над «В корзину».', null, true); return; }
      S.cart.push({ id, s: S.size[id] }); bump(); ev(`В корзине: ${S.cart.length} · ${fmt(cartSum())}`, 'am');
      await bot(`Добавлено: ${P[id][0]}, ${S.size[id]}.\nВ корзине ${S.cart.length} · ${fmt(cartSum())}`, ib([[['Оформить (демо)', 'pay', 'pri'], ['Ещё товары', 'cat']]]), true);
    },
    async pay() {
      if (!S.cart.length) { await bot('Корзина пуста — загляните в каталог.', ib([[['Каталог', 'cat']]]), true); return; }
      S.order = 1; const sum = cartSum(); ev(`Демо-заказ: ${S.cart.length} шт. · ${fmt(sum)}`, 'am'); S.cart = []; bump();
      const m = await bot(`Демо-заказ оформлен: деньги не списываются, доставка не создаётся.\nСумма: ${fmt(sum)}`, '<ol class="tgst"><li class="on">Принят</li><li>Собирается</li><li>Готов к выдаче</li></ol>');
      if (!m) return; const li = $$('.tgst li', m);
      for (let k = 1; k < li.length; k++) { if (!(await ctx.wait(1300))) return; li[k].classList.add('on'); S.order = k + 1; ev('Статус демо-заказа: ' + li[k].textContent.toLowerCase()); if (k === 2) banner('LIZZA: демо-заказ готов к выдаче'); }
    },
    async ord() { out('Мои заказы'); if (!S.order) { await bot('Заказов пока нет. Оформите демо-заказ из корзины — покажу статус.', ib([[['Каталог', 'cat']]]), true); return; }
      const st = ['Принят', 'Собирается', 'Готов к выдаче']; ev('Клиент проверил статус заказа');
      await bot(`Демо-заказ: ${st[S.order - 1].toLowerCase()}.`, `<ol class="tgst">${st.map((x, i) => `<li class="${i < S.order ? 'on' : ''}">${x}</li>`).join('')}</ol>`, true); },
    async sub(say = true) { if (say) out('Подписка'); await bot('Подписка на новинки и примерки:', `<button type="button" class="tgsw press" data-a="tog" role="switch" aria-checked="${S.sub}"><span class="kn"></span><span data-l>${S.sub ? 'Включена' : 'Выключена'}</span></button>`, true); },
    async tog() {
      S.sub = !S.sub; $$('.tgsw[data-a="tog"]', box).forEach((b) => { b.setAttribute('aria-checked', String(S.sub)); $('[data-l]', b).textContent = S.sub ? 'Включена' : 'Выключена'; });
      $$('.ikb [data-a="tog"]', box).forEach((b) => { b.disabled = S.sub; });
      banner(S.sub ? 'Вы подписались на новинки LIZZA' : 'Вы отписались от новинок'); ev(S.sub ? 'Подписка: включена' : 'Подписка: отключена', S.sub ? 'cy' : '');
      await bot(S.sub ? 'Готово! Пришлём новинки и свободные окна примерки. Отписаться — здесь же, одной кнопкой.' : 'Вы отписались — больше не будем писать о новинках.', null, true);
    },
    async news(say = true) {
      if (say) out('Новинки');
      if (S.sub) banner('LIZZA: новое поступление');
      ev(S.sub ? 'Рассылка подписчикам: новинка' : 'Клиент открыл новинки', 'cy');
      await bot('Новинка: Худи «Облако» — ' + fmt(P.m13[1]), `<img class="tgimg" src="demos/lizza/img/m13-1.jpg" alt="Худи «Облако»" loading="lazy">` + ib([[['Посмотреть', 'p:m13', 'pri']], S.sub ? [] : [['Подписаться на новинки', 'tog']]].filter((r) => r.length)), true);
    },
    async try() { out('Примерка'); ev('Запись: выбор услуги'); await bot('Что запишем?', ib([[['Примерка · 30 мин', 'svc:fit']], [['Подбор образа · 60 мин', 'svc:style']]]), true); },
    async svc(k) { S.svc = k === 'fit' ? 'примерка' : 'подбор образа'; ev('Услуга: ' + S.svc); await bot(`${S.svc[0].toUpperCase() + S.svc.slice(1)}. Свободное время:`, ib([[['Завтра 12:00', 'at:завтра 12:00'], ['Завтра 16:00', 'at:завтра 16:00']], [['Сб 11:00', 'at:суббота 11:00']]]), true); },
    async at(t) { S.when = t; ev('Выбрано время: ' + t); await bot(`${S.svc || 'Примерка'}, ${t}. Подтвердить?`, ib([[['Подтвердить', 'ok', 'pri'], ['Другое время', 'svc:' + (S.svc === 'подбор образа' ? 'style' : 'fit')]]]), true); },
    async ok() { ev(`Запись подтверждена: ${S.when} (демо)`, 'am'); banner('Запись на ' + S.when + ' подтверждена'); await bot('Записали! Это демо: запись не создана, напоминание не придёт.', null, true); }
  };
  function act(a, btn) {
    const j = a.indexOf(':'), k = j < 0 ? a : a.slice(0, j), r = j < 0 ? [] : k === 's' ? a.slice(j + 1).split(':') : [a.slice(j + 1)]; const f = A[k]; if (!f) return S.q;
    S.q = S.q.then(() => (ctx.alive() ? f(...r, btn) : null)).catch((e) => console.error(e));
    return S.q;
  }

  /* --- передача управления --- */
  function handover(fromSkip) {
    if (S.live) return; S.live = true; S.auto = false; skip.hidden = true;
    fg.classList.remove('on', 'tap'); stg.classList.add('live', 'lit', 'menu');
    if (!kb.children.length) { S.q = S.q.then(() => (box.children.length ? null : A.start())); }
    if (clock() < 12) S.t0 = performance.now() - 12000; // свет и камера переходят к финалу (12–15 с)
    if (vidOn) { try { v.currentTime = Math.max(v.currentTime, 12); v.play().catch(() => {}); } catch {} }
    ctx.later(tick, 0);
    status(fromSkip ? 'бот' : 'бот · управление у вас');
  }
  ctx.on(stg, 'click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (!S.auto) handover(); act(b.dataset.a, b); });
  ctx.on(root, 'pointerdown', (e) => { if (e.isTrusted && S.auto && !e.target.closest('[data-replay]')) handover(); }, { capture: true });
  ctx.on(root, 'click', (e) => { if (e.target.closest('[data-replay]')) ctx.restart(); else if (e.target.closest('[data-skip]')) handover(true); });
  ctx.on(window, 'resize', () => place());
  /* постамент 3D-студии стоит на 87 % высоты кадра 9:16 (object-fit: cover): ставим на него низ телефона */
  /* Студия отрендерена с постаментом в центре кадра (x = 50 %, y = 87 %). Видеослой ставится так, чтобы постамент
     оказался ровно под HTML-телефоном: при сдвиге телефона (десктоп: место для лога) слой сдвигается вместе с ним
     и масштабируется настолько, чтобы покрыть сцену без полос. */
  function place() {
    const w = stg.clientWidth, h = stg.clientHeight; if (!w || !h) return;
    const cx = parseFloat(getComputedStyle($('.tgph-w', stg)).left) || w / 2, dx = cx - w / 2;
    const sc = Math.max(h / 1280, (w + 2 * Math.abs(dx)) / 720), vw = 720 * sc, vh = 1280 * sc;
    const top = Math.min(0, Math.max(h - vh, h - Math.max(64, h * 0.12) - 0.87 * vh));
    if (v) Object.assign(v.style, { width: vw.toFixed(1) + 'px', height: vh.toFixed(1) + 'px', left: (cx - vw / 2).toFixed(1) + 'px', top: top.toFixed(1) + 'px' });
    stg.style.setProperty('--floor', Math.round(top + vh * 0.87) + 'px');
  }
  place();

  /* --- автопроигрыш по раскадровке --- */
  const okA = () => S.auto && ctx.alive();
  async function at(t) { while (clock() < t) { if (!(await ctx.wait(60)) || !okA()) return false; } return okA(); }
  async function tapA(sel) {
    const b = typeof sel === 'string' ? $$('[data-a]', stg).filter((x) => x.dataset.a === sel).pop() : sel; if (!b) return false;
    const r = b.getBoundingClientRect(), bx = box.getBoundingClientRect(); if (box.contains(b) && (r.bottom > bx.bottom || r.top < bx.top)) box.scrollTop += r.top - bx.top - 16;
    if (!(await chat.finger(ctx, fg, b)) || !okA()) return false; fg.classList.remove('on'); await act(b.dataset.a, b); return okA();
  }
  async function film() {
    stg.classList.add('t0');
    const T = 'Создай Telegram-магазин с каталогом, заказами и подпиской';
    for (const ch of T) { task.textContent += ch; if (!(await ctx.wait(24)) || !okA()) return; }
    if (!(await at(2))) return; stg.classList.add('lit');                      // 2–5: меню собирается из глубины
    await act('start'); if (!(await at(5))) return;
    await tapA('cat'); if (!(await at(6.2))) return;                          // 5–9: каталог → товар → вариант → корзина
    if (!(await tapA('p:m01'))) return; if (!(await at(7.4))) return;
    if (!(await tapA('s:m01:M'))) return; if (!(await at(8.1))) return;
    if (!(await tapA('add:m01'))) return; if (!(await at(9.2))) return;
    if (!(await tapA('sub'))) return; if (!(await at(10.2))) return;           // 9–12: подписка + подтверждение
    if (!(await tapA('tog'))) return; if (!(await at(11.2))) return;
    await act('news', null); if (!(await at(12))) return;
    handover(true); ev('Демо готово — попробуйте сами', 'cy');               // 12–15: живое демо
  }
  if (S.auto) film();
  else { stg.classList.add('lit', 'live', 'menu'); S.live = true; S.t0 = performance.now() - 15000; act('start'); }
}

V3.section('bots', { title: 'ИИ-боты', scenes: [intro, botScene(B01), botScene(B02), botScene(B03), botScene(B04), tgScene] });
})();
