/* V3 «Детям»: галерея из пяти подарков и экран каждого.
   K01 поздравление героем · K02 персональный мультфильм · K03 сказка на ночь · K04 песни и голоса · K05 живое приглашение.
   Все 3D-ролики, музыка и голоса — собственные (бесплатный офлайн-рендер, синтез; голос рассказчика — синтетический CALM-1,
   голос совёнка — обработка CALM-1 по высоте и форманте, не клон ребёнка). Звук — только по жесту; таймеры и аудио — через ctx. */
(() => {
'use strict';
const { film, txt, scr, wa, demo, $, $$, esc, RM, LITE, SUBS, MSG } = V3;
const M = 'media/v3/', I = 'img/v3/';

Object.assign(MSG, {
  kidsGreet: 'Здравствуйте! Хочу заказать видео-поздравление для ребёнка от героя: имя ребёнка, возраст, праздник.',
  kidsToon: 'Здравствуйте! Хочу заказать персональный мультфильм для ребёнка (имя и увлечения расскажу).',
  kidsStory: 'Здравствуйте! Хочу заказать сказку на ночь с именем ребёнка.',
  kidsSong: 'Здравствуйте! Хочу заказать колыбельную или песню для ребёнка.',
  kidsInvite: 'Здравствуйте! Хочу живое приглашение на детский праздник.'
});

/* субтитры роликов (время — по распознаванию собственных дублей, см. project/v3/notes/kids.md) */
Object.assign(SUBS, {
  'media/v3/kids-greet.mp4': [[2.5, 3.9, 'Алия, привет!'], [4.0, 5.4, 'С днём рождения!'], [5.6, 7.4, 'Лови шарик — он твой!']],
  'media/v3/kids-night.mp4': [[1.4, 4.3, 'Луна заглянула в окошко и улыбнулась.'], [4.5, 7.0, 'Ночник светит тихо и тепло.'], [7.4, 11.4, 'Спокойной ночи, Алия. Пусть приснится добрый сон.']],
  'media/v3/kids-rocket.mp4': [[0.4, 3.6, 'Тимур надел шлем — и ракета полетела к звёздам!']]
});
const LULLABY = [[2.5, 7.5, 'Тихо-тихо гаснет свет,'], [7.5, 12.5, 'Месяц шлёт тебе привет.'], [12.5, 17.5, 'Звёзды водят хоровод —'], [17.5, 22.5, 'Сон на облаке плывёт.']];

const back = '<button class="btn press k3-all" type="button" data-goto="0">← Все подарки</button>';

/* ===== Галерея: пять разных по виду карточек ===== */
const CARDS = [
  { k: 'c1', n: '01', go: 1, t: 'Поздравление героем', p: 'Герой выпрыгивает из подарка и называет ребёнка по имени.', b: '<span class="k3-ico" aria-hidden="true">▶</span>Смотреть', m: `<img src="${I}kids-k01.webp" alt="Совёнок Ух в праздничном колпаке на подарке" loading="lazy" width="360" height="450">` },
  { k: 'c2', n: '02', go: 2, t: 'Персональный мультфильм', p: 'Имя и увлечение — и сюжет собирается по кадрам.', b: 'Собрать сюжет', m: '<span class="k3-strip" aria-hidden="true"><i></i><i></i><i></i></span>' },
  { k: 'c3', n: '03', go: 3, t: 'Сказка на ночь', p: 'Тёплый голос, луна в окне и тихая шкатулка.', b: '<span class="k3-moon" aria-hidden="true"></span>Послушать', m: `<img src="${I}kids-k03.webp" alt="Ночная комната: луна в окне и ночник" loading="lazy" width="360" height="450">` },
  { k: 'c4', n: '04', go: 4, t: 'Песни и голоса', p: 'Своя колыбельная и голоса героев.', b: '<span class="k3-eq" aria-hidden="true"><i></i><i></i><i></i></span>Слушать', m: `<img src="${I}kids-k04.webp" alt="Подвесной мобиль: месяц, звёзды и облако" loading="lazy" width="360" height="450">` },
  { k: 'c5', n: '05', go: 5, t: 'Живое приглашение', p: 'Конверт открывается — внутри праздник и «Я приду».', b: '✉ Открыть', m: '<span class="k3-env" aria-hidden="true"><i></i></span>' }
];
const gallery = `<div class="k3-gal">${txt({ kick: 'Детям', h: 'Пять подарков|для ребёнка', p: 'Выберите карточку — откроется короткий настоящий пример. Каждый подарок делаем под ребёнка: имя, герой, праздник.' })}`
  + `<div class="k3-cards">${CARDS.map((c, i) => `<button type="button" class="k3c ${c.k} press rv" style="--i:${i + 3}" data-goto="${c.go}"><span class="k3-m">${c.m}</span><span class="k3-n" aria-hidden="true">${c.n}</span><b>${c.t}</b><small>${c.p}</small><span class="k3-b">${c.b}</span></button>`).join('')}</div>`
  + `<div class="acts rv" style="--i:9">${wa('kidsStory', 'Заказать историю')}${wa('kidsGreet', 'Заказать поздравление')}</div></div>`;

/* ===== K02: сюжет из пресетов ===== */
const NAMES = ['Алия', 'Тимур', 'Мира', 'Даня'];
const WORLDS = {
  space: { t: 'Космос', f: ['{N} находит на подоконнике маленькую ракету — и та загорается.', '{N} летит к кольцам большой планеты, вокруг кружатся звёзды.', '{N} ставит флажок со своей буквой и к утру возвращается домой.'] },
  sea: { t: 'Море', f: ['{N} находит на берегу ракушку, и она шепчет: «Пойдём!»', '{N} плывёт на жёлтой подлодке, а рядом поёт добрый кит.', '{N} получает от кита светящуюся жемчужину — она освещает путь домой.'] },
  forest: { t: 'Лес', f: ['{N} берёт фонарик и идёт по тропинке за светлячком.', '{N} помогает лисёнку найти потерянный фонарь.', '{N} видит, как весь лес зажигает огоньки, — праздник в честь героя!'] }
};
const STAGE = ['Начало', 'Приключение', 'Финал'];
/* SVG-раскадровка: свой рисунок на каждый кадр каждого мира (палитра сайта) */
function art(w, k, L) {
  const st = (n, s) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 53 + s * 17) % 160}" cy="${(i * 37 + s * 11) % 60}" r="${i % 3 ? .8 : 1.4}" fill="#f5f7ff" opacity=".8"/>`).join('');
  const A = {
    space: [
      `<rect width="160" height="100" fill="#101b25"/>${st(14, 1)}<rect x="40" y="18" width="80" height="62" rx="6" fill="#19323f" stroke="#00d9f5" stroke-width="1.5"/><line x1="80" y1="18" x2="80" y2="80" stroke="#00d9f5" stroke-width="1"/><circle cx="104" cy="34" r="8" fill="#f5f7ff"/><rect x="30" y="80" width="100" height="5" rx="2" fill="#f5f7ff" opacity=".8"/><path d="M62 78 l6-22 6 22z" fill="#f5f7ff"/><path d="M68 52 l-4 6h8z" fill="#ffb43a"/><circle cx="68" cy="66" r="2.6" fill="#00d9f5"/><circle cx="68" cy="62" r="13" fill="#ffb43a" opacity=".18"/>`,
      `<rect width="160" height="100" fill="#0b1420"/>${st(22, 2)}<circle cx="120" cy="34" r="18" fill="#ffb43a"/><ellipse cx="120" cy="34" rx="30" ry="7" fill="none" stroke="#00d9f5" stroke-width="2.5" transform="rotate(-15 120 34)"/><g transform="rotate(35 58 62)"><path d="M58 40 q8 12 0 34 h-8 q-8-22 0-34z" fill="#f5f7ff" transform="translate(4 0)"/><circle cx="58" cy="56" r="3" fill="#00d9f5"/><path d="M54 76 l4 14 4-14z" fill="#ffb43a"/></g>`,
      `<rect width="160" height="100" fill="#101b25"/>${st(16, 3)}<ellipse cx="80" cy="104" rx="110" ry="34" fill="#19323f"/><line x1="92" y1="78" x2="92" y2="46" stroke="#f5f7ff" stroke-width="2"/><path d="M92 46 h22 l-5 6 5 6 h-22z" fill="#ffb43a"/><text x="99" y="56" font-size="9" font-weight="900" fill="#101b25" font-family="sans-serif">${esc(L)}</text><path d="M30 20 q20-10 40 4" stroke="#00d9f5" stroke-width="1.5" fill="none" stroke-dasharray="3 3"/>`
    ],
    sea: [
      `<rect width="160" height="100" fill="#19323f"/><circle cx="124" cy="26" r="12" fill="#ffb43a"/><rect y="60" width="160" height="40" fill="#0e4a5c"/><path d="M0 60 q20-6 40 0 t40 0 t40 0 t40 0 v6 h-160z" fill="#00d9f5" opacity=".5"/><path d="M0 84 q40-12 90 -2 t70 4 v14 h-160z" fill="#ffd27a"/><path d="M60 84 a10 8 0 0 1 20 0z" fill="#f5f7ff"/><path d="M62 84 l8-8 8 8" stroke="#ffb43a" fill="none"/>`,
      `<rect width="160" height="100" fill="#0a2a3a"/><g fill="#00d9f5" opacity=".25">${Array.from({ length: 8 }, (_, i) => `<circle cx="${20 + i * 18}" cy="${20 + (i % 3) * 10}" r="2"/>`).join('')}</g><ellipse cx="54" cy="58" rx="24" ry="12" fill="#ffb43a"/><rect x="48" y="40" width="10" height="9" rx="2" fill="#ffb43a"/><circle cx="46" cy="58" r="4" fill="#00d9f5"/><circle cx="60" cy="58" r="4" fill="#00d9f5"/><path d="M98 60 q30-24 56 -2 q-6 10 -26 14 l-10 8 v-8 q-16-2 -20-12z" fill="#19323f" stroke="#00d9f5" stroke-width="1.2"/><circle cx="140" cy="56" r="1.8" fill="#f5f7ff"/><path d="M120 44 q2-8 6-10 M126 44 q4-6 8-6" stroke="#f5f7ff" fill="none" opacity=".7"/>`,
      `<rect width="160" height="100" fill="#082232"/><path d="M0 82 q40-8 80 0 t80 0 v18 h-160z" fill="#16394a"/><path d="M60 80 a20 14 0 0 1 40 0z" fill="#3a4d5c"/><circle cx="80" cy="74" r="7" fill="#f5f7ff"/><circle cx="80" cy="74" r="22" fill="#f5f7ff" opacity=".14"/><path d="M80 52 l0-40" stroke="#f5f7ff" stroke-width="10" opacity=".07"/><path d="M20 90 q4-20 0-34 M30 90 q-4-16 2-28" stroke="#00d9f5" fill="none" stroke-width="2"/>`
    ],
    forest: [
      `<rect width="160" height="100" fill="#101b25"/>${st(8, 4)}<path d="M0 100 l20-60 20 60z M24 100 l18-50 18 50z M110 100 l22-64 22 64z M130 100 l16-44 16 44z" fill="#19323f"/><path d="M60 100 q16-30 20-60 q4 30 20 60z" fill="#2a3f4b"/><circle cx="82" cy="40" r="2.5" fill="#ffd27a"/><circle cx="82" cy="40" r="8" fill="#ffd27a" opacity=".25"/><rect x="74" y="74" width="8" height="10" rx="2" fill="#ffb43a"/><circle cx="78" cy="79" r="10" fill="#ffb43a" opacity=".2"/>`,
      `<rect width="160" height="100" fill="#0e1a22"/><path d="M0 100 l18-70 18 70z M124 100 l18-66 18 66z" fill="#19323f"/><ellipse cx="80" cy="92" rx="70" ry="10" fill="#1a2c26"/><path d="M60 88 q-2-18 12-22 l4-10 4 8 q14 2 12 24z" fill="#ffb43a"/><path d="M64 70 l-4-10 8 6z M80 64 l6-10 0 12z" fill="#ffb43a"/><circle cx="70" cy="74" r="1.6" fill="#101b25"/><path d="M92 86 q16 2 18-10" stroke="#ffb43a" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="104" y="70" width="8" height="12" rx="2" fill="#f5f7ff"/><circle cx="108" cy="76" r="10" fill="#f5f7ff" opacity=".2"/>`,
      `<rect width="160" height="100" fill="#14232e"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${10 + (i * 37) % 140}" cy="${14 + (i * 23) % 60}" r="2" fill="${i % 2 ? '#ffd27a' : '#00d9f5'}"/><circle cx="${10 + (i * 37) % 140}" cy="${14 + (i * 23) % 60}" r="6" fill="${i % 2 ? '#ffd27a' : '#00d9f5'}" opacity=".2"/>`).join('')}<path d="M0 100 l16-40 16 40z M128 100 l16-44 16 44z" fill="#19323f"/><path d="M40 100 q40-30 80 0z" fill="#1d3a2e"/>`
    ]
  };
  return `<svg viewBox="0 0 160 100" role="img" aria-label="${esc(WORLDS[w].t)}: ${STAGE[k].toLowerCase()}">${A[w][k]}</svg>`;
}
const toon = scr(
  `<div class="k3-board" data-anchor aria-live="polite"><div class="k3-bh"><span class="tagl am">Сюжет вашего мультфильма</span><small>раскадровка, не готовый ролик</small></div><ol class="k3-frames" id="kFrames">${STAGE.map((s, i) => `<li class="k3-fr" style="--k:${i}"><span class="k3-art"></span><span class="k3-cap"><b>${i + 1}. ${s}</b><span></span></span></li>`).join('')}</ol></div>`,
  txt({ tag: 'Персональный мультфильм', h: 'Соберём|мультфильм о ребёнке', p: 'Выберите имя и увлечение — кадры перестроятся: начало, приключение, финал. Для заказа снимем по такому сюжету настоящий 3D-мультфильм.',
    more: `<div class="k3-pick rv" style="--i:4"><span class="k3-lbl" id="kNl">Имя</span><div class="seg" role="group" aria-labelledby="kNl" id="kNames">${NAMES.map((n, i) => `<button type="button" data-n="${n}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>`
      + `<span class="k3-lbl" id="kWl">Увлечение</span><div class="seg k3-w" role="group" aria-labelledby="kWl" id="kWorlds">${Object.entries(WORLDS).map(([k, w], i) => `<button type="button" data-w="${k}" aria-pressed="${i === 0}">${w.t}</button>`).join('')}</div></div>`
      + `<figure class="k3-mini rv" style="--i:5"><video muted playsinline preload="none" disablepictureinpicture poster="${I}kids-rocket.webp" data-src="${M}kids-rocket.mp4" aria-label="Пример готового кадра: Тимур, космос — ракета взлетает к звёздам"></video><div class="subs k3-ms" aria-live="off"></div><figcaption><b>Пример готового кадра</b><span>Тимур · космос · 3D</span><button class="btn press" type="button" id="kRk" aria-pressed="false" data-reset="▶ Со звуком">▶ Со звуком</button></figcaption></figure>`,
    acts: wa('kidsToon', 'Заказать историю') + back }));

