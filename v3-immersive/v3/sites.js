/* V3 · раздел «Сайты и магазины».
   Шоурил → ОСЬ (сборка + расчёт заявки) → ТАУ (день→вечер + дом и даты) → ЛУМА (3×3 свет + демо-заказ)
   → Функции сайта (чат → услуга → форма → карточка → уведомление) → Демо-панель владельца → LIZZA → ТЕМБР.
   Всё локально: ничего не отправляется, номера мессенджера нет. Цены — вымышленные «цены примера». */
(() => {
'use strict';
const { film, txt, scr, wa, demo, $, $$, esc, RM, LITE, chat, MSG } = V3;
const money = (n) => Math.round(n).toLocaleString('ru-RU') + ' ₸';
const pad = (i) => String(i).padStart(2, '0');
const BADGE = '<span class="badge sx-b">Интерактивный пример</span>';
const seg = (label, key, items, on) => `<div class="sx-seg" role="group" aria-label="${label}">${items.map(([v, t]) => `<button class="press" type="button" data-${key}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const press = (box, key, v) => $$(`[data-${key}]`, box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === String(v))));
/* автопроигрыш: любое касание экрана останавливает его и передаёт управление */
function auto(ctx, onstop) {
  const a = { stop: false };
  ctx.on(ctx.el, 'pointerdown', () => { if (a.stop) return; a.stop = true; ctx.el.classList.add('sx-user'); onstop && onstop(); }, { capture: true });
  if (LITE) a.stop = true;
  return a;
}
const W = async (ctx, a, ms) => (await ctx.wait(ms)) && !a.stop;
const tilt = (ctx, st) => { if (RM) return; ctx.on(st, 'pointermove', (e) => { const r = st.getBoundingClientRect(); st.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); st.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }); };
function showCard(el, title, rows, note) {
  const c = $('.sx-card', el);
  c.innerHTML = `<b>${esc(title)}</b><dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><small>${esc(note)}</small><span class="sx-ntf"><i>🔔 Владельцу: уведомление о заявке</i><i>✓ Клиенту: подтверждение</i></span><button class="sx-cx" type="button" aria-label="Закрыть карточку">×</button>`;
  c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
}

Object.assign(MSG, {
  'sites-os': 'Здравствуйте! Хочу сайт с конфигуратором и расчётом заявки — как ОСЬ.',
  'sites-tau': 'Здравствуйте! Хочу сайт с выбором и бронированием — как ТАУ.',
  'sites-luma': 'Здравствуйте! Хочу сайт с выбором вариантов товара и заказом — как ЛУМА.',
  'sites-chat': 'Здравствуйте! Хочу на сайт чат, форму заявки и уведомления.',
  'sites-admin': 'Здравствуйте! Хочу сайт, где я сам меняю услуги, цены и фото.'
});

/* ===================== ОСЬ: детали собираются → конфигурация → расчёт заявки ===================== */
const OS_F = (i) => `img/v3/sites-os-f${pad(i)}.webp`;
const OS_N = 24;
const OS_MAT = { al: [1, 'Алюминий'], st: [1.25, 'Сталь'], br: [1.6, 'Бронза'] };
const OS_TINT = { al: 'brightness(1.12) saturate(.6)', st: 'none', br: 'sepia(.55) saturate(1.5) hue-rotate(-12deg) brightness(1.05)' };
const OS_LBL = [['винты', 64, 13], ['крышка', 70, 32], ['коронное колесо', 74, 46], ['сателлиты', 68, 58], ['водило', 70, 70], ['корпус', 72, 86]];
const osDisc = (q) => (q >= 200 ? .25 : q >= 50 ? .18 : q >= 10 ? .1 : 0);
const OS = {
  tab: 0, id: 'os', msg: 'sites-os',
  html: scr(`<div class="sx-st sx-os plx" data-anchor>
      <div class="sx-far" aria-hidden="true"><i class="sx-grid"></i><i class="sx-glow"></i></div>
      <div class="sx-obj"><img class="sx-fr" src="${OS_F(OS_N)}" alt="Планетарный редуктор ОСЬ: детали собираются в узел" width="360" height="640" decoding="async">
        <div class="sx-lbls" aria-hidden="true">${OS_LBL.map(([t, x, y], k) => `<span class="sx-lbl" style="--x:${x}%;--y:${y}%;--k:${k}">${t}</span>`).join('')}</div></div>
      <span class="sx-shadow" aria-hidden="true"></span>
      <div class="sx-hud" aria-hidden="true"><span data-hud>собрано</span><i><b style="width:100%"></b></i></div>
      ${BADGE}
    </div>`,
    txt({ tag: 'Сайт · ОСЬ', h: 'Создадим сайт,|который считает|заявку', p: 'Детали собираются у вас на глазах. Выберите материал и партию — сайт сразу покажет расчёт и соберёт заявку.',
      more: `<div class="sx-ctl rv" style="--i:4">
        <label class="sx-rng" data-noswipe><span>Разнесено</span><input type="range" min="0" max="${OS_N}" value="${OS_N}" aria-label="Сборка узла: от разнесённого вида до собранного"><span>Собрано</span></label>
        ${seg('Материал', 'mat', [['al', 'Алюминий'], ['st', 'Сталь'], ['br', 'Бронза']], 'st')}
        ${seg('Партия', 'q', [['1', '1 шт.'], ['10', '10 шт.'], ['50', '50 шт.'], ['200', '200 шт.']], '10')}
        <div class="sx-sum" aria-live="polite"><span>Расчёт заявки · <em>цены примера</em></span><b data-tot>—</b><small data-sub></small></div>
        <button class="btn press sx-send" type="button" data-send>Отправить заявку</button><div class="sx-card" role="status" aria-live="polite"></div></div>`,
      acts: demo('demos/os/index.html#calc', 'Попробовать') + wa('sites', 'Хочу такой сайт') })),
  async enter(ctx) {
    const el = ctx.el, st = $('.sx-os', el), img = $('.sx-fr', st), rng = $('input[type=range]', el), hud = $('[data-hud]', st), bar = $('.sx-hud b', st);
    const s = { mat: 'st', q: 10, f: OS_N };
    const frames = []; for (let i = 0; i <= OS_N; i++) { const im = new Image(); im.src = OS_F(i); frames.push(im); }
    const frame = (f) => { f = Math.max(0, Math.min(OS_N, Math.round(f))); s.f = f; img.src = OS_F(f); rng.value = f; st.style.setProperty('--asm', (f / OS_N).toFixed(3)); bar.style.width = (f / OS_N * 100).toFixed(0) + '%'; hud.textContent = f >= OS_N ? 'собрано' : f === 0 ? 'разнесено' : 'сборка ' + Math.round(f / OS_N * 100) + '%'; };
    const calc = () => {
      const unit = 145000 * OS_MAT[s.mat][0], d = osDisc(s.q), tot = unit * s.q * (1 - d);
      $('[data-tot]', el).textContent = money(tot);
      $('[data-sub]', el).textContent = `Редуктор под ключ · ${OS_MAT[s.mat][1].toLowerCase()} · ${s.q} шт. · ${money(unit)} за шт.${d ? ` · скидка партии ${d * 100}%` : ''}`;
      img.style.filter = OS_TINT[s.mat]; s.tot = tot;
    };
    press(el, 'mat', s.mat); press(el, 'q', s.q); calc(); $('.sx-card', el).classList.remove('on');
    let raf = 0;
    const play = (from, to, ms) => new Promise((res) => { cancelAnimationFrame(raf); if (RM) { frame(to); return res(true); } const t0 = performance.now(); const step = (t) => { if (!ctx.alive()) return res(false); const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; frame(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); else res(true); }; raf = requestAnimationFrame(step); });
    const a = auto(ctx, () => { cancelAnimationFrame(raf); st.classList.remove('sx-run'); });
    ctx.on(rng, 'input', () => { cancelAnimationFrame(raf); frame(+rng.value); });
    ctx.on(el, 'click', (e) => {
      const m = e.target.closest('[data-mat]'); if (m) { s.mat = m.dataset.mat; press(el, 'mat', s.mat); calc(); if (s.f < OS_N) play(s.f, OS_N, 700); }
      const q = e.target.closest('[data-q]'); if (q) { s.q = +q.dataset.q; press(el, 'q', s.q); calc(); }
      if (e.target.closest('.sx-cx')) $('.sx-card', el).classList.remove('on');
      if (e.target.closest('[data-send]')) showCard(el, 'Заявка ОСЬ · демо', [['Узел', 'Редуктор под ключ'], ['Материал', OS_MAT[s.mat][1]], ['Партия', s.q + ' шт.'], ['Итого, пример', money(s.tot)]], 'Демо: заявка никуда не отправлена. На сайте клиент оставит имя и контакт — владелец получит уведомление.');
    });
    tilt(ctx, st);
    if (a.stop) { frame(OS_N); return; }
    /* 0–1,4 с: разнесённый вид и подписи деталей; 1,4–5,6 с: сборка; дальше — живой интерфейс */
    frame(0); st.classList.add('sx-run');
    if (!(await W(ctx, a, 1400))) return;
    st.classList.add('sx-asm');
    if (!(await play(0, OS_N, 4200)) || a.stop) return;
    st.classList.remove('sx-run', 'sx-asm');
    if (!(await W(ctx, a, 900))) return;
    for (const m of ['br', 'st']) { s.mat = m; press(el, 'mat', m); calc(); if (!(await W(ctx, a, 1100))) return; }
  },
  exit(ctx) { const st = $('.sx-os', ctx.el); st.classList.remove('sx-run', 'sx-asm'); ctx.el.classList.remove('sx-user'); }
};

