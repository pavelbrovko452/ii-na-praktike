/* V3 · Обучение — «Ваша идея оживает».
   0 фильм (настоящие записи экрана в 3D-пространстве) → 1–4 учебные сценарии (сайт, магазин, Telegram-бот,
   ИИ-помощник), которые посетитель проходит сам → 5 четыре результата в одном пространстве → 6 условия курса.
   Все таймеры/обработчики — через ctx (core.js), поэтому «Назад» и свайп гасят сценарий мгновенно. */
(() => {
'use strict';
const { film, txt, scr, wa, demo, $, $$, esc, RM, LITE, chat, SUBS } = V3;
const FILM = 'media/v3/learn-film.mp4';
SUBS[FILM] = [[0.2, 2.4, 'Вы ставите задачу словами.'], [12.4, 14.4, 'Теперь вы управляете процессом.']];

/* ===== общие помощники ===== */
const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h) => { const c = hex2rgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const STORIES = [['site', 'Сайт'], ['shop', 'Магазин'], ['bot', 'Telegram-бот'], ['ai', 'ИИ-помощник']];
const DONE = {};            // какие сценарии посетитель довёл до результата (для финала)
const LAST = {};            // итоговое состояние каждого сценария (финал показывает именно его)
const switcher = (cur) => `<div class="L-sw rv" style="--i:4" role="group" aria-label="Учебные сценарии">${STORIES.map(([k, t], n) => `<button type="button" class="press" data-goto="${n + 1}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div>`;

/* ===== движок учебного сценария =====
   def = { id, title, init() → S, view(api) → html устройства, steps:[{ t, d(S), body(api)?, acts(S) → [[id, label, primary?]], enter(api)?, on:{ id: (api, el) → 'next' | undefined }, auto? }] }
   Пользователь нажимает кнопки сам; «Показать сценарий» — автопроигрыш пальцем, который прерывается любым касанием. */
function storyScene(def) {
  const stepsRail = def.steps.map((s, i) => `<li data-i="${i}"><i>${i + 1}</i><span>${s.t}</span></li>`).join('');
  const html = scr(
    `<div class="L-stage plx" data-anchor id="L-${def.id}" data-story="${def.id}">
      <span class="L-lab">Учебный сценарий</span>
      <ol class="L-rail" aria-label="Шаги сценария">${stepsRail}</ol>
      <div class="L-space"><div class="L-dev ${def.dev || ''}"><div class="L-scr" aria-live="polite"></div></div><span class="L-floor" aria-hidden="true"></span></div>
      <div class="L-pan" role="group" aria-label="Текущий шаг"><div class="L-ph"><b class="L-st"></b><span class="L-sx"></span></div><div class="L-body"></div><div class="L-acts"></div></div>
      <div class="finger" aria-hidden="true"></div>
    </div>`,
    txt({ tag: 'Учебный сценарий', h: def.h, p: def.p,
      more: `<div class="chips rv" style="--i:4"><button type="button" data-run aria-pressed="false">▶ Показать сценарий</button><button type="button" data-reset>↺ Сначала</button></div>` + switcher(def.id),
      acts: def.links || '' }));
  return {
    id: def.id, html, msg: 'learn',
    enter(ctx) {
      const st = $('.L-stage', ctx.el), scrn = $('.L-scr', st), body = $('.L-body', st), actsEl = $('.L-acts', st), fg = $('.finger', st);
      const runB = $('[data-run]', ctx.el);
      const api = { ctx, st, scrn, S: def.init(), i: 0, auto: false, busy: false,
        wait: (ms) => ctx.wait(ms), render, go, el: (s) => $(s, st), fg };
      function render() {
        const s = def.steps[api.i];
        $$('.L-rail li', st).forEach((li, k) => { li.classList.toggle('on', k === api.i); li.classList.toggle('ok', k < api.i); li.toggleAttribute('aria-current', k === api.i); });
        $('.L-st', st).textContent = `Шаг ${api.i + 1} из ${def.steps.length} · ${s.t}`;
        $('.L-sx', st).textContent = typeof s.d === 'function' ? s.d(api.S) : s.d;
        body.innerHTML = s.body ? s.body(api) : '';
        actsEl.innerHTML = (s.acts ? s.acts(api.S) : []).map(([id, l, p, dis]) => `<button type="button" class="btn press ${p ? 'am' : ''}" data-act="${id}" ${dis ? 'disabled' : ''}>${l}</button>`).join('');
        scrn.innerHTML = def.view(api);
        $$('.msgs', scrn).forEach((m) => { m.scrollTop = m.scrollHeight; });
        st.dataset.step = api.i;
      }
      async function go(k) {
        api.i = Math.max(0, Math.min(def.steps.length - 1, k)); render();
        if (api.i === def.steps.length - 1) { DONE[def.id] = true; LAST[def.id] = JSON.parse(JSON.stringify(api.S)); }
        const s = def.steps[api.i]; if (s.enter) { api.busy = true; await s.enter(api); api.busy = false; if (!ctx.alive()) return; render(); }
        if (!api.auto) hint();
      }
      async function act(id, el) {
        const s = def.steps[api.i]; const h = s.on && s.on[id]; if (!h || api.busy) return;
        api.busy = true; const r = await h(api, el); api.busy = false;
        if (!ctx.alive()) return;
        if (r === 'next') await go(api.i + 1); else if (r !== 'keep') render();
      }
      /* подсказка пальцем: где следующее действие (без нажатия) */
      function hint() { fg.classList.remove('on'); ctx.later(() => { if (api.auto || api.busy) return; const t = target(); if (t) chat.finger(ctx, fg, t, false); }, 1400); }
      function target() { const s = def.steps[api.i]; return (s.autoSel && s.autoSel(api)) || $('.L-acts .btn.am:not(:disabled)', st); }
      function reset() { stop(); api.S = def.init(); go(0); }
      function stop() { if (!api.auto) return; api.auto = false; runB.setAttribute('aria-pressed', 'false'); runB.textContent = '▶ Показать сценарий'; fg.classList.remove('on'); }
      async function autoplay() {
        api.auto = true; runB.setAttribute('aria-pressed', 'true'); runB.textContent = '❚❚ Остановить';
        if (api.i === def.steps.length - 1) { api.S = def.init(); await go(0); }
        while (api.auto && ctx.alive()) {
          while (api.busy) { if (!(await ctx.wait(120))) return; }
          if (api.i === def.steps.length - 1) break;
          const s = def.steps[api.i];
          for (const sel of (s.auto ? s.auto(api) : [])) { const e = typeof sel === 'string' ? $(sel, st) : sel; if (!e || !api.auto) continue; if (!(await chat.finger(ctx, fg, e))) return; e.click(); if (!(await ctx.wait(650))) return; while (api.busy) { if (!(await ctx.wait(120))) return; } }
          if (!api.auto) break;
          const t = target(); if (!t) break;
          if (!(await chat.finger(ctx, fg, t))) return; if (!api.auto) break;
          t.click(); if (!(await ctx.wait(900))) return;
        }
        stop();
      }
      ctx.on(st, 'click', (e) => { const b = e.target.closest('[data-act]'); if (b && st.contains(b)) act(b.dataset.act, b); });
      ctx.on(st, 'submit', (e) => e.preventDefault());
      ctx.on(st, 'pointerdown', (e) => { if (e.isTrusted && api.auto) stop(); }, { capture: true });
      ctx.on(runB, 'click', () => (api.auto ? stop() : autoplay()));
      ctx.on($('[data-reset]', ctx.el), 'click', reset);
      api.act = act; ctx.el._api = api;
      go(0);
    },
    exit(ctx) { const a = ctx.el._api; if (a) a.auto = false; }
  };
}
/* набор задачи «словами»: текст появляется без фокуса, кнопка доступна сразу (нажатие дописывает) */
function taskStep(text, next) {
  return { t: 'Задача', d: 'Задача обычными словами — как исполнителю.',
    body: (api) => `<div class="L-task"><span id="Lt-${api.ctx.i}">Задача</span><div class="L-ta" role="textbox" aria-readonly="true" aria-labelledby="Lt-${api.ctx.i}">${api.S._task ? esc(text) : ''}</div></div>`,
    acts: () => [['go', next, 1]],
    async enter(api) { if (api.S._task) return; const ta = api.el('.L-ta'); api.busy = false;
      for (let k = 1; k <= text.length; k++) { ta.textContent = text.slice(0, k); if (!(await api.wait(RM ? 0 : /[ ,:]/.test(text[k - 1]) ? 60 : 26))) return; }
      api.S._task = 1; },
    on: { go: (api) => { api.S._task = 1; return 'next'; } } };
}

/* ===== L01 · сайт ===== */
const COLORS = [['Графит', '#19323f'], ['Бирюза', '#00d9f5'], ['Янтарь', '#ffb43a'], ['Коралл', '#e2574c']];
const SECS = [['menu', 'Меню'], ['book', 'Запись на дегустацию'], ['gal', 'Галерея'], ['cont', 'Контакты']];
function siteView(S, mode) {
  const on = SECS.filter(([k]) => S.secs[k]);
  if (mode === 'empty') return '<div class="L-empty"><b>Пустой проект</b><span>структуры ещё нет</span></div>';
  if (mode === 'wire') return `<div class="L-site wire"><div class="w h">Главная</div>${on.map(([k, t]) => `<div class="w" data-sec="${k}">${t}</div>`).join('')}</div>`;
  return `<div class="L-site" style="--ac:${S.color};--on:${S.text}">
    <header><b>Кофейня «Утро»</b><span>учебный пример</span></header>
    <section class="hero"><b>Кофе и дегустации</b><span>каждые выходные</span><a class="cta">Записаться</a></section>
    ${S.secs.menu ? '<section data-sec="menu"><h4>Меню</h4><ul><li>Эспрессо</li><li>Фильтр-кофе</li><li>Какао</li></ul></section>' : ''}
    ${S.secs.book ? '<section data-sec="book"><h4>Запись на дегустацию</h4><span class="cta sm">Выбрать время</span></section>' : ''}
    ${S.secs.gal ? '<section data-sec="gal"><h4>Галерея</h4><div class="gal"><i></i><i></i><i></i></div></section>' : ''}
    ${S.secs.cont ? '<section data-sec="cont"><h4>Контакты</h4><span>адрес — учебный</span></section>' : ''}
  </div>`;
}
/* настоящие проверки над готовым экраном (не заготовленные галочки) */
function siteChecks(api) {
  const S = api.S, root = $('.L-site', api.scrn), res = [];
  const c = contrast(S.color, S.text);
  res.push([c >= 4.5, `Контраст кнопки ${c.toFixed(1)} : 1 (нужно ≥ 4,5)`]);
  const ow = root ? root.scrollWidth - root.clientWidth : 0;
  res.push([ow <= 0, `Ширина телефона: ${ow <= 0 ? 'без' : 'есть'} горизонтальной прокрутки`]);
  const want = SECS.filter(([k]) => S.secs[k]).map(([k]) => k), got = root ? $$('[data-sec]', root).map((e) => e.dataset.sec) : [];
  const miss = want.filter((k) => !got.includes(k));
  res.push([!miss.length, miss.length ? `Нет разделов из плана: ${miss.length}` : `Все разделы из плана на месте (${want.length})`]);
  return res;
}
const L01 = storyScene({
  id: 'site', h: 'Сайт:|от задачи|до проверки', dev: 'tel',
  p: 'Вы ставите задачу, утверждаете структуру, меняете цвет и разделы — и видите изменения на телефоне. Проверка находит ошибку, вы её исправляете. Это подготовленный учебный сценарий, а не мгновенная разработка.',
  links: demo('demos/os/index.html', 'Демо ОСЬ') + demo('demos/tau/index.html', 'Демо ТАУ') + demo('demos/luma/index.html', 'Демо ЛУМА'),
  init: () => ({ color: '#19323f', text: '#ffffff', secs: { menu: 1, book: 1, gal: 0, cont: 1 }, checks: null }),
  view: (api) => siteView(api.S, api.i === 0 ? 'empty' : api.i === 1 ? 'wire' : 'full'),
  steps: [
    taskStep('Сайт для кофейни «Утро»: меню и запись на дегустацию', 'Составить план →'),
    { t: 'Структура', d: 'План страниц: что будет на сайте. Включите или уберите раздел — схема на телефоне меняется сразу.',
      body: (api) => `<div class="L-tg">${SECS.map(([k, t]) => `<button type="button" data-act="sec" data-k="${k}" aria-pressed="${!!api.S.secs[k]}">${t}</button>`).join('')}</div>`,
      acts: () => [['go', 'Собрать интерфейс →', 1]], auto: () => ['[data-k="gal"]'],
      on: { sec: (api, el) => { const k = el.dataset.k; api.S.secs[k] = api.S.secs[k] ? 0 : 1; }, go: () => 'next' } },
    { t: 'Интерфейс', d: 'Экран собран. Поменяйте фирменный цвет — сайт на телефоне перекрашивается.',
      body: (api) => `<div class="L-sws" role="group" aria-label="Цвет">${COLORS.map(([t, c]) => `<button type="button" data-act="color" data-c="${c}" aria-pressed="${api.S.color === c}" style="--c:${c}"><i></i>${t}</button>`).join('')}</div>`,
      acts: () => [['go', 'Проверить →', 1]], auto: () => ['[data-c="#ffb43a"]'],
      on: { color: (api, el) => { api.S.color = el.dataset.c; }, go: () => 'next' } },
    { t: 'Проверка', d: (S) => (S.checks && S.checks.every((c) => c[0]) ? 'Все проверки пройдены — можно принимать.' : 'Проверка нашла ошибку. Исправьте её и проверьте снова.'),
      async enter(api) { api.S.checks = null; api.render(); if (!(await api.wait(420))) return; api.S.checks = siteChecks(api); },
      body: (api) => (api.S.checks ? `<ul class="L-chk">${api.S.checks.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}">${ok ? 'PASS' : 'FAIL'} · ${t}</li>`).join('')}</ul>` : '<p class="L-run">Проверяю экран…</p>'),
      acts: (S) => (S.checks && !S.checks.every((c) => c[0]) ? [['fix', 'Исправить: текст по контрасту', 1]] : [['go', 'Принять результат →', 1, !S.checks]]),
      on: {
        fix: async (api) => { const a = contrast(api.S.color, '#ffffff'), b = contrast(api.S.color, '#10202a'); api.S.text = a >= b ? '#ffffff' : '#10202a'; api.S.checks = null; api.render(); if (!(await api.wait(420))) return 'keep'; api.S.checks = siteChecks(api); },
        go: () => 'next' } },
    { t: 'Готово', d: 'Учебный сайт собран и проверен на ширине телефона. Так же на курсе вы ведёте свой проект — от задачи до результата.',
      body: () => '<p class="note">Посмотрите настоящие демо-сайты: они открываются в этом же окне.</p>', acts: () => [['again', '↺ Пройти ещё раз']],
      on: { again: (api) => { api.S = L01_init(); api.go(0); return 'keep'; } } }
  ]
});
function L01_init() { return { color: '#19323f', text: '#ffffff', secs: { menu: 1, book: 1, gal: 0, cont: 1 }, checks: null }; }

/* ===== L02 · магазин ===== */
const GOODS = [{ id: 'sh', n: 'Рубашка льняная', p: 14900, c: '#c9b99b' }, { id: 'dr', n: 'Платье миди', p: 21900, c: '#8fa8a1' }, { id: 'tr', n: 'Брюки прямые', p: 16900, c: '#5e6c77' }];
const L02_init = () => ({ items: [{ ...GOODS[0], st: 5 }], sel: 'sh', size: '', cart: null, name: 'Тест Покупатель', del: 'pick', err: '', order: null, pick: 'dr', price: 21900 });
function shopView(api) {
  const S = api.S, i = api.i, it = S.items.find((x) => x.id === S.sel) || S.items[0];
  const head = `<header class="L-shh"><b>ЛЁН</b><span>учебный магазин</span><i>🛒${S.cart ? 1 : 0}</i></header>`;
  if (i === 0) return '<div class="L-empty"><b>Идея магазина</b><span>товаров пока нет</span></div>';
  if (i === 1) return `<div class="L-shop">${head}<div class="L-cat">${S.items.map((x) => `<div class="pc2 ${x.n2 ? 'new' : ''}"><i style="--c:${x.c}"></i><b>${esc(x.n)}</b><span>${money(x.p)}</span></div>`).join('')}</div><small class="L-mk">цены учебные</small></div>`;
  if (i === 2) return `<div class="L-shop">${head}<div class="L-pd"><i style="--c:${it.c}"></i><b>${esc(it.n)}</b><span>${money(it.p)} · в наличии ${it.st}</span><span class="L-sz">Размер: <b>${S.size || '—'}</b></span></div></div>`;
  if (i === 3) return `<div class="L-shop">${head}<div class="L-cart"><b>Корзина</b><div><span>${esc(it.n)}, ${S.size}</span><span>${money(it.p)}</span></div><div class="tot"><span>Итого</span><b>${money(it.p)}</b></div><small>${S.del === 'pick' ? 'Самовывоз' : 'Доставка — стоимость уточняется'}</small></div></div>`;
  return `<div class="L-shop">${head}<div class="L-ok"><b>Тестовый заказ У-001</b><span>${esc(S.order.n)}, ${S.order.size} · ${money(S.order.p)}</span><span>Покупатель: ${esc(S.order.name)}</span><small>оплата не проводилась, ничего не отправлено</small></div></div>`;
}
const L02 = storyScene({
  id: 'shop', h: 'Магазин:|товар, корзина,|тестовый заказ', dev: 'tel',
  p: 'Вы добавляете товар с ценой, выбираете вариант, кладёте в корзину и проходите тестовое оформление. Остаток уменьшается — так работает управление товаром. Оплаты и отправки нет: это учебный сценарий.',
  links: demo('demos/lizza/index.html', 'Демо-магазин LIZZA'),
  init: L02_init, view: shopView,
  steps: [
    taskStep('Магазин льняной одежды: каталог, размеры, корзина', 'Начать с товаров →'),
    { t: 'Товары', d: 'Добавьте товар в каталог: выберите позицию и цену. Карточка сразу появится в магазине.',
      body: (api) => { const left = GOODS.filter((g) => !api.S.items.some((x) => x.id === g.id)); return left.length ? `<form class="L-form"><label>Товар<select data-f="pick">${left.map((g) => `<option value="${g.id}" ${api.S.pick === g.id ? 'selected' : ''}>${g.n}</option>`).join('')}</select></label><label>Цена, ₸ (учебная)<input type="number" inputmode="numeric" min="1" max="1000000" data-f="price" value="${api.S.price}"></label>${api.S.err ? `<p class="L-err" role="alert">${esc(api.S.err)}</p>` : ''}</form>` : '<p class="note">Все учебные товары добавлены.</p>'; },
      acts: (S) => [['add', '+ Добавить товар', S.items.length < 2, S.items.length >= GOODS.length], ['go', 'К товару →', S.items.length >= 2]],
      on: {
        add: (api) => { const f = api.el('[data-f="pick"]'), pr = api.el('[data-f="price"]'); if (!f) return; const v = Number(pr.value); if (!(v > 0 && v <= 1e6)) { api.S.err = 'Укажите цену от 1 до 1 000 000 ₸'; return; }
          const g = GOODS.find((x) => x.id === f.value); api.S.err = ''; api.S.items.forEach((x) => { x.n2 = 0; }); api.S.items.push({ ...g, p: Math.round(v), st: 5, n2: 1 }); api.S.sel = g.id;
          const nx = GOODS.find((x) => !api.S.items.some((y) => y.id === x.id)); if (nx) { api.S.pick = nx.id; api.S.price = nx.p; } },
        go: () => 'next' } },
    { t: 'Вариант', d: (S) => (S.err ? S.err : 'Выберите размер — без него товар в корзину не попадёт.'),
      body: (api) => `<div class="L-tg">${['S', 'M', 'L'].map((s) => `<button type="button" data-act="size" data-s="${s}" aria-pressed="${api.S.size === s}">${s}</button>`).join('')}</div>`,
      acts: () => [['go', 'В корзину →', 1]], auto: () => ['[data-s="M"]'],
      on: { size: (api, el) => { api.S.size = el.dataset.s; api.S.err = ''; }, go: (api) => { if (!api.S.size) { api.S.err = 'Сначала выберите размер.'; return; } api.S.cart = 1; return 'next'; } } },
    { t: 'Оформление', d: 'Тестовое оформление: проверьте имя и способ получения. Пустое имя форма не примет.',
      body: (api) => `<form class="L-form"><label>Имя (тестовое)<input data-f="name" autocomplete="off" value="${esc(api.S.name)}"></label><div class="L-tg"><button type="button" data-act="del" data-d="pick" aria-pressed="${api.S.del === 'pick'}">Самовывоз</button><button type="button" data-act="del" data-d="ship" aria-pressed="${api.S.del === 'ship'}">Доставка</button></div>${api.S.err ? `<p class="L-err" role="alert">${esc(api.S.err)}</p>` : ''}</form>`,
      acts: () => [['go', 'Оформить тестовый заказ', 1]],
      on: { del: (api, el) => { api.S.name = api.el('[data-f="name"]').value; api.S.del = el.dataset.d; },
        go: (api) => { const n = api.el('[data-f="name"]').value.trim(); api.S.name = n; if (n.length < 2) { api.S.err = 'Введите имя — хотя бы 2 буквы.'; return; }
          const it = api.S.items.find((x) => x.id === api.S.sel); it.st -= 1; api.S.err = ''; api.S.order = { n: it.n, size: api.S.size, p: it.p, name: n }; return 'next'; } } },
    { t: 'Готово', d: 'Заказ оформлен в тестовом режиме. Владелец видит заказ и остаток товара.',
      body: (api) => { const it = api.S.items.find((x) => x.id === api.S.sel); return `<div class="L-own"><b>Панель владельца · учебная</b><span>${esc(it.n)}: остаток ${it.st + 1} → <b>${it.st}</b></span><span>Новый тестовый заказ: У-001</span></div>`; },
      acts: () => [['again', '↺ Пройти ещё раз']], on: { again: (api) => { api.S = L02_init(); api.go(0); return 'keep'; } } }
  ]
});

/* ===== L03 · Telegram-бот ===== */
const BTN = [['sched', 'Расписание'], ['price', 'Цены'], ['book', 'Записаться'], ['ask', 'Вопрос мастеру']];
const L03_init = () => ({ kb: { sched: 1, book: 1 }, log: [], slot: '', name: '', lead: false, err: '', conf: false });
function botView(api) {
  const S = api.S;
  const kb = api.i >= 1 ? `<div class="kb L-kb">${BTN.filter(([k]) => S.kb[k]).map(([k, t]) => `<button type="button" data-act="kb" data-k="${k}" ${api.i === 2 && !S.lead ? '' : 'disabled'}>${t}</button>`).join('')}</div>` : '';
  const log = S.log.map(([w, t, x], n) => `<div class="m ${w} ${n < S.seen ? 'old' : ''}"><span class="tx">${esc(t)}</span>${x ? `<div class="L-in">${x.map(([k, l]) => `<button type="button" data-act="${k}" data-v="${esc(l)}" ${api.i === 2 && !S.lead ? '' : 'disabled'}>${esc(l)}</button>`).join('')}</div>` : ''}</div>`).join('');
  S.seen = S.log.length;
  return `<div class="L-chat tg"><div class="cht-h"><span class="av" aria-hidden="true"></span><div><b>Бот студии «Глина»</b><small>учебный бот</small></div></div><div class="msgs">${api.i === 0 ? '<div class="L-empty sm"><b>Бота ещё нет</b></div>' : log}</div>${kb}</div>`;
}
function botSay(api, who, t, x) { api.S.log.push([who, t, x]); }
const L03 = storyScene({
  id: 'bot', h: 'Telegram-бот:|меню, запись,|заявка владельцу', dev: 'tel',
  p: 'Вы решаете, какие кнопки будут в боте, а затем сами становитесь клиентом: выбираете мастер-класс и время. Владелец получает заявку и подтверждает запись. Учебный бот: ничего не отправляется в Telegram.',
  init: L03_init, view: botView,
  steps: [
    taskStep('Telegram-бот студии керамики: меню, запись, заявка владельцу', 'Собрать меню →'),
    { t: 'Меню и кнопки', d: (S) => S.err || 'Выберите кнопки бота — они сразу появляются в меню на телефоне.',
      async enter(api) { if (!api.S.log.length) botSay(api, 'in', 'Здравствуйте! Я бот студии «Глина». Выберите, что вас интересует.'); },
      body: (api) => `<div class="L-tg">${BTN.map(([k, t]) => `<button type="button" data-act="tog" data-k="${k}" aria-pressed="${!!api.S.kb[k]}">${t}</button>`).join('')}</div>`,
      acts: () => [['go', 'Запустить бота →', 1]], auto: () => ['.L-pan [data-k="price"]'],
      on: { tog: (api, el) => { const k = el.dataset.k; api.S.kb[k] = api.S.kb[k] ? 0 : 1; api.S.err = ''; },
        go: (api) => { if (!api.S.kb.book) { api.S.err = 'Без кнопки «Записаться» бот не примет заявку — включите её.'; return; } return 'next'; } } },
    { t: 'Клиент выбирает', d: 'Теперь вы — клиент. Нажимайте кнопки прямо в боте на телефоне.',
      body: () => '<p class="note">Попробуйте «Расписание», затем «Записаться» и выберите время.</p>',
      acts: (S) => (S.lead ? [['go', 'Открыть заявку →', 1]] : []),
      autoSel: (api) => (api.S.lead ? null : api.el('.L-in button:not(:disabled)') || api.el('.L-kb [data-k="book"]')),
      on: {
        kb: async (api, el) => { const k = el.dataset.k, t = BTN.find((b) => b[0] === k)[1]; botSay(api, 'out', t); api.render(); if (!(await api.wait(520))) return 'keep';
          if (k === 'sched') botSay(api, 'in', 'Мастер-классы: суббота 11:00 и воскресенье 15:00 (учебное расписание).');
          if (k === 'price') botSay(api, 'in', 'Мастер-класс — 8 000 ₸ (учебная цена).');
          if (k === 'ask') botSay(api, 'in', 'Напишите вопрос — бот передаст его мастеру.');
          if (k === 'book') botSay(api, 'in', 'Выберите время:', [['slot', 'Сб 11:00'], ['slot', 'Вс 15:00']]); },
        slot: async (api, el) => { api.S.slot = el.dataset.v; botSay(api, 'out', api.S.slot); api.render(); if (!(await api.wait(520))) return 'keep'; botSay(api, 'in', 'Как вас зовут?', [['nm', 'Анна (тест)'], ['nm', 'Данияр (тест)']]); },
        nm: async (api, el) => { api.S.name = el.dataset.v; botSay(api, 'out', api.S.name); api.render(); if (!(await api.wait(520))) return 'keep'; botSay(api, 'in', `Готово: заявка на ${api.S.slot} передана мастеру. Ждите подтверждения.`); api.S.lead = true; },
        go: () => 'next' } },
    { t: 'Заявка', d: 'Владелец получает заявку и решает: подтвердить запись.',
      body: (api) => `<div class="L-own"><b>Уведомление владельцу · учебное</b><span>Мастер-класс · ${esc(api.S.slot)}</span><span>Клиент: ${esc(api.S.name)}</span>${api.S.conf ? '<span class="ok">Запись подтверждена ✓</span>' : ''}</div>`,
      acts: (S) => (S.conf ? [['go', 'Результат →', 1]] : [['conf', 'Подтвердить запись', 1]]),
      on: { conf: async (api) => { api.S.conf = true; botSay(api, 'in', `Запись на ${api.S.slot} подтверждена. До встречи в студии!`); }, go: () => 'next' } },
    { t: 'Готово', d: 'Бот принимает запись, владелец управляет заявками. На курсе вы собираете такого бота под свою задачу.',
      body: () => '<p class="note">Коммерческий пример Telegram-бота — в разделе «ИИ-боты».</p>', acts: () => [['again', '↺ Пройти ещё раз']],
      on: { again: (api) => { api.S = L03_init(); api.go(0); return 'keep'; } } }
  ]
});

/* ===== L04 · ИИ-помощник и автоматизация: проверка качества ловит ошибку ===== */
const KB = [{ k: 'доставк', t: 'Доставка по городу — 1 500 ₸, ежедневно 10:00–20:00' }, { k: 'самовывоз', t: 'Самовывоз — бесплатно, с 9:00' }, { k: 'букет', t: 'Букет «Утро» — 12 000 ₸' }];
const DRAFT = 'Доставка в воскресенье бесплатная.';
const FIXED = 'Доставка по городу — 1 500 ₸, ежедневно с 10:00 до 20:00, в воскресенье тоже.';
/* проверка: каждое утверждение ответа должно опираться на факт каталога знаний (числа и «бесплатно») */
function factCheck(answer) {
  const out = [];
  for (const s of answer.split(/(?<=\.)\s+/)) {
    const low = s.toLowerCase(), f = KB.find((x) => low.includes(x.k));
    if (!f) { out.push([false, `«${s}» — нет факта в каталоге`]); continue; }
    const fl = f.t.toLowerCase(), nums = (low.match(/\d[\d ]*/g) || []).map((n) => n.replace(/\s/g, '')).filter(Boolean);
    const badNum = nums.find((n) => !fl.replace(/\s/g, '').includes(n));
    const badFree = /бесплат/.test(low) && !/бесплат/.test(fl);
    out.push([!badNum && !badFree, badFree ? `«бесплатная» — в каталоге: ${f.t}` : badNum ? `число ${badNum} не из каталога` : `опирается на факт: ${f.t}`]);
  }
  return out;
}
const L04_init = () => ({ kb: false, log: [], ans: '', chk: null, lead: false, own: '' });
function aiView(api) {
  const S = api.S;
  const kb = `<div class="L-kbase ${S.kb ? 'on' : ''}"><b>Каталог знаний${S.kb ? ' · 3 факта ✓' : ' · пусто'}</b>${S.kb && api.i === 1 ? KB.map((f) => `<span>${esc(f.t)}</span>`).join('') : ''}</div>`;
  const log = S.log.map(([w, t, cls], n) => `<div class="m ${w} ${cls || ''} ${n < S.seen ? 'old' : ''}"><span class="tx">${esc(t)}</span></div>`).join('');
  S.seen = S.log.length;
  const lead = S.lead ? `<div class="L-lead"><b>Заявка</b><span>Букет «Утро» · воскресенье</span><span>${S.own === 'ok' ? 'владелец подтвердил ✓' : S.own === 'hand' ? 'передано человеку' : 'ждёт решения владельца'}</span></div>` : '';
  return `<div class="L-chat ai"><div class="cht-h"><span class="av" aria-hidden="true"></span><div><b>Помощник «Флора»</b><small>цветы · учебный помощник</small></div></div>${api.i >= 1 ? kb : ''}<div class="msgs">${api.i === 0 ? '<div class="L-empty sm"><b>Помощник не настроен</b></div>' : log}</div>${lead}</div>`;
}
const L04 = storyScene({
  id: 'ai', h: 'ИИ-помощник:|проверка ловит|ошибку', dev: 'tel',
  p: 'Помощник отвечает по каталогу знаний. Черновик ответа содержит ошибку — проверка сравнивает его с фактами и не пропускает. Вы исправляете, проверяете снова, заявка уходит владельцу. Ответы в этом примере подготовлены заранее.',
  init: L04_init, view: aiView,
  steps: [
    taskStep('Помощник цветочного магазина: ответы по каталогу, заявки — владельцу', 'Дать знания →'),
    { t: 'Каталог знаний', d: 'Помощник отвечает только по фактам, которые вы дали. Загрузите их.',
      body: () => `<ul class="L-facts">${KB.map((f) => `<li>${esc(f.t)}</li>`).join('')}</ul><small class="L-mk">учебные данные</small>`,
      acts: (S) => (S.kb ? [['go', 'Запустить диалог →', 1]] : [['load', 'Загрузить в помощника', 1]]),
      on: { load: (api) => { api.S.kb = true; }, go: () => 'next' } },
    { t: 'Диалог', d: 'Клиент спрашивает. Помощник готовит черновик ответа — сначала он идёт на проверку.',
      async enter(api) { const S = api.S; if (S.log.length) return; S.log.push(['out', 'Сколько стоит доставка в воскресенье?']); api.render(); if (!(await api.wait(700))) return; S.ans = DRAFT; S.log.push(['in', DRAFT, 'draft']); },
      acts: () => [['go', 'Проверить ответ →', 1]], on: { go: () => 'next' } },
    { t: 'Проверка качества', d: (S) => (!S.chk ? 'Сравниваю ответ с каталогом знаний…' : S.chk.every((c) => c[0]) ? 'Ответ подтверждён фактами — можно отправлять.' : 'Проверка не пропустила ответ: он противоречит каталогу.'),
      async enter(api) { api.S.chk = null; api.render(); if (!(await api.wait(500))) return; api.S.chk = factCheck(api.S.ans); const d = api.S.log.find((x) => x[2] === 'draft'); if (d && !api.S.chk.every((c) => c[0])) d[2] = 'draft bad'; },
      body: (api) => (api.S.chk ? `<ul class="L-chk">${api.S.chk.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}">${ok ? 'PASS' : 'FAIL'} · ${esc(t)}</li>`).join('')}</ul>` : '<p class="L-run">Проверяю…</p>'),
      acts: (S) => (!S.chk ? [] : S.chk.every((c) => c[0]) ? [['send', 'Отправить клиенту →', 1]] : [['fix', 'Исправить по каталогу', 1]]),
      on: {
        fix: async (api) => { const S = api.S; S.log = S.log.filter((x) => !/draft/.test(x[2] || '')); S.seen = S.log.length; S.ans = FIXED; S.log.push(['in', FIXED, 'draft']); S.chk = null; api.render(); if (!(await api.wait(500))) return 'keep'; S.chk = factCheck(S.ans); },
        send: async (api) => { const S = api.S; S.log.forEach((x) => { if (x[2] === 'draft') x[2] = ''; }); S.seen = S.log.length; api.render(); if (!(await api.wait(400))) return 'keep';
          S.log.push(['out', 'Хочу букет «Утро» на воскресенье']); api.render(); if (!(await api.wait(650))) return 'keep';
          S.log.push(['in', 'Букет «Утро» — 12 000 ₸. Оформила заявку, владелец подтвердит время.']); S.lead = true; return 'next'; } } },
    { t: 'Контроль владельца', d: 'Заявка у владельца: подтвердить или передать разговор человеку.',
      acts: (S) => (S.own ? [['go', 'Результат →', 1]] : [['ok', 'Подтвердить', 1], ['hand', 'Передать человеку']]),
      on: { ok: (api) => { api.S.own = 'ok'; }, hand: (api) => { api.S.own = 'hand'; }, go: () => 'next' } },
    { t: 'Готово', d: 'Помощник отвечает по фактам, проверка не пропускает ошибку, владелец управляет заявками.',
      body: () => '<p class="note">Пример ИИ-администратора для бизнеса — в разделе «ИИ-боты».</p>', acts: () => [['again', '↺ Пройти ещё раз']],
      on: { again: (api) => { api.S = L04_init(); api.go(0); return 'keep'; } } }
  ]
});

/* ===== финал: четыре результата в одном пространстве ===== */
function finalCards() {
  const s = LAST.site || L01_init(), sh = LAST.shop, b = LAST.bot, a = LAST.ai;
  const it = sh ? sh.items.find((x) => x.id === sh.sel) : GOODS[1];
  return [
    ['site', 'Сайт', `<span class="F-site" style="--ac:${s.color};--on:${s.text}"><b>Кофейня «Утро»</b><span class="cta">Записаться</span><i></i><i></i></span>`],
    ['shop', 'Магазин', `<span class="F-shop"><i style="--c:${it.c}"></i><b>${esc(it.n)}</b><span>${sh && sh.order ? 'тестовый заказ У-001' : money(it.p)}</span></span>`],
    ['bot', 'Telegram-бот', `<span class="F-bot"><span class="m in">${b && b.conf ? `Запись на ${esc(b.slot)} подтверждена` : 'Выберите время:'}</span><span class="k">Расписание</span><span class="k">Записаться</span></span>`],
    ['ai', 'ИИ-помощник', `<span class="F-ai"><span class="m in">${a && a.lead ? 'Букет «Утро» — 12 000 ₸' : 'Доставка — 1 500 ₸'}</span><span class="chk">PASS · по каталогу</span></span>`]
  ].map(([k, t, h], n) => `<button type="button" class="F-card press" data-goto="${n + 1}" data-k="${k}" style="--n:${n}"><span class="F-face" aria-hidden="true">${h}</span><b>${t}${DONE[k] ? ' <i aria-hidden="true">✓</i><span class="sr"> — пройдено</span>' : ''}</b></button>`).join('');
}
const FINAL = { id: 'final', msg: 'learn',
  html: scr(`<div class="F-space plx" data-anchor id="Fspace" aria-label="Четыре учебных результата"><p class="F-say" aria-hidden="true"><span class="ln" style="--i:0"><span>Теперь вы</span></span><span class="ln" style="--i:1"><span>управляете</span></span><span class="ln" style="--i:2"><span><em>процессом</em></span></span></p><div class="F-ring" aria-hidden="true"></div><div class="F-grid" id="Fgrid"></div><span class="F-floor" aria-hidden="true"></span></div>`,
    txt({ kick: 'Итог', h: 'Теперь вы управляете|процессом', p: 'Сайт, магазин, бот и помощник — четыре вида проектов курса. Вы ставите задачу, ИИ-инструменты делают работу, вы проверяете и принимаете результат.',
      more: '<p class="note rv" style="--i:4" id="Fdone"></p>', acts: '<button class="btn am press" type="button" data-goto="6">Условия курса →</button><button class="btn press" type="button" data-goto="1">Пройти сценарии</button>' })),
  enter(ctx) {
    const g = $('#Fgrid', ctx.el), sp = $('#Fspace', ctx.el); g.innerHTML = finalCards();
    const n = Object.keys(DONE).length; $('#Fdone', ctx.el).textContent = n ? `Вы прошли сценариев: ${n} из 4. Нажмите на результат, чтобы вернуться к нему.` : 'Нажмите на результат — откроется его учебный сценарий (около минуты).';
    $$('.F-card', g).forEach((c, k) => ctx.later(() => c.classList.add('in'), 120 + k * 160));
    if (!RM) ctx.on(sp, 'pointermove', (e) => { const r = sp.getBoundingClientRect(); sp.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -8).toFixed(2) + 'deg'); sp.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(2) + 'deg'); });
  }
};

