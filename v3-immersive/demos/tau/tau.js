/* ТАУ — дом в горах. Лёгкий контроллер прокрутки без библиотек: кадры-рендеры на canvas,
   DOM-планы текста с параллаксом, выбор варианта, демо-форма (ничего не отправляет). */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 84;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- шапка ---------- */
  const top = $('.top');
  const onHead = () => top.classList.toggle('solid', scrollY > innerHeight * 0.5 && !(film && inFilm()));

  /* ---------- фильм ---------- */
  const film = $('.film');
  const stage = $('.stage');
  const canvas = $('.stage-canvas');
  const inFilm = () => { const r = film.getBoundingClientRect(); return r.bottom > innerHeight * 0.6; };
  let filmOn = !reduce && !!canvas && !!canvas.getContext;

  if (filmOn) {
    root.classList.add('film-on');
    stage.appendChild($('.chapters')); // текстовые планы живут внутри липкой сцены и уходят вместе с ней
    $('.hud').style.zIndex = 3;
    const ctx = canvas.getContext('2d', { alpha: false });
    const chaps = $$('.chap').map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, kids: $$('[data-depth]', el).map(k => ({ k, d: +k.dataset.depth })) }));
    const hudV = $('.hud-v'), sunDot = $('.dial-sun'), bar = $('.hud-bar i');
    let set = '', frames = [], target = 0, cur = 0, raf = 0, lastDraw = '', W = 0, H = 0;

    const pickSet = () => (innerWidth / innerHeight >= 1 ? 'd' : 'm');
    function loadSet() {
      const s = pickSet(); if (s === set) return; set = s;
      frames = new Array(N).fill(null);
      // порядок загрузки: грубая сетка, затем заполнение — плёнка «проявляется» сразу по всей длине
      const order = []; const seen = new Set();
      for (const step of [12, 6, 3, 1]) for (let i = 0; i < N; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
      let k = 0, active = 0;
      const next = () => {
        while (active < 4 && k < order.length) {
          const i = order[k++], im = new Image(); active++;
          im.decoding = 'async';
          im.onload = () => { frames[i] = im; active--; if (i === 0) stage.classList.add('live'); kick(); next(); };
          im.onerror = () => { active--; next(); };
          im.src = `frames/${set}/${String(i).padStart(4, '0')}.webp`;
        }
      };
      next();
    }
    function nearest(i, dir) { for (let d = 0; d < N; d++) { const j = i + d * dir; if (j >= 0 && j < N && frames[j]) return j; const j2 = i - d * dir; if (j2 >= 0 && j2 < N && frames[j2]) return j2; } return -1; }
    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.round(stage.clientWidth * dpr); H = Math.round(stage.clientHeight * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; lastDraw = ''; }
    }
    function cover(im, alpha) {
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.globalAlpha = alpha; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    }
    function draw(p) {
      const f = p * (N - 1), i0 = Math.floor(f), fr = f - i0;
      let a = frames[i0] ? i0 : nearest(i0, -1), b = frames[i0 + 1] ? i0 + 1 : -1;
      if (a < 0) return;
      const key = `${a}|${b}|${fr.toFixed(3)}|${W}`; if (key === lastDraw) return; lastDraw = key;
      cover(frames[a], 1);
      if (b > 0 && a === i0 && fr > 0.01) cover(frames[b], fr); // мягкий переход между соседними кадрами
      ctx.globalAlpha = 1;
    }
    const LIGHT = ['день', 'золотой час', 'сумерки'];
    function frameUpdate() {
      raf = 0;
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      draw(cur);
      // текстовые планы: появление/уход + параллакс по глубине
      for (const c of chaps) {
        const span = c.b - c.a, fade = Math.min(0.035, span * 0.3);
        let o = sstep(c.a - 0.001, c.a + fade, cur) * (1 - sstep(c.b - fade, c.b, cur));
        if (c.a === 0) o = 1 - sstep(c.b - fade, c.b, cur);
        c.el.classList.toggle('vis', o > 0.002);
        c.el.style.opacity = o.toFixed(3);
        if (o > 0.002) {
          const local = (cur - (c.a + c.b) / 2) / span; // −0.5 … 0.5
          for (const { k, d } of c.kids) k.style.transform = `translate3d(0, ${(-local * 90 * d).toFixed(1)}px, 0)`;
        }
      }
      // HUD: солнце по дуге и подпись света
      const tod = sstep(0.04, 0.88, cur);
      const th = Math.PI * (1 - (0.42 + 0.6 * tod)); // от зенита к правому горизонту и чуть за него
      const cx = 60 + 52 * Math.cos(th), cy = 56 - 52 * Math.sin(th);
      sunDot.setAttribute('cx', cx.toFixed(1)); sunDot.setAttribute('cy', cy.toFixed(1));
      sunDot.style.opacity = (1 - sstep(0.96, 1, tod) * 0.6).toFixed(2);
      hudV.textContent = LIGHT[tod < 0.33 ? 0 : tod < 0.75 ? 1 : 2];
      bar.style.width = (cur * 100).toFixed(1) + '%';
      if (cur !== target) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frameUpdate); }
    function onScroll() {
      const r = film.getBoundingClientRect(), total = film.offsetHeight - innerHeight;
      target = clamp(-r.top / total);
      kick(); onHead();
    }
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { size(); loadSet(); onScroll(); lastDraw = ''; kick(); });
    size(); onScroll(); cur = target;
    // плёнка грузится после первой отрисовки страницы (первая загрузка остаётся лёгкой)
    if (document.readyState === 'complete') loadSet(); else addEventListener('load', loadSet, { once: true });
  } else {
    addEventListener('scroll', onHead, { passive: true });
  }
  onHead();

  /* ---------- материалы: шторка ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }) : null;
  $$('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* ---------- план: линии чертятся прокруткой ---------- */
  const plan = $('.plan-svg');
  if (plan) {
    $$('.ln rect, .ln path, .ln line', plan).forEach(el => { try { el.style.setProperty('--len', Math.ceil(el.getTotalLength())); } catch (e) { /* старые браузеры */ } });
    const upd = () => {
      if (reduce) { plan.style.setProperty('--draw', 1); return; }
      const r = plan.getBoundingClientRect();
      plan.style.setProperty('--draw', sstep(0.95, 0.35, r.top / innerHeight).toFixed(3));
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* ---------- выбор варианта ---------- */
  const OPT = {
    forest: { t: 'Дом у леса', d: 'Стеклянный объём, со всех сторон окружённый соснами. Тропа из плит, терраса и камин в глубине гостиной.' },
    view: { t: 'Дом с видом', d: 'Тот же дом, развёрнутый к долине, и консольная площадка со стеклянным ограждением — для тех, кому нужен горизонт.' },
    studio: { t: 'Мастерская', d: 'Высокий объём в тёмной обшивке с витражом на всю высоту: верстак, стеллажи и свет, удобный для работы руками.' },
  };
  let v = 'forest', tday = 'day';
  const desc = $('.ch-desc'), title = $('.ch-title'), text = $('.ch-text'), varSel = $('select[name="variant"]');
  function showOpt() {
    $$('.ch-img').forEach(p => p.classList.toggle('on', p.dataset.k === `${v}-${tday}`));
    $$('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    $$('.tod button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.t === tday)));
    if (title.textContent !== OPT[v].t) {
      desc.classList.add('swap');
      setTimeout(() => { title.textContent = OPT[v].t; text.textContent = OPT[v].d; desc.classList.remove('swap'); }, reduce ? 0 : 220);
    }
    if (varSel) varSel.value = v;
  }
  $$('.seg button').forEach(b => b.addEventListener('click', () => { v = b.dataset.v; showOpt(); }));
  $$('.tod button').forEach(b => b.addEventListener('click', () => { tday = b.dataset.t; showOpt(); }));
  // стрелки внутри групп-переключателей
  $$('[role="radiogroup"]').forEach(g => g.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const bs = $$('button', g), i = bs.indexOf(document.activeElement); if (i < 0) return;
    const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); n.click(); e.preventDefault();
  }));
  // заранее подгрузить остальные кадры, когда блок близко
  const chStage = $('.ch-stage');
  if (chStage && io) {
    const pre = new IntersectionObserver((es) => { if (es[0].isIntersecting) { $$('.ch-img img').forEach(im => { im.loading = 'eager'; }); pre.disconnect(); } }, { rootMargin: '600px 0px' });
    pre.observe(chStage);
  }

  /* ---------- демо-форма ---------- */
  const form = $('.book-form');
  if (form) {
    const fin = form.elements.in, fout = form.elements.out, msg = $('.form-msg', form);
    const today = new Date(); const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    fin.min = iso(today); fout.min = iso(new Date(today.getTime() + 864e5));
    fin.addEventListener('change', () => { if (fin.value) { const d = new Date(fin.value); d.setDate(d.getDate() + 1); fout.min = iso(d); } });
    if (varSel) varSel.addEventListener('change', () => { v = varSel.value; showOpt(); });
    const NIGHT = { forest: 48000, view: 56000, studio: 39000 }; // цены примера, вымышленные
    const money = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ |,/g, ' ') + ' ₸';
    const nights = () => (fin.value && fout.value && fout.value > fin.value) ? Math.round((new Date(fout.value) - new Date(fin.value)) / 864e5) : 0;
    function sum() {
      const n = nights(), p = NIGHT[form.elements.variant.value];
      $('#bkN').textContent = n || '—'; $('#bkP').textContent = money(p); $('#bkT').textContent = n ? money(n * p) : '—';
    }
    ['change', 'input'].forEach((t) => form.addEventListener(t, sum));
    $$('[data-qd]').forEach((b) => b.addEventListener('click', () => {
      const d = new Date(), k = +b.dataset.qd;
      if (k === 2) d.setDate(d.getDate() + (((5 - d.getDay() + 7) % 7) || 7)); else d.setDate(d.getDate() + 1);
      const o = new Date(d); o.setDate(o.getDate() + k);
      fin.value = iso(d); fout.value = iso(o); fout.min = iso(new Date(d.getTime() + 864e5)); sum();
    }));
    if (varSel) varSel.addEventListener('change', sum);
    sum();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      fin.removeAttribute('aria-invalid'); fout.removeAttribute('aria-invalid');
      msg.className = 'form-msg';
      if (!fin.value || !fout.value) {
        (!fin.value ? fin : fout).setAttribute('aria-invalid', 'true');
        msg.classList.add('err'); msg.textContent = 'Выберите даты заезда и выезда.'; return;
      }
      if (fout.value <= fin.value) {
        fout.setAttribute('aria-invalid', 'true');
        msg.classList.add('err'); msg.textContent = 'Дата выезда должна быть позже даты заезда.'; return;
      }
      const n = nights(), vv = form.elements.variant.value, nm = form.elements.name.value.trim() || 'Гость';
      const fmt = (x) => new Date(x).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
      const id = 'ТАУ-Д' + (100 + Math.floor(Math.random() * 900));
      msg.classList.add('ok');
      msg.innerHTML = (window.DemoKit ? DemoKit.card('Бронь ' + id, [['Дом', OPT[vv].t], ['Даты', fmt(fin.value) + ' — ' + fmt(fout.value)], ['Ночей', String(n)], ['Гостей', form.elements.guests.value], ['Итого, пример', money(n * NIGHT[vv])], ['Имя', nm]], 'Демо: бронь не создана, оплата не нужна, данные никуда не переданы.') : '')
        + '<span class="conf">Подтверждение гостю (демо): «Даты придержаны. На настоящем сайте сюда пришло бы письмо или сообщение с деталями».</span>';
      window.DemoKit && DemoKit.notify('Новая бронь — владельцу (демо)', 'ТАУ: ' + OPT[vv].t + ', ночей: ' + n);
    });
  }

  window.DemoKit && DemoKit.init({
    brand: 'ТАУ', accent: '#ff9a52', ink: '#1a0d04',
    greet: 'Здравствуйте! Это чат дома ТАУ. Подскажу по домам и датам.',
    quick: [
      { q: 'Чем дома отличаются?', keys: ['отлич', 'дом', 'вариант', 'мастерск'], a: 'Дом у леса — среди сосен, с камином. Дом с видом — развёрнут к долине, с площадкой. Мастерская — высокий витраж и верстак.' },
      { q: 'Можно с собакой?', keys: ['собак', 'животн', 'питом'], a: 'В демо правила проживания не заданы — на настоящем сайте здесь будет ответ владельца.' },
      { q: 'Сколько гостей?', keys: ['гост', 'человек', 'сколько'], a: 'В форме бронирования можно выбрать от одного до четырёх гостей.' }
    ],
    leadLabel: 'Забронировать',
    serviceAsk: 'Какой дом вам интересен?',
    services: ['Дом у леса', 'Дом с видом', 'Мастерская']
  });

  /* возврат ровно на экран проекта в разделе (без JS ссылка ведёт на раздел целиком) */
  document.querySelectorAll('a[href="../../index.html#sites"]').forEach((a) => a.setAttribute('href', '../../index.html#sites/3'));
})();
