/* ЛУМА — демо-концепт («ИИ на практике»). Лёгкий скролл-контроллер: canvas-последовательность
   из 72 собственных рендеров + независимые DOM-планы. Конфигуратор 3×3 и демо-лист заказа.
   Ничего не отправляет и не сохраняет. */
(() => {
  'use strict';
  const doc = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 72;
  const pad = i => String(i).padStart(3, '0');

  /* ---------- скролл-фильм ---------- */
  const film = document.getElementById('film');
  const canvas = film && film.querySelector('.film-canvas');
  if (film && canvas && !reduce) {
    doc.classList.add('is-film');
    const ctx = canvas.getContext('2d', { alpha: false });
    const line = film.querySelector('.film-line i');
    const prog = film.querySelector('.film-progress i');
    const beats = Array.from(film.querySelectorAll('.beat')).map(el => ({
      el, a: +el.dataset.in, b: +el.dataset.out, pos: el.dataset.pos,
    }));
    let set = null, frames = [], want = 0, drawn = -1, ticking = false, cur = 0;

    function pickSet() {
      const s = innerWidth / innerHeight > 1 ? 'l' : 'p';
      if (s === set) return;
      set = s; frames = new Array(N); drawn = -1;
      canvas.width = s === 'l' ? 1280 : 720; canvas.height = s === 'l' ? 720 : 1280;
      load(0, true);
    }
    function load(i, hi) {
      if (frames[i]) return frames[i];
      const im = new Image(); im.decoding = 'async';
      if (hi && 'fetchPriority' in im) im.fetchPriority = 'high';
      im.src = `frames/${set}/${pad(i)}.webp`;
      im.onload = () => { im._ok = true; if (Math.abs(i - want) < 6) schedule(); };
      frames[i] = im; return im;
    }
    // подгрузка: сначала каждый 8-й кадр (каркас фильма), затем остальные — после загрузки страницы
    function loadAll() {
      const order = [];
      for (let s of [8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i);
      let k = 0; const step = () => { const end = Math.min(order.length, k + 6); for (; k < end; k++) load(order[k]); if (k < order.length) setTimeout(step, 60); };
      step();
    }
    function nearestLoaded(i) {
      for (let d = 0; d < N; d++) {
        const a = frames[i - d], b = frames[i + d];
        if (a && a._ok) return i - d; if (b && b._ok) return i + d;
      }
      return -1;
    }
    function draw(i) {
      const j = nearestLoaded(i); if (j < 0 || j === drawn) return;
      const im = frames[j];
      // кадр целиком в canvas; вписывание «cover» делает CSS object-fit
      ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
      drawn = j;
    }

    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    function update() {
      ticking = false;
      const r = film.getBoundingClientRect();
      const total = film.offsetHeight - innerHeight;
      const p = clamp(-r.top / total);
      cur += (p - cur) * 0.22; if (Math.abs(p - cur) < 0.0005) cur = p; else schedule();
      want = Math.round(cur * (N - 1));
      if (want !== drawn) draw(want);
      // DOM-линия света: рождается вместе с отрендеренной, затем растворяется
      const lineIn = sm((cur - 0.05) / 0.08), lineOut = 1 - sm((cur - 0.17) / 0.06);
      line.style.opacity = (lineIn * lineOut * 0.9).toFixed(3);
      line.style.transform = `translateX(-50%) scaleX(${(0.15 + 0.85 * lineIn).toFixed(3)})`;
      prog.style.transform = `scaleY(${cur.toFixed(4)})`;
      // планы текста: вход/выход с параллаксом (текст движется быстрее кадра)
      const exit = Math.min(0, r.bottom - innerHeight); // после фильма планы уезжают вместе со сценой
      for (const B of beats) {
        const span = B.b - B.a, fin = Math.min(0.05, span * 0.35);
        const o = sm((cur - B.a) / fin) * (1 - sm((cur - (B.b - fin)) / fin));
        const local = clamp((cur - B.a) / span);
        const dy = (0.5 - local) * 70 + exit;
        const centered = B.pos === 'center';
        B.el.style.opacity = o.toFixed(3);
        B.el.style.transform = centered ? `translateY(calc(-50% + ${dy.toFixed(1)}px))` : `translateY(${dy.toFixed(1)}px)`;
        B.el.classList.toggle('is-live', o > 0.01);
      }
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    pickSet();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', () => { pickSet(); drawn = -1; schedule(); });
    if (document.readyState === 'complete') loadAll(); else addEventListener('load', loadAll, { once: true });
    schedule();
  }

  /* ---------- конфигуратор 3×3 ---------- */
  const MAT = { brass: ['Латунь', 'латунь'], graphite: ['Графит', 'графит'], ceramic: ['Белая керамика', 'белая керамика'] };
  const MODE = { warm: 'тёплый свет', cold: 'холодный свет', night: 'ночник' };
  const state = { mat: 'brass', mode: 'warm', qty: 1 };
  const PRICE = 89900; // цена примера, вымышленная
  const seen = new Set(['brass-warm']);
  const stack = document.querySelector('.config-stack');
  const imgs = {};
  if (stack) {
    const first = stack.querySelector('img');
    imgs[first.dataset.key] = first;
  }
  function img(key) {
    if (imgs[key]) return imgs[key];
    const im = new Image(); im.className = 'cfg-img'; im.dataset.key = key; im.width = 900; im.height = 1125;
    im.alt = `ЛУМА: ${MAT[key.split('-')[0]][1]}, ${MODE[key.split('-')[1]]}`; im.decoding = 'async';
    im.src = `img/still-${key}.webp`; stack.appendChild(im); imgs[key] = im; return im;
  }
  function preloadConfig() { for (const m in MAT) for (const l in MODE) img(`${m}-${l}`); }
  if (stack && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { preloadConfig(); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(stack);
  }
  function show() {
    const key = `${state.mat}-${state.mode}`, im = img(key);
    const on = () => { for (const k in imgs) imgs[k].classList.toggle('is-on', k === key); };
    if (im.complete && im.naturalWidth) on(); else im.addEventListener('load', on, { once: true });
    document.querySelector('[data-cap-mat]').textContent = MAT[state.mat][0];
    document.querySelector('[data-cap-mode]').textContent = MODE[state.mode];
    document.querySelector('[data-order-mat]').textContent = MAT[state.mat][1];
    seen.add(key);
    const cn = document.querySelector('[data-combo]');
    if (cn) { const ks = Object.keys(MAT).flatMap(m => Object.keys(MODE).map(l => `${m}-${l}`)); cn.textContent = ks.indexOf(key) + 1; document.querySelector('[data-seen]').textContent = seen.size;
      document.querySelectorAll('.combo-map i').forEach((x, n) => { x.classList.toggle('on', ks[n] === key); x.classList.toggle('seen', seen.has(ks[n])); }); }
    if (stack && !matchMedia('(prefers-reduced-motion: reduce)').matches) { stack.classList.remove('flick'); void stack.offsetWidth; stack.classList.add('flick'); }
  }
  function pressGroup(group, val) {
    document.querySelectorAll(`[data-group="${group}"] .opt`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
  }
  document.querySelectorAll('.seg').forEach(fs => {
    fs.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b) return;
      const g = fs.dataset.group, v = b.dataset.val;
      if (g === 'mat' || g === 'sheet-mat') { state.mat = v; pressGroup('mat', v); pressGroup('sheet-mat', v); }
      if (g === 'mode') { state.mode = v; pressGroup('mode', v); }
      show();
    });
  });

  /* ---------- демо-лист заказа ---------- */
  const sheet = document.getElementById('sheet');
  const form = document.getElementById('sheet-form'), done = document.getElementById('sheet-done');
  const qv = document.getElementById('qty-v'), sum = document.getElementById('sum');
  const rub = n => n.toLocaleString('ru-RU').replace(/ |\s/g, ' ') + ' ₸';
  let lastFocus = null;
  function renderQty() {
    qv.textContent = state.qty; sum.textContent = rub(PRICE * state.qty);
    sheet.querySelector('[data-q="-1"]').disabled = state.qty <= 1;
    sheet.querySelector('[data-q="1"]').disabled = state.qty >= 5;
  }
  function open() {
    lastFocus = document.activeElement; form.hidden = false; done.hidden = true;
    pressGroup('sheet-mat', state.mat); renderQty();
    sheet.hidden = false; document.body.style.overflow = 'hidden';
    sheet.querySelector('.sheet-x').focus();
  }
  function close() {
    sheet.hidden = true; document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('order-open').addEventListener('click', open);
  sheet.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) close();
    const q = e.target.closest('[data-q]'); if (q) { state.qty = Math.min(5, Math.max(1, state.qty + +q.dataset.q)); renderQty(); }
  });
  document.getElementById('sheet-go').addEventListener('click', () => {
    const id = 'ЛУМА-Д' + (100 + Math.floor(Math.random() * 900));
    document.getElementById('done-text').innerHTML = (window.DemoKit ? DemoKit.card('Демо-заказ ' + id, [['Лампа', 'ЛУМА, ' + MAT[state.mat][1]], ['Режим при показе', MODE[state.mode]], ['Количество', String(state.qty)], ['Итого, пример', rub(PRICE * state.qty)]], 'Заказ не создан, деньги не списаны, данные никуда не отправлены.') : '')
      + '<span class="conf">Подтверждение покупателю (демо): «Заказ принят, менеджер уточнит доставку». На настоящем сайте здесь будет письмо или сообщение.</span>';
    window.DemoKit && DemoKit.notify('Новый заказ — владельцу (демо)', 'ЛУМА: ' + MAT[state.mat][1] + ' × ' + state.qty);
    form.hidden = true; done.hidden = false; done.focus();
  });
  addEventListener('keydown', e => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // простая ловушка фокуса
      const f = Array.from(sheet.querySelectorAll('button:not([disabled]), [tabindex="0"]')).filter(x => x.offsetParent);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  window.DemoKit && DemoKit.init({
    brand: 'ЛУМА', accent: '#ffb43a', ink: '#2a1a00',
    greet: 'Здравствуйте! Это чат ЛУМА. Подскажу по материалам и свету.',
    quick: [
      { q: 'Какой свет выбрать?', keys: ['свет', 'режим', 'тёпл', 'тепл', 'холод', 'ночник'], a: 'Тёплый — для вечера и отдыха, холодный — для работы за столом, ночник — мягкая подсветка. В конфигураторе можно увидеть все девять сочетаний.' },
      { q: 'Чем отличаются материалы?', keys: ['материал', 'латун', 'графит', 'керамик'], a: 'Латунь — тёплый блеск, графит — матовый тёмный корпус, белая керамика — светлая и мягкая.' },
      { q: 'Как оформить заказ?', keys: ['оформ', 'купить', 'доставк'], a: 'Нажмите «Заказать» внизу страницы: выберите цвет корпуса и количество. Это демо — деньги не списываются.' }
    ],
    leadLabel: 'Нужна консультация',
    serviceAsk: 'Какая лампа вам интересна?',
    services: ['Латунь', 'Графит', 'Белая керамика']
  });

  /* возврат ровно на экран проекта в разделе (без JS ссылка ведёт на раздел целиком) */
  document.querySelectorAll('a[href="../../index.html#sites"]').forEach((a) => a.setAttribute('href', '../../index.html#sites/4'));
})();
