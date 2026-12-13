/* «Видео и анимация» — V3. Витрина пяти форматов V01–V05 и экран каждого формата.
   V03 (рекламный фильм) и V04 (мультфильм) — готовые примеры: офлайн-3D (three.js) + собственный звук.
   V01, V02, V05 требуют генерации по фото (платный сервис не подключён) → честная раскадровка «Пример готовится».
   Чтобы подставить готовый клип, достаточно заполнить clip у формата в FORMATS (одна строка):
     clip: 'media/v3/<клип>.mp4', poster: 'img/v3/<кадр>.webp'
   — экран сам переключится с раскадровки на плеер (для V01 «после» в сравнении станет видео). */
(() => {
'use strict';
const { film, txt, scr, wa, lines, $, $$, esc, RM, LITE, MSG } = V3;

const B = (id) => [1, 2, 3, 4].map((n) => `img/v3/video-${id}-board-${n}.webp`);
const FORMATS = [
  { id: 'v01', code: 'V01', name: 'Оживление фото', card: 'img/v3/video-card-v01.webp', op: 'center 52%', clip: '', poster: '', board: B('v01'), caps: [['0–2 с', 'Фото оживает', 'Исходное фото: человек на скамейке. Свет и ветер в листве — кадр начинает дышать.'], ['2–5 с', 'Поднимает взгляд', 'Замечает камеру, улыбается, кладёт руки на колени — движется тело, не только голова.'], ['5–8 с', 'Встаёт', 'Опирается на скамейку и поднимается — вес переносится на ноги.'], ['8–12 с', 'Идёт и машет', 'Делает шаги к зрителю и машет рукой — живой кадр на месте фото.']], ar: 'v45',
    tag: 'Оживление фото', h: 'Фото,|которое встаёт и идёт',
    p: 'Оживим ваше фото: человек поднимает взгляд, встаёт, делает шаги и машет — движется всё тело, а не только голова. Внешность и одежда остаются как на снимке.',
    gets: ['Ролик 10–15 с по вашему фото', 'Сравнение «до / после»', 'Вертикаль для сторис и Reels'],
    note: 'Пример готовится: нужна генерация по фото, сейчас она не подключена. Ниже — раскадровка, а не ролик.' },
  { id: 'v02', code: 'V02', name: 'Фото → кино', card: 'img/v3/video-card-v02.webp', op: 'center 68%', clip: '', poster: '', board: B('v02'), caps: [['0–2 с', 'Фото героя', 'Исходное фото: скейтер на площади с доской в руке.'], ['2–5 с', 'Разгон', 'Толчок и скорость, камера на уровне доски. Лицо и одежда — как на фото.'], ['5–9 с', 'Прыжок в замедлении', 'Полёт над ступенями, камера облетает героя.'], ['9–12 с', 'Приземление', 'Удар колёс, пыль, герой уезжает. Финал — титр с именем.']], ar: 'v45',
    tag: 'Фото → кино', h: 'Один снимок —|целая сцена',
    p: 'Создадим экшен-эпизод из одного фото: начало, событие и финал. Герой разгоняется, прыгает в замедлении и приземляется — и остаётся узнаваемым.',
    gets: ['Сюжет: начало → событие → финал', 'Камера облетает героя', 'Титр с именем в конце'],
    note: 'Пример готовится: нужна генерация по фото, сейчас она не подключена. Ниже — раскадровка, а не ролик.' },
  { id: 'v03', code: 'V03', name: 'Рекламный ролик', card: 'img/v3/video-card-v03.webp', op: 'center 62%', clip: 'media/v3/video-ad.mp4', poster: 'img/v3/video-ad.webp', ar: 'v916',
    tag: 'Рекламный ролик', h: 'Товар,|который хочется взять',
    p: 'Снимем ваш товар как в рекламе: утренний свет, рука тянется к продукту, макро деталей, момент использования и финальный кадр с названием. Монтаж в ритм и собственный звук.',
    gets: ['4–6 планов, 10–15 с', 'Свой звук: щелчки, пар, бит', 'Финальный кадр с логотипом'],
    demo: 'Демо: условный бренд «НОРТА»' },
  { id: 'v04', code: 'V04', name: 'Мультфильм', card: 'img/v3/video-card-v04.webp', op: 'center 55%', clip: 'media/v3/video-toon.mp4', poster: 'img/v3/video-toon.webp', ar: 'v916',
    tag: 'Мультфильм', h: 'Свои герои|и своя история',
    p: 'Придумаем персонажей и снимем короткую историю: завязка, событие, финал. Здесь робот-светлячок Тик не может зажечь фонарь — пока не прилетает Лу.',
    gets: ['Оригинальные персонажи', 'История 10–15 с', 'Музыка и звуки — свои'],
    demo: 'Пример: наши оригинальные герои' },
  { id: 'v05', code: 'V05', name: 'Поздравление по имени', card: 'img/v3/video-card-v05.webp', clip: '', poster: '', board: B('v05'), caps: [['0–3 с', 'Герои ждут', 'Тик и Лу держат табличку с именем. Шары, гирлянда, тёплый свет.'], ['3–6 с', 'Обращаются по имени', 'Герои поздравляют ребёнка по имени и подлетают ближе.'], ['6–10 с', 'Праздничное событие', 'Вместе зажигают свечи на торте — вспышка, конфетти, огоньки.'], ['10–14 с', 'Имя в огоньках', 'Имя складывается из огоньков в небе, герои машут на прощание.']], ar: 'v45', greet: true,
    tag: 'Видео-поздравление', h: 'Герои зовут|ребёнка по имени',
    p: 'Создадим поздравление, где герои обращаются к ребёнку по имени, зажигают свечи на торте и складывают имя из огоньков. Выберите имя — оно появится на эскизе.',
    gets: ['Имя в кадре и в речи героев', 'Праздничное событие', 'Оригинальные персонажи'],
    note: 'Пример готовится: нужен голос и сборка по имени. Ниже — раскадровка, а не ролик. Чужих известных персонажей не используем без прав.' }
];
V3.VIDEO_FORMATS = FORMATS;
MSG['video-v01'] = 'Здравствуйте! Хочу оживить фото — ролик, где человек встаёт и идёт.';
MSG['video-v02'] = 'Здравствуйте! Хочу ролик «фото → кино» с экшен-сценой.';
MSG['video-v03'] = 'Здравствуйте! Хочу рекламный ролик для своего товара.';
MSG['video-v04'] = 'Здравствуйте! Хочу короткий мультфильм со своими героями.';
MSG['video-v05'] = 'Здравствуйте! Хочу видео-поздравление для ребёнка по имени.';

/* ===== Витрина ===== */
const card = (f, i) => `<button class="vc press${f.clip ? ' ready' : ''}" type="button" data-goto="${i + 1}" style="--i:${i}">
  <span class="vc-m"${f.op ? ` style="--op:${f.op}"` : ''}><img src="${f.card}" alt="" loading="lazy" decoding="async"><span class="vc-g" aria-hidden="true"></span></span>
  <span class="vc-t"><i>${f.code}</i><b>${f.name}</b><small>${f.clip ? '▶ Смотреть пример' : 'Пример готовится'}</small></span>
</button>`;
const showcase = {
  id: 'formats',
  html: `<div class="scr vsh"><div class="txt ptx"><span class="kick2 rv" style="--i:0">Видео и анимация</span><h3>${lines('Пять форматов|для вашего ролика', 1)}</h3>
    <p class="rv" style="--i:3">Два готовых примера с собственным звуком и три раскадровки. Выберите формат.</p></div>
    <div class="vgrid" data-anchor>${FORMATS.map(card).join('')}</div></div>`,
  enter(ctx) {
    if (RM) return;
    // объём карточек: наклон за пальцем/курсором, свет по краю
    $$('.vc', ctx.el).forEach((c) => {
      ctx.on(c, 'pointermove', (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); c.style.setProperty('--lx', ((x + 0.5) * 100).toFixed(0) + '%'); });
      ctx.on(c, 'pointerleave', () => { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); });
    });
  },
  exit(ctx) { $$('.vc', ctx.el).forEach((c) => { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); }); }
};