/* ===== K04: колыбельная и голоса ===== */
const song = scr(
  `<div class="k3-song" data-anchor>${film({ src: M + 'kids-mobile.mp4', poster: I + 'kids-k04.webp', ar: 'v45', label: 'Подвесной мобиль над кроваткой: месяц, звёзды, облако', badge: 'Свои стихи и музыка' })}<ol class="k3-lyr" id="kLyr" aria-label="Слова колыбельной">${LULLABY.map((l) => `<li>${l[2]}</li>`).join('')}</ol></div>`,
  txt({ tag: 'Песни и голоса', h: 'Сочиним|колыбельную', p: 'Стихи и мелодия — наши, написаны для этого примера. Музыкальная шкатулка и мягкий фон — собственный синтез.',
    more: `<div class="k3-play rv" style="--i:4"><button class="btn am press k3-big" type="button" id="kSong" aria-pressed="false" data-reset="♪ Послушать колыбельную">♪ Послушать колыбельную</button><div class="k3-bar" aria-hidden="true"><i id="kSongBar"></i></div></div>`
      + `<p class="note k3-honest rv" style="--i:5">Сейчас — инструментал и слова. <b>Вокальная версия готовится:</b> наш синтетический голос говорит, но не поёт, а детские голоса мы не клонируем.</p>`
      + `<div class="k3-voices rv" style="--i:6"><span class="k3-lbl">Голоса героев (синтетические)</span><div class="chips"><button type="button" id="kV1" aria-pressed="false" data-reset="🦉 Совёнок Ух">🦉 Совёнок Ух</button><button type="button" id="kV2" aria-pressed="false" data-reset="🌙 Рассказчик">🌙 Рассказчик</button></div><p class="note" id="kVs" aria-live="polite"></p></div>`,
    acts: wa('kidsSong', 'Заказать песню') + back }));