/* ===== условия курса (факты — утверждённый каталог курса; см. project/v3/notes/learn.md) =====
   Календарь: 9 занятий × 90 минут за 3 недели, 3 раза в неделю, два утверждённых варианта дней.
   Выбор варианта подставляется в готовое сообщение кнопки записи. */
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], OPT = [[0, 2, 4], [1, 3, 5]];
const BASE_MSG = V3.MSG.learn;
const calHTML = (o) => `<div class="L-cal" role="img" aria-label="9 занятий по 90 минут за 3 недели: ${OPT[o].map((d) => DAYS[d]).join(', ')}"><span></span>${DAYS.map((d) => `<b>${d}</b>`).join('')}${[0, 1, 2].map((w) => `<span>${w + 1} нед.</span>${DAYS.map((_, d) => { const k = OPT[o].indexOf(d); return k < 0 ? '<i></i>' : `<i class="on" style="--n:${w * 3 + k}"><em>${w * 3 + k + 1}</em><small>90 мин</small></i>`; }).join('')}`).join('')}</div>`;
const COURSE = { id: 'course', msg: 'learn',
  html: scr(`<div class="L-cw plx" data-anchor><div class="L-free"><b>Первое занятие — бесплатно</b><span>без предоплаты и без обязательства продолжать</span></div>
      <div class="L-opt" role="group" aria-label="Удобные дни">${OPT.map((o, n) => `<button type="button" class="press" data-opt="${n}" aria-pressed="${n === 0}">${o.map((d) => DAYS[d]).join(' · ')}</button>`).join('')}</div>
      <div id="Lcal">${calHTML(0)}</div><p class="L-calp">Точное время, дату старта и адрес уточняет преподаватель.</p></div>`,
    txt({ tag: 'Курс · Алматы', tagAm: 1, h: 'Управлять ИИ —|на практике',
      more: `<div class="facts L-facts2 rv" style="--i:3">
        <div><b>Алматы</b><span>очно, с&nbsp;преподавателем</span></div>
        <div><b>3 недели</b><span>9 занятий по 90 минут</span></div>
        <div><b>3–5 человек</b><span>в группе</span></div>
        <div><b>С нуля</b><span>программирование и&nbsp;английский не нужны</span></div>
        <div class="wide"><b>Свой ноутбук</b><span>берёте с собой на занятия</span></div>
        <div class="wide am"><b>190&nbsp;000&nbsp;₸</b><span>за весь курс. Подписки ChatGPT и Claude оплачиваются отдельно</span></div></div>
        <p class="rv" style="--i:4">Инструменты: ChatGPT — план и постановка задач, Claude Code — создание и проверка продукта, GitHub — версии. Доход и трудоустройство не обещаем: результат зависит от вашей практики.</p>`,
      acts: wa('learn', 'Записаться на первое занятие') })),
  enter(ctx) {
    const cal = $('#Lcal', ctx.el);
    const set = (n) => { $$('[data-opt]', ctx.el).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.opt === n))); cal.innerHTML = calHTML(n); V3.MSG.learn = `${BASE_MSG} Удобные дни: ${OPT[n].map((d) => DAYS[d].toLowerCase()).join(', ')}.`; };
    $$('[data-opt]', ctx.el).forEach((b) => ctx.on(b, 'click', () => set(+b.dataset.opt)));
    set(+($('[data-opt][aria-pressed="true"]', ctx.el) || { dataset: { opt: 0 } }).dataset.opt);
  },
  exit() { V3.MSG.learn = BASE_MSG; }
};