/* ===================== ТАУ: день → вечер, выбор дома и дат ===================== */
const TAU_H = { forest: ['Дом у леса', 48000], view: ['Дом с видом', 56000], studio: ['Мастерская', 39000] };
const TAU = {
  tab: 0, id: 'tau', msg: 'sites-tau',
  html: () => {
    const d0 = new Date(); const days = [1, 2, 3, 4, 5].map((k) => { const d = new Date(d0); d.setDate(d.getDate() + k); return d; });
    const lab = (d) => d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
    return scr(`<div class="sx-st sx-tau plx" data-anchor>
      <div class="sx-sky" aria-hidden="true"><i class="sx-sun"></i></div>
      <img class="sx-day" src="demos/tau/img/opt-forest-day-m.webp" alt="" width="600" height="1066" decoding="async">
      <img class="sx-eve" src="demos/tau/img/opt-forest-eve-m.webp" alt="" width="600" height="1066" decoding="async">
      <span class="sx-win" aria-hidden="true"></span>
      <p class="sr" data-alt aria-live="polite">Дом у леса днём</p>
      <div class="sx-clock" aria-hidden="true"><b data-clock>16:40</b><span data-tod>день</span></div>
      ${BADGE}
    </div>`,
    txt({ tag: 'Сайт · ТАУ', h: 'Оживим бронирование —|от дня до вечера', p: 'Солнце садится, в окнах загорается свет. Выберите дом и даты — сайт посчитает ночи и итог.',
      more: `<div class="sx-ctl rv" style="--i:4">
        ${seg('Дом', 'house', [['forest', 'Дом у леса'], ['view', 'Дом с видом'], ['studio', 'Мастерская']], 'forest')}
        <button class="btn press sx-tod" type="button" data-tog aria-pressed="false"><span aria-hidden="true">☾</span> Сделать вечер</button>
        <div class="sx-dates" role="group" aria-label="Дата заезда">${days.map((d, k) => `<button class="press" type="button" data-day="${k}" aria-pressed="${k === 0}">${lab(d)}</button>`).join('')}</div>
        <div class="sx-nights" role="group" aria-label="Количество ночей"><span>Ночей</span><button class="press" type="button" data-n="-1" aria-label="Меньше ночей">−</button><output data-nv>2</output><button class="press" type="button" data-n="1" aria-label="Больше ночей">+</button></div>
        <div class="sx-sum" aria-live="polite"><span>Бронь · <em>цены примера</em></span><b data-tot>—</b><small data-sub></small></div>
        <button class="btn press sx-send" type="button" data-send>Забронировать</button><div class="sx-card" role="status" aria-live="polite"></div></div>`,
      acts: demo('demos/tau/index.html#book', 'Попробовать') + wa('sites', 'Хочу такой сайт') }));
  },
  async enter(ctx) {
    const el = ctx.el, st = $('.sx-tau', el), day = $('.sx-day', st), eve = $('.sx-eve', st), tog = $('[data-tog]', el), clock = $('[data-clock]', st), tod = $('[data-tod]', st);
    const s = { h: 'forest', eve: false, d: 0, n: 2 };
    const dates = (() => { const d0 = new Date(); return [1, 2, 3, 4, 5].map((k) => { const d = new Date(d0); d.setDate(d.getDate() + k); return d; }); })();
    const fmt = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    Object.keys(TAU_H).forEach((h) => ['day', 'eve'].forEach((t) => { const im = new Image(); im.src = `demos/tau/img/opt-${h}-${t}-m.webp`; }));
    const sum = () => {
      const p = TAU_H[s.h][1], out = new Date(dates[s.d]); out.setDate(out.getDate() + s.n);
      $('[data-nv]', el).textContent = s.n; $('[data-tot]', el).textContent = money(p * s.n);
      $('[data-sub]', el).textContent = `${TAU_H[s.h][0]} · ${fmt(dates[s.d])} — ${fmt(out)} · ${money(p)} за ночь`;
      s.out = out;
    };
    const look = () => {
      day.src = `demos/tau/img/opt-${s.h}-day-m.webp`; eve.src = `demos/tau/img/opt-${s.h}-eve-m.webp`;
      st.classList.toggle('sx-night', s.eve); tog.setAttribute('aria-pressed', String(s.eve));
      tog.innerHTML = s.eve ? '<span aria-hidden="true">☀</span> Вернуть день' : '<span aria-hidden="true">☾</span> Сделать вечер';
      $('[data-alt]', st).textContent = `${TAU_H[s.h][0]} ${s.eve ? 'вечером, в окнах свет' : 'днём'}`;
      if (!st.classList.contains('sx-run')) { clock.textContent = s.eve ? '20:10' : '16:40'; tod.textContent = s.eve ? 'вечер' : 'день'; }
      press(el, 'house', s.h); press(el, 'day', s.d); sum();
    };
    st.classList.remove('sx-night', 'sx-run'); $('.sx-card', el).classList.remove('on'); look();
    let raf = 0;
    const dusk = (to, ms) => new Promise((res) => {
      s.eve = to; st.classList.add('sx-run'); look();
      const m0 = to ? 16 * 60 + 40 : 20 * 60 + 10, m1 = to ? 20 * 60 + 10 : 16 * 60 + 40, t0 = performance.now();
      const step = (t) => { if (!ctx.alive()) return res(false); const k = RM ? 1 : Math.min(1, (t - t0) / ms), mm = Math.round(m0 + (m1 - m0) * k); clock.textContent = `${pad(Math.floor(mm / 60))}:${pad(mm % 60)}`; if (k < 1) raf = requestAnimationFrame(step); else { st.classList.remove('sx-run'); tod.textContent = to ? 'вечер' : 'день'; res(true); } };
      tod.textContent = to ? 'закат' : 'утро'; raf = requestAnimationFrame(step);
    });
    const a = auto(ctx);
    ctx.on(el, 'click', (e) => {
      const h = e.target.closest('[data-house]'); if (h) { s.h = h.dataset.house; look(); }
      if (e.target.closest('[data-tog]')) { cancelAnimationFrame(raf); dusk(!s.eve, 1600); }
      const d = e.target.closest('[data-day]'); if (d) { s.d = +d.dataset.day; look(); }
      const n = e.target.closest('[data-n]'); if (n) { s.n = Math.max(1, Math.min(7, s.n + +n.dataset.n)); sum(); }
      if (e.target.closest('.sx-cx')) $('.sx-card', el).classList.remove('on');
      if (e.target.closest('[data-send]')) showCard(el, 'Бронь ТАУ · демо', [['Дом', TAU_H[s.h][0]], ['Даты', `${fmt(dates[s.d])} — ${fmt(s.out)}`], ['Ночей', String(s.n)], ['Итого, пример', money(TAU_H[s.h][1] * s.n)]], 'Демо: бронь не создана, оплата не нужна. Владелец получил бы уведомление, гость — подтверждение.');
    });
    tilt(ctx, st);
    if (a.stop) return;
    /* 0–1,5 с: день; 1,5–5,5 с: закат, в окнах свет; 6–9 с: выбор другого дома */
    if (!(await W(ctx, a, 1500))) return;
    if (!(await dusk(true, 3600)) || a.stop) return;
    if (!(await W(ctx, a, 1600))) return;
    s.h = 'view'; look(); if (!(await W(ctx, a, 1700))) return;
    s.d = 2; s.n = 3; look();
  },
  exit(ctx) { $('.sx-tau', ctx.el).classList.remove('sx-run'); ctx.el.classList.remove('sx-user'); }
};