/* ===== K05: живое приглашение ===== */
const invite = scr(
  `<div class="k3-inv" data-anchor><div class="k3-envl" id="kEnv"><div class="k3-back"></div><div class="k3-card" id="kCard"><svg class="k3-balls" viewBox="0 0 120 60" aria-hidden="true"><path d="M30 40 q-3 8 0 18 M60 34 q3 10 0 24 M90 40 q3 8 0 18" stroke="#261c4a" fill="none" stroke-width="1.5"/><ellipse cx="30" cy="26" rx="12" ry="15" fill="#ff5c8a" stroke="#261c4a" stroke-width="2"/><ellipse cx="60" cy="20" rx="12" ry="15" fill="#ffc93c" stroke="#261c4a" stroke-width="2"/><ellipse cx="90" cy="26" rx="12" ry="15" fill="#3fb8f0" stroke="#261c4a" stroke-width="2"/></svg><span class="k3-ik">Приглашение на день рождения</span><b class="k3-nm">Ева</b><span class="k3-age">6 лет</span><dl class="k3-dl"><div><dt>Когда</dt><dd>суббота, 15 мая 2027, 12:00</dd></div><div><dt>Где</dt><dd>Детский клуб «Облако», пр. Радужный, 3 <small>(вымышленный адрес)</small></dd></div></dl><div class="k3-rsvp"><button class="k3-go press" type="button" id="kGo" aria-pressed="false">Я приду!</button><p class="k3-ok" id="kOk" role="status"></p></div></div><div class="k3-front" aria-hidden="true"></div><div class="k3-flap" aria-hidden="true"><span class="k3-seal">Е</span></div></div></div>`,
  txt({ tag: 'Демо', h: 'Живое|приглашение', p: 'Конверт открывается, внутри — праздник: дата, место и кнопка «Я приду». Программа и маршрут — в полной версии. Имя, дата и адрес в примере вымышлены.',
    more: `<div class="acts rv" style="--i:4"><button class="btn press" type="button" id="kOpen" aria-pressed="false">✉ Открыть конверт</button>${demo('demos/invitations/03-party-birthday-ru.html', 'Приглашение целиком')}</div>`,
    acts: wa('kidsInvite', 'Заказать приглашение') + back }));