/* ===== фильм ===== */
const HERO = { id: 'film', msg: 'learn',
  html: scr(film({ src: FILM, poster: 'img/v3/learn-film.webp', audio: 1, subs: 1, loop: false, badge: 'Записи экрана', label: 'Фильм «Ваша идея оживает»: задача словами, план, проверка, сборка интерфейса и четыре результата — сайт, магазин, Telegram-бот, ИИ-помощник', cap: 'Экраны в фильме — настоящие записи: план задачи, вывод проверки, страница демо-сайта на этапах сборки, демо ОСЬ, ТАУ, LIZZA и чат-демо.' }),
    txt({ kick: 'Обучение', h: 'Ваша идея|оживает', p: 'Вы ставите задачу словами. ChatGPT помогает составить план, Claude Code собирает и проверяет продукт. А вы управляете процессом и принимаете результат.',
      more: `<p class="note rv L-honest" style="--i:4">В фильме — настоящие записи экрана: план задачи, вывод проверки, демо-сайты. Окон ИИ-сервисов в нём нет.</p><div class="L-pick rv" style="--i:5" role="group" aria-label="Выберите учебный сценарий"><span>Попробуйте сами:</span>${STORIES.map(([k, t], n) => `<button type="button" class="press" data-goto="${n + 1}"><i class="L-ic ${k}" aria-hidden="true"></i>${t}</button>`).join('')}</div>`,
      acts: '<button class="btn press" type="button" data-goto="6">Условия курса</button>' }))
};

V3.section('learn', { title: 'Обучение', tabs: [['Фильм', 0], ['Сценарии', 1], ['Итог', 5], ['Курс', 6]],
  scenes: [HERO, L01, L02, L03, L04, FINAL, COURSE] });
})();