/* ===== Раскадровка (аниматик): кадры 1–4, автопоказ до первого касания ===== */
const NAMES = ['Алиса', 'Тимур', 'Мира'];
function boardHtml(f) {
  const over = f.greet ? `<span class="nm nm-sign" data-name="0"></span><span class="nm nm-bub" data-name="1"></span><span class="nm nm-sky" data-name="3"></span>` : '';
  return `<figure class="vb plx" data-board data-anchor aria-label="Раскадровка ${f.code}: четыре кадра">
    ${f.board.map((s, k) => `<img src="${s}" alt="Раскадровка ${f.code}, кадр ${k + 1} из 4" ${k ? 'loading="lazy"' : ''} decoding="async" class="${k ? '' : 'on'}" data-k="${k}">`).join('')}
    ${over}<span class="badge am">Пример готовится</span></figure>
    <p class="vcap" aria-live="polite" data-cap><b>${f.caps[0][1]}</b> <span>${f.caps[0][2]}</span></p>`;
}
const steps = (f) => `<div class="vsteps" role="group" aria-label="Кадры раскадровки">${f.board.map((_, k) => `<button type="button" class="press" data-step="${k}" aria-pressed="${k ? 'false' : 'true'}">${k + 1}</button>`).join('')}</div>`;
function boardScene(ctx, f) {
  const fig = $('[data-board]', ctx.el); if (!fig) return;
  const imgs = $$('img', fig), btns = $$('[data-step]', ctx.el);
  let k = 0, auto = !RM && !LITE;
  const cap = $('[data-cap]', ctx.el);
  const show = (n) => { k = (n + imgs.length) % imgs.length; imgs.forEach((im, i) => im.classList.toggle('on', i === k)); btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); fig.dataset.k = k; if (cap) { cap.firstElementChild.textContent = f.caps[k][1]; cap.lastElementChild.textContent = f.caps[k][2]; } };
  const tick = () => { if (!auto) return; show(k + 1); ctx.later(tick, 2400); };
  show(0); if (auto) ctx.later(tick, 2600);
  btns.forEach((b) => ctx.on(b, 'click', () => { auto = false; show(+b.dataset.step); }));
  ctx.on(fig, 'pointerdown', () => { auto = false; });
  if (f.greet) greetScene(ctx, fig);
}
function greetScene(ctx, fig) {
  const nm = $$('.nm', fig), inp = $('[data-name-in]', ctx.el), chips = $$('[data-name-pick]', ctx.el);
  const set = (raw) => {
    const n = String(raw || '').replace(/[^A-Za-zА-Яа-яЁё\- ]/g, '').trim().slice(0, 14) || NAMES[0];
    nm.forEach((el) => { el.textContent = el.dataset.name === '1' ? `${n}, с днём рождения!` : n; });
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.namePick === n)));
  };
  set(NAMES[0]);
  chips.forEach((c) => ctx.on(c, 'click', () => { set(c.dataset.namePick); if (inp) inp.value = ''; }));
  if (inp) ctx.on(inp, 'input', () => set(inp.value));
}