/* ===== помощники: «Послушать» для фильма с собственной звуковой дорожкой ===== */
function listenFilm(ctx, btnSel, extra) {
  const el = ctx.el, v = $('[data-film] video', el), b = $(btnSel, el), sb = $('[data-vsound]', el), pb = $('[data-vplay]', el);
  const label = b.dataset.reset;
  const set = (t, on) => { b.textContent = t; b.setAttribute('aria-pressed', String(on)); };
  set(label, false);
  ctx.on(b, 'click', () => {
    if (v.muted) { sb.click(); set('❚❚ Пауза', true); }           // ядро включает звук с начала и субтитры
    else if (v.paused) { pb.click(); set('❚❚ Пауза', true); }
    else { pb.click(); set('▶ Продолжить', false); }
  });
  // свои кнопки ядра (🔈 ❚❚) тоже меняют состояние — держим подпись согласованной
  ctx.on(sb, 'click', () => ctx.later(() => set(v.muted ? label : '❚❚ Пауза', !v.muted), 0));
  ctx.on(pb, 'click', (e) => { if (e.isTrusted) ctx.later(() => { if (!v.muted) set(v.paused ? '▶ Продолжить' : '❚❚ Пауза', !v.paused); }, 0); });
  // фильм без повтора: без звука — тихий повтор картинки; со звуком — останавливаемся и предлагаем ещё раз
  ctx.on(v, 'ended', () => {
    if (v.muted) { if (!LITE) { v.currentTime = 0; v.play().catch(() => {}); } return; }
    v.muted = true; sb.setAttribute('aria-pressed', 'false'); sb.textContent = '🔈'; sb.setAttribute('aria-label', 'Включить звук');
    const s = $('.subs', el); if (s) s.textContent = '';
    set('↺ Ещё раз', false);
  });
  extra?.(v);
}