/* ===================== ЛУМА: 9 сочетаний (3 материала × 3 режима света) + демо-заказ ===================== */
const LU_M = { brass: 'Латунь', graphite: 'Графит', ceramic: 'Белая керамика' };
const LU_L = { warm: 'Тёплый', cold: 'Холодный', night: 'Ночник' };
const LU_KEYS = Object.keys(LU_M).flatMap((m) => Object.keys(LU_L).map((l) => `${m}-${l}`));
const LUMA = {
  tab: 0, id: 'luma', msg: 'sites-luma',
  html: scr(`<div class="sx-st sx-luma plx" data-anchor data-mode="warm">
      <div class="sx-stack"><img class="on" data-k="brass-warm" src="demos/luma/img/still-brass-warm.webp" alt="ЛУМА: латунь, тёплый свет" width="900" height="1125" decoding="async"></div>
      <span class="sx-cone" aria-hidden="true"></span><span class="sx-pool" aria-hidden="true"></span>
      <div class="sx-map" role="group" aria-label="Девять сочетаний: материал по строкам, свет по столбцам" data-noswipe>${LU_KEYS.map((k) => { const [m, l] = k.split('-'); return `<button type="button" data-k="${k}" aria-label="${LU_M[m]}, ${LU_L[l].toLowerCase()} свет" aria-pressed="${k === 'brass-warm'}"></button>`; }).join('')}</div>
      <p class="sx-cap" aria-live="polite"><b data-cap>Латунь · тёплый</b><span>сочетание <i data-no>1</i> из 9 · посмотрено <i data-seen>1</i></span></p>
      ${BADGE}
    </div>`,
    txt({ tag: 'Сайт · ЛУМА', h: 'Свет, который|можно выбрать', p: 'Три материала × три режима света — девять настоящих рендеров. Включите лампу и оформите демо-заказ.',
      more: `<div class="sx-ctl rv" style="--i:4">
        ${seg('Материал', 'lm', Object.entries(LU_M), 'brass')}
        ${seg('Режим света', 'll', Object.entries(LU_L), 'warm')}
        <div class="sx-nights" role="group" aria-label="Количество"><span>Количество</span><button class="press" type="button" data-n="-1" aria-label="Меньше">−</button><output data-nv>1</output><button class="press" type="button" data-n="1" aria-label="Больше">+</button></div>
        <div class="sx-sum" aria-live="polite"><span>Демо-заказ · <em>цена примера</em></span><b data-tot>—</b><small data-sub></small></div>
        <button class="btn press sx-send" type="button" data-send>Оформить демо-заказ</button><div class="sx-card" role="status" aria-live="polite"></div></div>`,
      acts: demo('demos/luma/index.html#configure', 'Попробовать') + wa('sites', 'Хочу такой сайт') })),
  async enter(ctx) {
    const el = ctx.el, st = $('.sx-luma', el), stack = $('.sx-stack', st);
    const s = { m: 'brass', l: 'warm', n: 1, seen: new Set() };
    const imgs = {}; $$('img', stack).forEach((i) => { imgs[i.dataset.k] = i; });
    const get = (k) => { if (imgs[k]) return imgs[k]; const [m, l] = k.split('-'); const i = new Image(); i.dataset.k = k; i.alt = `ЛУМА: ${LU_M[m].toLowerCase()}, ${LU_L[l].toLowerCase()} свет`; i.width = 900; i.height = 1125; i.decoding = 'async'; i.src = `demos/luma/img/still-${k}.webp`; stack.appendChild(i); imgs[k] = i; return i; };
    LU_KEYS.forEach(get);
    const sum = () => { $('[data-nv]', el).textContent = s.n; $('[data-tot]', el).textContent = money(89900 * s.n); $('[data-sub]', el).textContent = `ЛУМА · ${LU_M[s.m].toLowerCase()} · режим «${LU_L[s.l].toLowerCase()}» · ${s.n} шт.`; };
    const show = (flick = true) => {
      const k = `${s.m}-${s.l}`, im = get(k); s.seen.add(k);
      Object.values(imgs).forEach((i) => i.classList.toggle('on', i === im));
      st.dataset.mode = s.l; press(el, 'lm', s.m); press(el, 'll', s.l);
      $$('.sx-map button', st).forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.k === k)); b.classList.toggle('seen', s.seen.has(b.dataset.k)); });
      $('[data-cap]', st).textContent = `${LU_M[s.m]} · ${LU_L[s.l].toLowerCase()}`; $('[data-no]', st).textContent = LU_KEYS.indexOf(k) + 1; $('[data-seen]', st).textContent = s.seen.size;
      if (flick && !RM) { st.classList.remove('sx-flick'); void st.offsetWidth; st.classList.add('sx-flick'); }
      sum();
    };
    st.classList.remove('sx-off', 'sx-flick'); $('.sx-card', el).classList.remove('on'); show(false);
    const a = auto(ctx);
    ctx.on(el, 'click', (e) => {
      const m = e.target.closest('[data-lm]'); if (m) { s.m = m.dataset.lm; st.classList.remove('sx-off'); show(); }
      const l = e.target.closest('[data-ll]'); if (l) { s.l = l.dataset.ll; st.classList.remove('sx-off'); show(); }
      const k = e.target.closest('.sx-map [data-k]'); if (k) { [s.m, s.l] = k.dataset.k.split('-'); st.classList.remove('sx-off'); show(); }
      const n = e.target.closest('[data-n]'); if (n) { s.n = Math.max(1, Math.min(5, s.n + +n.dataset.n)); sum(); }
      if (e.target.closest('.sx-cx')) $('.sx-card', el).classList.remove('on');
      if (e.target.closest('[data-send]')) showCard(el, 'Демо-заказ ЛУМА', [['Лампа', 'ЛУМА, ' + LU_M[s.m].toLowerCase()], ['Режим', LU_L[s.l]], ['Количество', String(s.n)], ['Итого, пример', money(89900 * s.n)]], 'Демо: заказ не создан, деньги не списаны, данные никуда не отправлены.');
    });
    tilt(ctx, st);
    if (a.stop) return;
    /* 0–1 с: темнота; 1 с: лампа включается; 3–9 с: свет меняется, сочетания отмечаются на карте 3×3 */
    st.classList.add('sx-off');
    if (!(await W(ctx, a, 1000))) return;
    st.classList.remove('sx-off'); show();
    for (const [m, l] of [['brass', 'cold'], ['brass', 'night'], ['ceramic', 'warm'], ['graphite', 'night']]) {
      if (!(await W(ctx, a, 2000))) return; s.m = m; s.l = l; show();
    }
  },
  exit(ctx) { $('.sx-luma', ctx.el).classList.remove('sx-off'); ctx.el.classList.remove('sx-user'); }
};