/* ===== V01: сравнение «до / после» с ползунком (data-noswipe — жест не уводит раздел) ===== */
function compareHtml(f) {
  const after = f.clip
    ? `<video muted playsinline loop preload="none" data-src="${f.clip}" ${f.poster ? `poster="${f.poster}"` : ''} aria-label="После: ожившее фото"></video>`
    : `<img src="${f.board[3]}" alt="После (раскадровка): человек встал и идёт" decoding="async" data-after>`;
  return `<figure class="vcmp plx" data-cmp data-noswipe data-anchor style="--x:50%" aria-label="Сравнение до и после">
    <div class="vcmp-a">${after}</div>
    <div class="vcmp-b"><img src="${f.poster || f.board[0]}" alt="До: исходное фото${f.clip ? '' : ' (раскадровка)'}" decoding="async"></div>
    <span class="vcmp-l l">До</span><span class="vcmp-l r">После</span>
    <span class="vcmp-h" aria-hidden="true"><i>‹ ›</i></span>
    <input type="range" min="0" max="100" value="50" step="1" aria-label="Положение шторки: до или после">
    ${f.clip ? '' : '<span class="badge am">Пример готовится</span>'}
  </figure>`;
}
function compareScene(ctx, f) {
  const fig = $('[data-cmp]', ctx.el), rng = $('input[type=range]', fig);
  let user = false;
  const setX = (v) => { v = Math.max(0, Math.min(100, v)); fig.style.setProperty('--x', v + '%'); rng.value = Math.round(v); };
  const fromEv = (e) => { const r = fig.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
  let drag = false;
  ctx.on(fig, 'pointerdown', (e) => { user = true; drag = true; try { fig.setPointerCapture(e.pointerId); } catch {} fromEv(e); });
  ctx.on(fig, 'pointermove', (e) => { if (drag) fromEv(e); });
  ctx.on(fig, 'pointerup', () => { drag = false; }); ctx.on(fig, 'pointercancel', () => { drag = false; });
  ctx.on(rng, 'input', () => { user = true; setX(+rng.value); });
  setX(50);
  // «после» — кадр раскадровки (2–4) по выбору
  const aft = $('[data-after]', fig);
  $$('[data-after-pick]', ctx.el).forEach((b) => ctx.on(b, 'click', () => {
    if (aft) aft.src = f.board[+b.dataset.afterPick];
    const c = $('[data-cap]', ctx.el); if (c) { c.firstElementChild.textContent = f.caps[+b.dataset.afterPick][1]; c.lastElementChild.textContent = f.caps[+b.dataset.afterPick][2]; }
    $$('[data-after-pick]', ctx.el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (!user) setX(70);
  }));
  const v = $('video', fig); if (v && !LITE) { if (!v.getAttribute('src')) v.src = v.dataset.src; ctx.track(v); v.play().catch(() => {}); }
  // подсказка движением: шторка сама приоткрывается до первого касания
  if (RM || LITE) return;
  (async () => {
    if (!(await ctx.wait(700))) return;
    for (const [to, ms] of [[72, 900], [30, 1100], [50, 800]]) {
      const from = parseFloat(fig.style.getPropertyValue('--x')), t0 = performance.now();
      for (;;) {
        if (user || !ctx.alive()) return;
        const k = Math.min(1, (performance.now() - t0) / ms); setX(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k >= 1) break; if (!(await ctx.wait(16))) return;
      }
    }
  })();
}

/* ===== Экран формата ===== */
function screenFor(f, i) {
  const n = FORMATS.length;
  const nav = `<button class="btn press" type="button" data-goto="0">← Все форматы</button>${i < n - 1 ? `<button class="btn press" type="button" data-goto="${i + 2}">${FORMATS[i + 1].code} →</button>` : ''}`;
  const gets = `<ul class="vgets rv" style="--i:3">${f.gets.map((g) => `<li>${g}</li>`).join('')}</ul>`;
  const label = f.demo ? `<span class="vdemo rv" style="--i:2">${f.demo}</span>` : `<p class="vnote rv" style="--i:2" role="note">${f.note}</p>`;
  let media, extra = '';
  if (f.id === 'v01') {
    media = compareHtml(f);
    extra = f.clip ? '' : `<p class="vcap" aria-live="polite" data-cap><b>${f.caps[3][1]}</b> <span>${f.caps[3][2]}</span></p><div class="vsteps rv" style="--i:3" role="group" aria-label="Какой кадр сравнить"><span>После:</span>${[1, 2, 3].map((k) => `<button type="button" class="press" data-after-pick="${k}" aria-pressed="${k === 3}">кадр ${k + 1}</button>`).join('')}</div>`;
  } else if (f.clip) {
    media = film({ src: f.clip, poster: f.poster, ar: f.ar, audio: 1, badge: f.code, label: `${f.code} ${f.name}` });
  } else {
    media = boardHtml(f);
    extra = steps(f);
  }
  const greet = f.greet ? `<div class="vname rv" style="--i:3"><div class="chips" role="group" aria-label="Имя ребёнка">${NAMES.map((x) => `<button type="button" class="press" data-name-pick="${x}" aria-pressed="false">${x}</button>`).join('')}</div>
    <label class="vin"><span>Своё имя</span><input type="text" maxlength="14" autocomplete="off" enterkeyhint="done" placeholder="Например, Даша" data-name-in></label></div>` : '';
  const html = scr(`<div class="vmedia">${media}${extra}</div>`,
    txt({ tag: `${f.code} · ${f.tag}`, tagAm: !f.clip, h: f.h, p: f.p, more: label + greet + gets, acts: wa('video', 'Хочу такой ролик') + nav }), `vfmt vfmt-${f.id}`);
  return {
    id: f.id, msg: 'video-' + f.id, html,
    enter(ctx) { if (f.id === 'v01') compareScene(ctx, f); else if (!f.clip) boardScene(ctx, f); },
    exit(ctx) { $$('.vb img', ctx.el).forEach((im, k) => im.classList.toggle('on', !k)); }
  };
}

V3.section('video', { title: 'Видео и анимация', scenes: [showcase, ...FORMATS.map(screenFor)] });
})();