V3.section('kids', { title: 'Детям', scenes: [
  { id: 'gallery', html: gallery, msg: 'kids' },
  { id: 'k01', msg: 'kidsGreet', html: scr(film({ src: M + 'kids-greet.mp4', poster: I + 'kids-k01.webp', ar: 'v45', audio: 1, subs: 1, loop: false, badge: 'Пример для Алии', badgeAm: 1, label: 'Совёнок Ух выпрыгивает из подарка, поздравляет Алию и дарит шарик' }),
      txt({ tag: 'Поздравление героем', h: 'Поздравит|любимый герой', p: 'Совёнок Ух выпрыгивает из подарка, машет, взрывает хлопушки и дарит шарик с буквой. Голос героя — синтетический, субтитры — сразу на экране.',
        more: `<div class="k3-play rv" style="--i:4"><button class="btn am press k3-big" type="button" id="kG" aria-pressed="false" data-reset="▶ Послушать">▶ Послушать</button></div><p class="note k3-honest rv" style="--i:5">Это пример для Алии: имя произносит сам герой. Для вашего ребёнка запишем поздравление заново — с его именем, возрастом и любимым героем. Имя не подставляется подписью поверх чужого ролика. Известных героев используем только с правами, иначе — придумаем своего.</p>`,
        acts: wa('kidsGreet', 'Заказать поздравление') + back })),
    enter(ctx) { listenFilm(ctx, '#kG'); } },
  { id: 'k02', msg: 'kidsToon', html: toon,
    enter(ctx) {
      const el = ctx.el; let name = $('#kNames [aria-pressed=true]', el)?.dataset.n || NAMES[0], world = $('#kWorlds [aria-pressed=true]', el)?.dataset.w || 'space';
      const frames = $$('.k3-fr', el);
      const draw = (anim) => {
        frames.forEach((f, i) => {
          const put = () => { $('.k3-art', f).innerHTML = art(world, i, name[0]); $('.k3-cap>span', f).textContent = WORLDS[world].f[i].replace('{N}', name); f.classList.remove('flip'); };
          if (anim && !RM) { f.classList.add('flip'); ctx.later(put, 180 + i * 140); } else put();
        });
      };
      draw(false);
      const pick = (box, attr, fn) => ctx.on(box, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset[attr]); draw(true); });
      pick($('#kNames', el), 'n', (v) => { name = v; });
      pick($('#kWorlds', el), 'w', (v) => { world = v; });
      // пример готового кадра: картинка без звука сразу, звук — по кнопке
      const v = ctx.track($('.k3-mini video', el)), rb = $('#kRk', el), ms = $('.k3-ms', el), Q = SUBS['media/v3/kids-rocket.mp4'];
      const load = () => { if (!v.getAttribute('src')) v.src = v.dataset.src; };
      if (!LITE) { load(); v.loop = true; v.play().catch(() => {}); }
      rb.textContent = rb.dataset.reset; rb.setAttribute('aria-pressed', 'false');
      ctx.on(v, 'timeupdate', () => { const c = !v.muted && Q.find((q) => v.currentTime >= q[0] && v.currentTime < q[1]); ms.textContent = c ? c[2] : ''; });
      const lab = (t, on) => { rb.textContent = t; rb.setAttribute('aria-pressed', String(on)); };
      ctx.on(v, 'ended', () => { v.muted = true; v.loop = true; lab('↺ Ещё раз', false); ms.textContent = ''; });
      ctx.on(rb, 'click', () => {
        load();
        if (v.muted) { v.loop = false; v.muted = false; v.currentTime = 0; v.play().catch(() => {}); lab('❚❚ Пауза', true); }
        else if (v.paused) { v.play().catch(() => {}); lab('❚❚ Пауза', true); }
        else { v.pause(); lab('▶ Продолжить', false); }
        if (name !== 'Тимур' || world !== 'space') { $('#kNames [data-n="Тимур"]', el).click(); $('#kWorlds [data-w="space"]', el).click(); }
      });
    } },
  { id: 'k03', msg: 'kidsStory', html: scr(`<div class="k3-night" data-anchor>${film({ src: M + 'kids-night.mp4', poster: I + 'kids-k03.webp', ar: 'v45', audio: 1, subs: 1, loop: false, badge: 'Сказка на ночь', label: 'Ночная комната: луна в окне, ночник загорается, зайка засыпает' })}</div>`,
      txt({ tag: 'Сказка на ночь', h: 'Расскажем|сказку на ночь', p: 'Спокойный голос рассказчика, луна в окне и тихая музыкальная шкатулка. 12 секунд — чтобы услышать, как звучит сказка с именем ребёнка.',
        more: `<div class="k3-play rv" style="--i:4"><button class="btn am press k3-big k3-moonb" type="button" id="kN" aria-pressed="false" data-reset="☾ Послушать">☾ Послушать</button></div><ol class="k3-tale rv" style="--i:5" id="kTale" aria-label="Текст сказки">${SUBS['media/v3/kids-night.mp4'].map((q) => `<li>${q[2]}</li>`).join('')}</ol>`,
        acts: wa('kidsStory', 'Заказать историю') + back })),
    enter(ctx) {
      const lis = $$('#kTale li', ctx.el), Q = SUBS['media/v3/kids-night.mp4']; lis.forEach((l) => l.classList.remove('on', 'done'));
      listenFilm(ctx, '#kN', (v) => ctx.on(v, 'timeupdate', () => { if (v.muted) return; lis.forEach((l, i) => { l.classList.toggle('on', v.currentTime >= Q[i][0] && v.currentTime < (Q[i + 1]?.[0] ?? 99)); l.classList.toggle('done', v.currentTime >= (Q[i + 1]?.[0] ?? 99)); }); }));
    } },
  { id: 'k04', msg: 'kidsSong', html: song,
    enter(ctx) {
      const el = ctx.el, b = $('#kSong', el), bar = $('#kSongBar', el), lis = $$('#kLyr li', el), vs = $('#kVs', el);
      let a = null;
      const reset = () => { b.textContent = b.dataset.reset; b.setAttribute('aria-pressed', 'false'); bar.style.width = '0%'; lis.forEach((l) => l.classList.remove('on', 'done')); };
      reset();
      ctx.on(b, 'click', () => {
        stopVoice();
        if (!a) {
          a = ctx.audio(M + 'kids-lullaby.m4a', { onend: () => { a = null; reset(); b.textContent = '↺ Ещё раз'; } });
          a.ontimeupdate = () => { const t = a.currentTime; bar.style.width = (100 * t / (a.duration || 25.5)).toFixed(1) + '%'; lis.forEach((l, i) => { l.classList.toggle('on', t >= LULLABY[i][0] && t < LULLABY[i][1]); l.classList.toggle('done', t >= LULLABY[i][1]); }); };
        }
        if (a.paused) { a.play().catch(() => {}); b.textContent = '❚❚ Пауза'; b.setAttribute('aria-pressed', 'true'); }
        else { a.pause(); b.textContent = '▶ Продолжить'; b.setAttribute('aria-pressed', 'false'); }
      });
      // голоса героев: короткие реплики, одна за раз
      let va = null, vb = null;
      const VO = { kV1: [M + 'kids-voice-owl.m4a', 'Совёнок Ух: «Алия, привет! С днём рождения! Лови шарик — он твой!»'], kV2: [M + 'kids-voice-narr.m4a', 'Рассказчик: «Спокойной ночи, Алия. Пусть приснится добрый сон.»'] };
      function stopVoice() { if (va) { va.pause(); va = null; } if (vb) { vb.textContent = vb.dataset.reset; vb.setAttribute('aria-pressed', 'false'); vb = null; } vs.textContent = ''; }
      $$('.k3-voices button', el).forEach((x) => { x.textContent = x.dataset.reset; x.setAttribute('aria-pressed', 'false'); });
      vs.textContent = '';
      ctx.on($('.k3-voices', el), 'click', (e) => {
        const x = e.target.closest('button'); if (!x) return;
        const same = x === vb; stopVoice(); if (same) return;
        if (a && !a.paused) { a.pause(); b.textContent = '▶ Продолжить'; b.setAttribute('aria-pressed', 'false'); }
        const [src, line] = VO[x.id];
        va = ctx.audio(src, { onend: () => stopVoice() }); vb = x;
        x.textContent = '❚❚ ' + x.dataset.reset.slice(x.dataset.reset.indexOf(' ') + 1); x.setAttribute('aria-pressed', 'true'); vs.textContent = line;
        va.play().catch(() => {});
      });
    } },
  { id: 'k05', msg: 'kidsInvite', html: invite,
    enter(ctx) {
      const el = ctx.el, env = $('#kEnv', el), ob = $('#kOpen', el), go = $('#kGo', el), ok = $('#kOk', el);
      const open = (on) => { env.classList.toggle('open', on); ob.textContent = on ? '✉ Закрыть конверт' : '✉ Открыть конверт'; ob.setAttribute('aria-pressed', String(on)); $('#kCard', el).inert = !on; };
      open(false); go.setAttribute('aria-pressed', 'false'); go.textContent = 'Я приду!'; ok.textContent = '';
      ctx.later(() => open(true), 1300);      // автопроигрыш: конверт открывается сам; дальше — касание
      ctx.on(ob, 'click', () => open(!env.classList.contains('open')));
      ctx.on($('.k3-flap', el), 'click', () => open(true));
      ctx.on(go, 'click', () => {
        const on = go.getAttribute('aria-pressed') !== 'true';
        go.setAttribute('aria-pressed', String(on)); go.textContent = on ? '✓ Вы придёте' : 'Я приду!';
        ok.textContent = on ? 'Ответ отмечен только на этом экране — в демо ничего не отправляется.' : '';
      });
    } }
]});
})();