/* ===================== Функции сайта: чат → вопрос → ответ → услуга → форма → карточка → уведомление ===================== */
const FQ = [
  { q: 'Работаете по моему чертежу?', a: 'Да. Пришлите чертёж, эскиз или фото образца — инженер посмотрит и вернётся с вопросами и расчётом.' },
  { q: 'Какие материалы?', a: 'Сталь, алюминий и бронза — подбираем под нагрузку и среду, где будет работать деталь.' }
];
const FS = ['Токарная обработка', 'Фрезерная обработка', 'Сборка узла'];
const FLOW = ['Кнопка чата', 'Быстрый вопрос', 'Ответ', 'Выбор услуги', 'Форма', 'Карточка заявки', 'Уведомление и подтверждение'];
const FUNC = {
  tab: 1, id: 'func', msg: 'sites-chat',
  html: scr(`<div class="stagep sx-fx" data-anchor>
      <div class="phone"><div class="scrn sx-site">
        <div class="sx-sbar"><b>ОСЬ</b><span>точная механика</span><em class="sx-demo">Демо</em></div>
        <div class="sx-hero"><img src="img/v3/sites-os-f24.webp" alt="Сайт ОСЬ: собранный редуктор" width="360" height="640" loading="lazy" decoding="async"><p>Детали и узлы<br>по вашему чертежу</p></div>
        <button class="sx-fab press" type="button" data-f="open" aria-expanded="false"><span aria-hidden="true">💬</span> Чат</button>
        <div class="sx-chat" aria-label="Чат сайта ОСЬ — демо">
          <div class="cht-h"><span class="av" aria-hidden="true"></span><div><b>ОСЬ · чат</b><small data-st>онлайн · демо</small></div><button class="sx-x" type="button" data-f="close" aria-label="Закрыть чат">×</button></div>
          <div class="msgs" role="log" aria-live="polite" aria-label="Сообщения чата" tabindex="0"></div>
          <div class="chips sx-chips"></div>
          <form class="inp" data-f="ask"><input type="text" aria-label="Ваш вопрос в чат" placeholder="Ваш вопрос…" autocomplete="off" maxlength="120"><button type="submit" aria-label="Отправить">➤</button></form>
        </div>
      </div></div>
      <div class="lead sx-own" aria-live="polite"><b>🔔 Владельцу · демо</b><div data-own>Новая заявка</div></div>
      <span class="finger" aria-hidden="true"></span>
    </div>`,
    txt({ tag: 'Функции сайта', h: 'Научим сайт|отвечать и принимать|заявки', p: 'Клиент жмёт на чат, задаёт вопрос, выбирает услугу и оставляет контакт. Владелец получает карточку заявки, клиент — подтверждение.',
      more: `<ol class="sx-flow rv" style="--i:4">${FLOW.map((t, k) => `<li data-s="${k}">${t}</li>`).join('')}</ol><p class="note rv" style="--i:5">Локальная симуляция: сообщения никуда не уходят, номера мессенджера здесь нет.</p>`,
      acts: `<button class="btn press" type="button" data-f="again">↻ Повторить</button>` + demo('demos/os/index.html', 'Попробовать') + wa('sites', 'Хочу такой сайт') })),
  async enter(ctx) {
    const el = ctx.el, ph = $('.sx-site', el), box = $('.msgs', el), chips = $('.sx-chips', el), fg = $('.finger', el), own = $('.sx-own', el), stx = $('[data-st]', el), inp = $('.inp input', el);
    let gen = 0;
    const step = (k) => $$('.sx-flow li', el).forEach((li) => { const n = +li.dataset.s; li.classList.toggle('on', n <= k); li.classList.toggle('now', n === k); });
    const reset = () => { gen++; box.innerHTML = ''; chips.innerHTML = ''; inp.value = ''; ph.classList.remove('open'); $('.sx-fab', el).setAttribute('aria-expanded', 'false'); own.classList.remove('on'); fg.classList.remove('on'); step(-1); };
    const ok = (g) => ctx.alive() && g === gen;
    const say = async (g, t) => { stx.textContent = 'печатает…'; const ty = chat.typing(box); const r = await ctx.wait(700 + Math.min(700, t.length * 6)); ty.remove(); stx.textContent = 'онлайн · демо'; if (!r || !ok(g)) return false; await chat.words(ctx, box, t); return ok(g); };
    const send = async (g, t) => { const m = chat.bubble(box, t, 'out'); return (await chat.status(ctx, m)) && ok(g); };
    const setChips = (list) => { chips.innerHTML = list.map(([v, t]) => `<button class="press" type="button" data-c="${esc(v)}">${esc(t)}</button>`).join(''); };
    const open = async (g) => { ph.classList.add('open'); $('.sx-fab', el).setAttribute('aria-expanded', 'true'); step(0); if (!(await say(g, 'Здравствуйте! Подскажу по заказу деталей и узлов. Что вас интересует?'))) return false; setChips([...FQ.map((q, i) => ['q' + i, q.q]), ['lead', 'Оставить заявку']]); return true; };
    const ask = async (g, t) => {
      chips.innerHTML = ''; step(1); if (!(await send(g, t))) return false; step(2);
      const q = FQ.find((x) => x.q === t) || FQ.find((x) => /чертёж|чертеж|эскиз/i.test(t) && x === FQ[0]) || FQ.find((x) => /материал|сталь|алюмин|бронз/i.test(t) && x === FQ[1]);
      if (!(await say(g, q ? q.a : 'Это демо: отвечаю только на подготовленные вопросы. На настоящем сайте ваш вопрос увидит менеджер.'))) return false;
      if (!(await say(g, 'Какая работа нужна?'))) return false; step(3); setChips(FS.map((s) => ['s:' + s, s])); return true;
    };
    const pick = async (g, sv) => {
      chips.innerHTML = ''; step(3); if (!(await send(g, sv))) return false;
      if (!(await say(g, 'Оставьте имя и контакт — заявка уйдёт владельцу.'))) return false; step(4);
      const m = chat.bubble(box, `<form class="sx-lf" data-sv="${esc(sv)}" novalidate><label>Имя<input name="n" autocomplete="off" placeholder="Например, Алия"></label><label>Телефон или ник<input name="c" autocomplete="off" placeholder="+7… или @ник"></label><button class="press" type="submit">Отправить заявку</button><span class="sx-err" role="alert"></span></form>`, 'in sx-wide', true);
      return m.querySelector('form');
    };
    const done = async (g, sv, n, c) => {
      step(5); const id = 'Д-' + (101 + Math.floor(Math.random() * 800));
      chat.bubble(box, `<span class="sx-lc"><b>Заявка ${id}</b><span>Услуга: ${esc(sv)}</span><span>Имя: ${esc(n)}</span><span>Контакт: ${esc(c)}</span><small>Демо: никуда не отправлено</small></span>`, 'out sx-wide', true);
      if (!(await ctx.wait(500)) || !ok(g)) return false;
      $('[data-own]', el).textContent = `Новая заявка ${id}: ${sv} — ${n}`; own.classList.add('on'); step(6);
      if (!(await say(g, `Спасибо, ${n}! Заявка ${id} принята — инженер свяжется с вами. (Демо: подтверждение показано только здесь.)`))) return false;
      setChips([['again', '↻ Ещё раз']]); return true;
    };
    ctx.on(el, 'click', async (e) => {
      const f = e.target.closest('[data-f]'), c = e.target.closest('[data-c]');
      if (f && f.dataset.f === 'open' && !ph.classList.contains('open')) { const g = ++gen; await open(g); }
      if (f && f.dataset.f === 'close') { reset(); }
      if (f && f.dataset.f === 'again') { ctx.restart(); }
      if (c) {
        const v = c.dataset.c, g = ++gen;
        if (v === 'again') return ctx.restart();
        if (v === 'lead') { chips.innerHTML = ''; step(3); if (!(await send(g, 'Хочу оставить заявку'))) return; if (!(await say(g, 'Какая работа нужна?'))) return; setChips(FS.map((s) => ['s:' + s, s])); return; }
        if (v.startsWith('q')) return ask(g, FQ[+v.slice(1)].q);
        if (v.startsWith('s:')) return pick(g, v.slice(2));
      }
    });
    ctx.on(el, 'submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      if (form.matches('[data-f="ask"]')) { const t = inp.value.trim(); if (!t) return; inp.value = ''; if (!ph.classList.contains('open')) return; return ask(++gen, t); }
      if (form.matches('.sx-lf')) {
        const n = form.n.value.trim(), c = form.c.value.trim();
        if (!n || !c) { form.querySelector('.sx-err').textContent = !n ? 'Укажите имя.' : 'Укажите телефон или ник.'; (!n ? form.n : form.c).setAttribute('aria-invalid', 'true'); return; }
        $$('input,button', form).forEach((x) => { x.disabled = true; }); return done(++gen, form.dataset.sv, n, c);
      }
    });
    /* касание во время автопроигрыша: гасим его и оставляем рабочие кнопки на текущем шаге */
    const a = auto(ctx, () => {
      fg.classList.remove('on'); $$('.typing', box).forEach((t) => t.remove()); stx.textContent = 'онлайн · демо'; const g0 = ++gen;
      ctx.later(() => { if (gen !== g0 || !ph.classList.contains('open') || chips.children.length) return; const f = $('.sx-lf', box); if (f && !f.querySelector('button').disabled) return; setChips([...FQ.map((q, i) => ['q' + i, q.q]), ['lead', 'Оставить заявку']]); }, 200);
    });
    reset();
    if (a.stop) { const g = ++gen; ph.classList.add('open'); step(0); chat.bubble(box, 'Здравствуйте! Подскажу по заказу деталей и узлов. Что вас интересует?', 'in'); setChips([...FQ.map((q, i) => ['q' + i, q.q]), ['lead', 'Оставить заявку']]); void g; return; }
    /* автопроигрыш ~14 с: палец открывает чат, задаёт вопрос, выбирает услугу, заполняет форму */
    const g = ++gen; const go = async () => (!a.stop && ok(g));
    if (!(await W(ctx, a, 700))) return;
    if (!(await chat.finger(ctx, fg, $('.sx-fab', el))) || !(await go())) return;
    if (!(await open(g)) || !(await go())) return;
    if (!(await chat.finger(ctx, fg, chips.firstElementChild)) || !(await go())) return;
    if (!(await ask(g, FQ[0].q)) || !(await go())) return;
    if (!(await chat.finger(ctx, fg, chips.children[1])) || !(await go())) return;
    const form = await pick(g, FS[1]); if (!form || !(await go())) return;
    if (!(await chat.finger(ctx, fg, form.n, false)) || !(await go())) return;
    if (!(await chat.type(ctx, form.n, 'Алия', 70)) || !(await go())) return;
    if (!(await chat.finger(ctx, fg, form.c, false)) || !(await go())) return;
    if (!(await chat.type(ctx, form.c, '@aliya.demo', 55)) || !(await go())) return;
    if (!(await chat.finger(ctx, fg, form.querySelector('button'))) || !(await go())) return;
    fg.classList.remove('on'); $$('input,button', form).forEach((x) => { x.disabled = true; });
    await done(g, FS[1], 'Алия', '@aliya.demo');
  },
  exit(ctx) { ctx.el.classList.remove('sx-user'); $('.sx-site', ctx.el).classList.remove('open'); $('.sx-own', ctx.el).classList.remove('on'); $('.finger', ctx.el).classList.remove('on'); }
};

/* ===================== Демо-панель владельца → клиентский экран ===================== */
const PH = { turn: 'Токарный станок', mill: 'Фрезеровка', probe: 'Контроль', cut: 'Узел в разрезе', blue: 'Чертёж' };
const SRV0 = [{ id: 1, n: 'Токарная обработка', p: 35000, i: 'turn' }, { id: 2, n: 'Фрезерная обработка', p: 42000, i: 'mill' }, { id: 3, n: 'Контроль размеров', p: 15000, i: 'probe' }];
const SRV_ADD = [{ id: 4, n: 'Сборка узла под ключ', p: 145000, i: 'cut' }, { id: 5, n: 'Разработка чертежа', p: 25000, i: 'blue' }];
const OPI = (k) => `img/v3/sites-op-${k}.webp`;
const ADMIN = {
  tab: 1, id: 'admin', msg: 'sites-admin',
  html: scr(`<div class="sx-adm-wrap" data-anchor>
      <div class="sx-client" aria-live="polite"><div class="sx-ch"><b>Клиентский экран</b><span>сайт ОСЬ · <em>цены примера</em></span></div><div class="sx-cl"></div><p class="sx-pub" data-pub>Опубликовано: исходная версия</p></div>
      <div class="sx-adm"><div class="sx-ah"><b>Демо-панель, не настоящая админка</b><span>изменения живут только в этом окне</span></div>
        <ul class="sx-rows"></ul>
        <div class="sx-pick" hidden><span data-pfor>Фото</span><div>${Object.entries(PH).map(([k, t]) => `<button class="press" type="button" data-ph="${k}" aria-label="${t}"><img src="${OPI(k)}" alt="" width="64" height="80" loading="lazy"></button>`).join('')}</div></div>
        <div class="sx-abar"><button class="btn press" type="button" data-add>+ Добавить услугу</button><button class="btn am press" type="button" data-publish>Опубликовать <i data-cnt></i></button></div>
      </div>
      <span class="finger" aria-hidden="true"></span>
    </div>`,
    txt({ tag: 'Функции сайта', h: 'Меняйте сайт сами —|без программиста', p: 'Добавьте услугу, поменяйте цену или фото и нажмите «Опубликовать» — клиентский экран обновится сразу.',
      more: '<p class="note rv" style="--i:4">Нажмите на фото услуги, чтобы выбрать другое из готовых. Это демо: настоящий сайт и данные не меняются.</p>',
      acts: `<button class="btn press" type="button" data-again>↻ Сначала</button>` + wa('sites', 'Хочу такой сайт') }), 'sx-adm-scr'),
  async enter(ctx) {
    const el = ctx.el, rows = $('.sx-rows', el), cl = $('.sx-cl', el), pick = $('.sx-pick', el), pubBtn = $('[data-publish]', el), fg = $('.finger', el);
    let draft = SRV0.map((x) => ({ ...x })), pub = SRV0.map((x) => ({ ...x })), adds = 0, picking = null;
    const same = (a, b) => a && b && a.n === b.n && a.p === b.p && a.i === b.i;
    const changes = () => draft.filter((d) => !same(d, pub.find((p) => p.id === d.id))).length;
    const renderRows = () => {
      rows.innerHTML = draft.map((d) => `<li class="sx-row${same(d, pub.find((p) => p.id === d.id)) ? '' : ' dirty'}" data-id="${d.id}"><button class="sx-th press" type="button" data-photo="${d.id}" aria-label="Сменить фото: ${esc(d.n)}"><img src="${OPI(d.i)}" alt="" width="64" height="80"></button><span class="sx-nm">${esc(d.n)}</span><label class="sx-pr"><span class="sr">Цена, ₸: ${esc(d.n)}</span><input inputmode="numeric" autocomplete="off" data-price="${d.id}" value="${d.p}"><i aria-hidden="true">₸</i></label></li>`).join('');
      upd();
    };
    const upd = () => { const n = changes(); $('[data-cnt]', el).textContent = n ? `· ${n}` : ''; pubBtn.disabled = !n; $('[data-add]', el).disabled = adds >= SRV_ADD.length; $$('.sx-row', rows).forEach((r) => { const d = draft.find((x) => x.id === +r.dataset.id); r.classList.toggle('dirty', !same(d, pub.find((p) => p.id === d.id))); }); };
    const renderClient = (fresh = []) => { cl.innerHTML = pub.map((d) => `<div class="sx-cc${fresh.includes(d.id) ? ' fresh' : ''}"><img src="${OPI(d.i)}" alt="${esc(PH[d.i])}" width="64" height="80"><b>${esc(d.n)}</b><span>от ${money(d.p)}</span></div>`).join(''); };
    const publish = () => {
      const fresh = draft.filter((d) => !same(d, pub.find((p) => p.id === d.id))).map((d) => d.id);
      pub = draft.map((x) => ({ ...x })); renderClient(fresh); renderRows();
      const cw = $('.sx-client', el); cw.classList.remove('sx-sw'); void cw.offsetWidth; cw.classList.add('sx-sw');
      $('[data-pub]', el).textContent = `Опубликовано локально в ${new Date().toTimeString().slice(0, 5)} · изменений: ${fresh.length}`;
    };
    const add = () => { if (adds >= SRV_ADD.length) return null; const d = { ...SRV_ADD[adds++] }; draft.push(d); renderRows(); return d; };
    pick.hidden = true; $('.sx-client', el).classList.remove('sx-sw'); renderRows(); renderClient(); $('[data-pub]', el).textContent = 'Опубликовано: исходная версия';
    ctx.on(el, 'input', (e) => { const p = e.target.closest('[data-price]'); if (!p) return; p.value = p.value.replace(/\D/g, '').slice(0, 7); const d = draft.find((x) => x.id === +p.dataset.price); d.p = +p.value || 0; upd(); });
    ctx.on(el, 'click', (e) => {
      const ph = e.target.closest('[data-photo]'); if (ph) { picking = +ph.dataset.photo; pick.hidden = false; $('[data-pfor]', el).textContent = 'Фото для: ' + draft.find((x) => x.id === picking).n; press(pick, 'ph', draft.find((x) => x.id === picking).i); }
      const pp = e.target.closest('[data-ph]'); if (pp && picking) { draft.find((x) => x.id === picking).i = pp.dataset.ph; pick.hidden = true; picking = null; renderRows(); }
      if (e.target.closest('[data-add]')) add();
      if (e.target.closest('[data-publish]')) publish();
      if (e.target.closest('[data-again]')) ctx.restart();
    });
    const a = auto(ctx, () => fg.classList.remove('on'));
    if (a.stop) return;
    /* автопроигрыш: цена → фото → новая услуга → «Опубликовать» → клиентский экран обновился */
    const W2 = (ms) => W(ctx, a, ms);
    if (!(await W2(900))) return;
    const pin = $('[data-price="2"]', el);
    if (!(await chat.finger(ctx, fg, pin)) || a.stop) return;
    pin.value = ''; if (!(await chat.type(ctx, pin, '38000', 90)) || a.stop) return; pin.dispatchEvent(new Event('input', { bubbles: true }));
    if (!(await W2(400))) return;
    if (!(await chat.finger(ctx, fg, $('[data-photo="3"]', el))) || a.stop) return; $('[data-photo="3"]', el).click();
    if (!(await W2(500))) return;
    if (!(await chat.finger(ctx, fg, $('[data-ph="blue"]', el))) || a.stop) return; $('[data-ph="blue"]', el).click();
    if (!(await W2(400))) return;
    if (!(await chat.finger(ctx, fg, $('[data-add]', el))) || a.stop) return; add();
    if (!(await W2(700))) return;
    if (!(await chat.finger(ctx, fg, pubBtn)) || a.stop) return; publish();
    await W2(600); fg.classList.remove('on');
  },
  exit(ctx) { ctx.el.classList.remove('sx-user'); $('.finger', ctx.el).classList.remove('on'); }
};

/* ===================== LIZZA: «товар приближается» + демо управления товаром ===================== */
const LZ = (k) => `img/v3/sites-lz-${k}.webp`;
const LIZZA = {
  tab: 2, id: 'lizza', msg: 'shop',
  html: scr(`<div class="sx-st sx-lz plx" data-anchor>
      <div class="sx-wall" aria-hidden="true"><img class="l" src="${LZ('m03-1')}" alt=""><img class="r" src="${LZ('m04-1')}" alt=""><img class="b" src="${LZ('m02-1')}" alt=""></div>
      <div class="sx-prod"><img data-pimg src="${LZ('m01-1')}" alt="Водолазка «Бордо» — демо-товар LIZZA" width="400" height="500" decoding="async">
        <span class="sx-oos" aria-hidden="true">Нет в наличии</span>
        <div class="sx-pi"><b>Водолазка «Бордо»</b><span class="sx-price" data-pv>12 900 ₸</span>
          <div class="sx-sz" role="group" aria-label="Размер">${['S', 'M', 'L'].map((z, k) => `<button class="press" type="button" data-sz="${z}" aria-pressed="${k === 1}">${z}</button>`).join('')}</div>
          <button class="btn am press sx-cart" type="button" data-cart>В корзину</button></div></div>
      <span class="sx-shadow" aria-hidden="true"></span>
      <span class="sx-bag" aria-live="polite">Корзина · <b data-bag>0</b></span>
      <span class="badge sx-b">Демо-магазин</span>
    </div>`,
    txt({ tag: 'Магазин · LIZZA', h: 'Создадим магазин,|где товар|выходит навстречу', p: 'Товар выходит из витрины к вам: фото, размер, корзина. Ниже — как владелец меняет цену, фото и наличие.',
      more: `<div class="sx-lzadm rv" style="--i:4"><div class="sx-ah"><b>Демо-панель, не настоящая админка</b><span>товар: водолазка «Бордо» · <em>цены примера</em></span></div>
        <div class="sx-nights" role="group" aria-label="Цена"><span>Цена</span><button class="press" type="button" data-lp="-1000" aria-label="Цена меньше на 1000">−</button><output data-lpv>12 900 ₸</output><button class="press" type="button" data-lp="1000" aria-label="Цена больше на 1000">+</button></div>
        <div class="sx-seg" role="group" aria-label="Фото товара"><button class="press" type="button" data-lph="m01-1" aria-pressed="true">Фото 1</button><button class="press" type="button" data-lph="m01-2" aria-pressed="false">Фото 2</button></div>
        <button class="btn press" type="button" data-stock aria-pressed="true">В наличии</button>
        <button class="btn am press" type="button" data-lpub>Опубликовать</button><p class="note" data-lst aria-live="polite">Черновик совпадает с витриной</p></div>`,
      acts: demo('demos/lizza/index.html', 'Попробовать') + wa('shop', 'Хочу такой магазин') })),
  async enter(ctx) {
    const el = ctx.el, st = $('.sx-lz', el);
    const pub = { p: 12900, ph: 'm01-1', on: true }, dr = { ...pub }; let bag = 0;
    const view = (fresh) => {
      $('[data-pimg]', st).src = LZ(pub.ph); $('[data-pv]', st).textContent = money(pub.p); st.classList.toggle('oos', !pub.on);
      $('[data-cart]', st).disabled = !pub.on; $('[data-cart]', st).textContent = pub.on ? 'В корзину' : 'Сообщить о поступлении';
      if (fresh) { st.classList.remove('sx-upd'); void st.offsetWidth; st.classList.add('sx-upd'); }
    };
    const panel = () => {
      $('[data-lpv]', el).textContent = money(dr.p); press(el, 'lph', dr.ph);
      const s = $('[data-stock]', el); s.setAttribute('aria-pressed', String(dr.on)); s.textContent = dr.on ? 'В наличии' : 'Нет в наличии';
      const n = (dr.p !== pub.p) + (dr.ph !== pub.ph) + (dr.on !== pub.on);
      $('[data-lpub]', el).disabled = !n; $('[data-lst]', el).textContent = n ? `Черновик: изменений ${n} — на витрине пока старая версия` : 'Черновик совпадает с витриной';
    };
    const publish = () => { const n = (dr.p !== pub.p) + (dr.ph !== pub.ph) + (dr.on !== pub.on); Object.assign(pub, dr); view(true); panel(); $('[data-lst]', el).textContent = `Опубликовано локально: изменений ${n}. Витрина обновилась.`; };
    st.classList.remove('sx-in', 'sx-upd'); $('[data-bag]', st).textContent = '0'; press(st, 'sz', 'M'); view(); panel();
    ctx.on(el, 'click', (e) => {
      const z = e.target.closest('[data-sz]'); if (z) press(st, 'sz', z.dataset.sz);
      if (e.target.closest('[data-cart]') && pub.on) { bag++; const b = $('[data-bag]', st); b.textContent = bag; b.parentElement.classList.remove('bump'); void b.offsetWidth; b.parentElement.classList.add('bump'); }
      const lp = e.target.closest('[data-lp]'); if (lp) { dr.p = Math.max(1900, Math.min(99900, dr.p + +lp.dataset.lp)); panel(); }
      const ph = e.target.closest('[data-lph]'); if (ph) { dr.ph = ph.dataset.lph; panel(); }
      if (e.target.closest('[data-stock]')) { dr.on = !dr.on; panel(); }
      if (e.target.closest('[data-lpub]')) publish();
    });
    tilt(ctx, st);
    const a = auto(ctx);
    if (a.stop || RM) { st.classList.add('sx-in'); if (a.stop) return; }
    /* 0–2 с: товар приближается из витрины; 3–8 с: владелец снижает цену, меняет фото и публикует */
    requestAnimationFrame(() => st.classList.add('sx-in'));
    if (!(await W(ctx, a, 2600))) return;
    press(st, 'sz', 'S'); if (!(await W(ctx, a, 900))) return;
    dr.p = 11900; panel(); if (!(await W(ctx, a, 900))) return;
    dr.ph = 'm01-2'; panel(); if (!(await W(ctx, a, 1000))) return;
    publish();
  },
  exit(ctx) { $('.sx-lz', ctx.el).classList.remove('sx-in', 'sx-upd'); ctx.el.classList.remove('sx-user'); }
};

/* ===================== ТЕМБР: держит уровень — сохраняем продуктовый фильм ===================== */
const TEMBR = { tab: 2, id: 'tembr', msg: 'shop', html: scr(film({ src: 'media/v21/tembr-preview.mp4', poster: 'img/v21/tembr-poster.webp', badge: 'Демо-магазин', label: 'ТЕМБР: продуктовый фильм' }), txt({ tag: 'Магазин · ТЕМБР', h: 'ТЕМБР —|звук крупным планом', p: 'Наушники и колонки в продуктовом фильме: цвет, ракурс, корзина и тестовое оформление. Демо — без списания денег.', acts: demo('demos/tembr/index.html', 'Попробовать') + wa('shop', 'Хочу такой магазин') })) };

V3.section('sites', { title: 'Сайты и магазины', tabs: [['Сайты', 0], ['Функции', 4], ['Магазины', 6]], scenes: [
  { tab: 0, scene: 1, id: 'reel', msg: 'sites', html: scr(film({ src: 'media/v21/s01-reel.mp4', poster: 'img/v21/s01-reel.webp', label: 'Сайты и магазины: шоурил' }), txt({ kick: 'Сайты и магазины', h: 'Создадим сайт,|который хочется|исследовать', p: 'Три сайта, два магазина и функции, которые работают на вас: расчёт, бронирование, чат, заявки и панель владельца. Всё можно потрогать.', acts: `<button class="btn am press" type="button" data-goto="1">Смотреть проекты →</button>` + wa('sites', 'Хочу такой сайт') })) },
  OS, TAU, LUMA, FUNC, ADMIN, LIZZA, TEMBR
]});
})();
