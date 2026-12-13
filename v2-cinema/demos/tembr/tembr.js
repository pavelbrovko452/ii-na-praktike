/* ТЕМБР — демо-магазин (вымышленный бренд). Без библиотек и внешних запросов.
   Скролл-фильм из 90 кадров собственного 3D-рендера, каталог, карточка товара, корзина (localStorage),
   тестовое оформление. Ничего не отправляется и не списывается. */
(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₸';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- каталог (вымышленные товары, цены — демо) ---------- */
  const P = {
    hp: { id: 'hp', name: 'Тембр Н1', kind: 'Полноразмерные наушники', price: 189900,
      desc: 'Закрытые накладные чашки на поворотных вилках, алюминиевое оголовье с тканевой подушкой. Чашки разворачиваются плашмя — так наушники занимают меньше места в сумке.',
      notes: ['Анодированный алюминий и полированная фаска', 'Трикотажная панель чашки и мягкие амбушюры', 'Три цвета корпуса — изображения меняются вместе с выбором'],
      colors: [['graphite', 'Графит', '#4b4d52'], ['sand', 'Песок', '#cbb796'], ['glacier', 'Ледник', '#9db0bf']],
      angles: ['Три четверти', 'Сзади, амбушюры', 'Чашка крупно'] },
    eb: { id: 'eb', name: 'Тембр Капли', kind: 'Беспроводные вкладыши с кейсом', price: 79900,
      desc: 'Компактные вкладыши с алюминиевой крышкой и силиконовыми насадками. Кейс с откидной крышкой держит оба наушника в отдельных гнёздах.',
      notes: ['Металлический диск на внешней стороне', 'Кейс со световым индикатором', 'Два цвета: графит и мел'],
      colors: [['graphite', 'Графит', '#26272a'], ['chalk', 'Мел', '#ecebe6']],
      angles: ['В открытом кейсе', 'Рядом с кейсом', 'Вкладыш крупно'] },
    sp: { id: 'sp', name: 'Тембр Тон', kind: 'Компактная колонка', price: 64900,
      desc: 'Небольшая колонка в тканевой оболочке с алюминиевыми крышками. Управление — на верхней панели, тканевая петля — чтобы переносить.',
      notes: ['Тканевая решётка по всему корпусу', 'Кнопки и световое кольцо сверху', 'Два цвета: графит и терракота'],
      colors: [['graphite', 'Графит', '#2f3135'], ['terracotta', 'Терракота', '#b0604a']],
      angles: ['Три четверти', 'Сверху', 'Кромка крупно'] },
    st: { id: 'st', name: 'Тембр Опора', kind: 'Подставка для наушников', price: 24900,
      desc: 'Алюминиевая стойка с тяжёлым основанием и мягкой накладкой на дуге — чтобы оголовье не царапалось.',
      notes: ['Основание с нескользящей подложкой', 'Мягкая накладка на дуге', 'Подходит под форму Тембр Н1'],
      colors: [['alu', 'Алюминий', '#c4c6c9']],
      angles: ['Три четверти', 'С наушниками', 'Дуга крупно'] },
  };
  const ORDER = ['hp', 'eb', 'sp', 'st'];
  const SHIP = [
    { id: 'pickup', name: 'Самовывоз', note: 'Демо-вариант, адреса нет', cost: 0 },
    { id: 'courier', name: 'Курьер по городу', note: 'Демо-тариф', cost: 2000 },
    { id: 'post', name: 'Доставка по стране', note: 'Демо-тариф', cost: 4500 },
  ];
  const img = (id, c, a, w = 800) => `img/${id}-${c}-${a}-${w}.webp`;
  const colorOf = (p, c) => p.colors.find(x => x[0] === c) || p.colors[0];

  /* ---------- хранилище ---------- */
  const KEY = 'tembr-cart-v1', CKEY = 'tembr-checkout-v1';
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим — корзина живёт до перезагрузки */ } };
  let cart = load(KEY, []).filter(l => l && P[l.id] && colorOf(P[l.id], l.c)[0] === l.c && l.q > 0).map(l => ({ id: l.id, c: l.c, q: Math.min(9, Math.max(1, l.q | 0)) }));
  let co = load(CKEY, { name: '', ship: 'pickup' });
  const count = () => cart.reduce((s, l) => s + l.q, 0);
  const subtotal = () => cart.reduce((s, l) => s + P[l.id].price * l.q, 0);
  function setCart(next) { cart = next; save(KEY, cart); paintCount(); }
  function add(id, c, q) {
    const i = cart.findIndex(l => l.id === id && l.c === c);
    const next = cart.map(l => ({ ...l }));
    if (i >= 0) next[i].q = Math.min(9, next[i].q + q); else next.push({ id, c, q });
    setCart(next);
  }
  function paintCount() {
    const n = count(), b = $('[data-cartbtn]'), el = $('[data-cartcount]');
    el.textContent = n; el.toggleAttribute('data-zero', n === 0);
    b.setAttribute('aria-label', `Корзина, товаров: ${n}`);
  }
  function ping() {
    const b = $('[data-cartbtn]'); b.classList.remove('is-ping'); void b.offsetWidth; b.classList.add('is-ping');
  }
  let toastT;
  function toast(msg) { const t = $('[data-toast]'); t.textContent = msg; t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 2400); }

  /* ---------- цены на странице ---------- */
  $$('[data-price]').forEach(el => { el.textContent = fmt(P[el.dataset.price].price); });

  /* ---------- каталог ---------- */
  function renderGrid() {
    const g = $('[data-grid]');
    g.innerHTML = ORDER.map(id => {
      const p = P[id], c = p.colors[0][0];
      return `<li class="card" data-card="${id}">
        <a class="card__link" href="#/p/${id}">
          <span class="card__img">
            <img src="${img(id, c, 0, 480)}" srcset="${img(id, c, 0, 480)} 480w, ${img(id, c, 0)} 800w" sizes="(min-width:1180px) 25vw, (min-width:640px) 46vw, 92vw" alt="${esc(p.name)}, ${esc(p.colors[0][1].toLowerCase())}" width="800" height="800" loading="lazy">
            <img src="${img(id, c, 1, 480)}" srcset="${img(id, c, 1, 480)} 480w, ${img(id, c, 1)} 800w" sizes="(min-width:1180px) 25vw, (min-width:640px) 46vw, 92vw" alt="" width="800" height="800" loading="lazy">
          </span>
          <span class="card__body">
            <span class="card__name">${esc(p.name)}</span>
            <span class="card__kind">${esc(p.kind)}</span>
            <span class="card__row"><span class="card__price">${fmt(p.price)}<small>демо</small></span>
              <span class="card__dots" aria-label="Цвета: ${esc(p.colors.map(x => x[1]).join(', '))}">${p.colors.map(x => `<i class="dot" style="background:${x[2]}"></i>`).join('')}</span></span>
          </span>
        </a>
        <button class="card__flip" type="button" aria-label="Второй ракурс: ${esc(p.name)}" aria-pressed="false" data-flip>↻</button>
      </li>`;
    }).join('');
    $$('[data-flip]', g).forEach(b => b.addEventListener('click', () => {
      const card = b.closest('.card'), on = !card.classList.contains('is-alt');
      card.classList.toggle('is-alt', on); b.setAttribute('aria-pressed', String(on));
    }));
  }

  /* ---------- скролл-фильм ---------- */
  const film = $('#film');
  const N = 90;
  let frames = [], set = '', canvas, ctx2d, lastDrawn = -1, target = 0, shown = 0, raf = 0, filmOn = false;
  function filmStatic(on) {
    film.classList.toggle('film--static', on);
    doc.classList.toggle('js-film', !on);
  }
  function pickSet() { return innerWidth / innerHeight >= 1 ? 'd' : 'm'; }
  function loadFrames() {
    set = pickSet(); frames = new Array(N);
    const order = [];
    for (const step of [15, 5, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i);
    if (!order.includes(N - 1)) order.splice(1, 0, N - 1);
    let k = 0, active = 0;
    const next = () => {
      while (active < 6 && k < order.length) {
        const i = order[k++], im = new Image(); active++;
        im.decoding = 'async';
        im.onload = () => { frames[i] = im; active--; if (Math.abs(i - Math.round(shown)) < 8) draw(true); next(); };
        im.onerror = () => { active--; next(); };
        im.src = `seq/${set}/f${String(i).padStart(3, '0')}.webp`;
      }
    };
    next();
  }
  function nearest(i) {
    for (let d = 0; d < N; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
    return -1;
  }
  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    lastDrawn = -1; draw(true);
  }
  function draw(force) {
    if (!ctx2d) return;
    const i = nearest(Math.round(shown));
    if (i < 0 || (!force && i === lastDrawn)) return;
    const im = frames[i], cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx2d.fillStyle = '#020202'; ctx2d.fillRect(0, 0, cw, ch);
    ctx2d.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    lastDrawn = i;
  }
  const beats = $$('[data-beat]', film), word = $('.film__word', film), rail = $('.film__rail i', film);
  // окна появления реплик (доля прокрутки фильма)
  const WIN = [[-1, 0, 0.1, 0.17], [0.2, 0.26, 0.38, 0.44], [0.47, 0.52, 0.64, 0.69], [0.72, 0.76, 0.84, 0.88], [0.9, 0.95, 2, 2]];
  function progress() {
    const r = film.getBoundingClientRect(), span = film.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -r.top / span));
  }
  function paintFilm(p) {
    beats.forEach((b, k) => {
      const [a, b1, c, d] = WIN[k];
      let o = p < a ? 0 : p < b1 ? (p - a) / (b1 - a) : p <= c ? 1 : p < d ? 1 - (p - c) / (d - c) : 0;
      if (k === 0 && p <= b1) o = 1 - Math.max(0, (p - c) / (d - c));
      const y = (1 - o) * (p < c ? 28 : -28);
      b.style.opacity = o.toFixed(3); b.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      b.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    });
    // фоновое слово движется медленнее кадра и масштабируется — отдельный план глубины
    word.style.transform = `translate3d(${(-8 * p).toFixed(2)}vw, ${(10 - 22 * p).toFixed(2)}vh, 0) scale(${(1 + 0.25 * p).toFixed(3)})`;
    word.style.opacity = (1 - Math.abs(p - 0.5) * 1.2).toFixed(3);
    rail.style.transform = `scaleX(${p.toFixed(4)})`;
  }
  function tick() {
    raf = 0;
    shown += (target - shown) * 0.22;
    if (Math.abs(target - shown) < 0.02) shown = target;
    draw(false);
    if (shown !== target) raf = requestAnimationFrame(tick);
  }
  function onScroll() {
    if (!filmOn) return;
    const p = progress();
    target = p * (N - 1);
    paintFilm(p);
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function initFilm() {
    if (reduce.matches) { filmOn = false; filmStatic(true); return; }
    filmStatic(false); filmOn = true;
    canvas = $('.film__canvas', film); ctx2d = canvas.getContext('2d', { alpha: false });
    // первый кадр — сразу, остальные — после загрузки страницы, от грубого к точному
    const first = new Image(); first.src = `seq/${pickSet()}/f000.webp`;
    first.onload = () => { frames[0] = first; draw(true); };
    frames = new Array(N);
    sizeCanvas();
    const go = () => loadFrames();
    if (document.readyState === 'complete') setTimeout(go, 50); else addEventListener('load', () => setTimeout(go, 50), { once: true });
    onScroll();
  }
  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT); rT = setTimeout(() => {
      if (!filmOn) return;
      if (pickSet() !== set && set) { loadFrames(); }
      sizeCanvas(); onScroll();
    }, 150);
  });
  addEventListener('scroll', onScroll, { passive: true });
  reduce.addEventListener?.('change', () => { initFilm(); if (!filmOn) $$('[data-beat]').forEach(b => { b.style.cssText = ''; }); });

  // плавные переходы к разделам без смены маршрута
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-scroll]'); if (!a) return;
    e.preventDefault();
    const el = document.getElementById(a.dataset.scroll);
    if (location.hash.startsWith('#/') && location.hash !== '#/') { pendingScroll = a.dataset.scroll; go('#/', true); return; }
    el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
  });
  let pendingScroll = null;

  /* ---------- маршруты и слои ---------- */
  const scrim = $('[data-scrim]'), sheet = $('[data-sheet]'), drawer = $('[data-drawer]'), flow = $('[data-flow]');
  let lastFocus = null, cur = null;
  // внутренние переходы кладут в историю метку {t:1} — тогда «закрыть» = шаг назад, а кнопка «назад» браузера ведёт по слоям
  function go(h, replace) { history[replace ? 'replaceState' : 'pushState']({ t: 1 }, '', h); route(); }
  function closeLayer() { if (history.state && history.state.t) history.back(); else go('#/', true); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#/"], [data-route]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const h = a.dataset.route || a.getAttribute('href');
    if (h !== location.hash) go(h);
  });
  function lock(on) { doc.classList.toggle('no-scroll', on); document.body.classList.toggle('no-scroll', on); }
  function hideAll() { [sheet, drawer, flow].forEach(el => { el.hidden = true; el.innerHTML = ''; }); scrim.hidden = true; }
  function show(el) {
    if (!lastFocus) lastFocus = document.activeElement;
    scrim.hidden = false; el.hidden = false; lock(true);
    const h = el.querySelector('h1, h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  scrim.addEventListener('click', closeLayer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !scrim.hidden) closeLayer(); });

  function route() {
    const h = location.hash;
    if (h === cur) return; cur = h;
    hideAll();
    let m;
    if ((m = h.match(/^#\/p\/(\w+)(?:\/(\w+))?$/)) && P[m[1]]) productPage(P[m[1]], m[2]);
    else if (h === '#/cart') cartDrawer();
    else if (h === '#/checkout') checkout();
    else if (h === '#/done') done();
    else {
      lock(false);
      if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
      lastFocus = null;
      if (pendingScroll) { const id = pendingScroll; pendingScroll = null; requestAnimationFrame(() => document.getElementById(id).scrollIntoView({ behavior: 'auto' })); }
    }
  }
  addEventListener('popstate', route);
  addEventListener('hashchange', route);

  /* ---------- карточка товара ---------- */
  function productPage(p, cParam) {
    let c = colorOf(p, cParam)[0], q = 1, ang = 0;
    sheet.innerHTML = `
      <div class="layer-top"><p>${esc(p.kind)}</p><button class="x" type="button" data-close aria-label="Закрыть карточку">×</button></div>
      <div class="pp">
        <div class="gal">
          <div class="gal__track" data-track tabindex="0" aria-label="Ракурсы товара, листайте">${[0, 1, 2].map(a => `<img data-a="${a}" width="800" height="800" alt="">`).join('')}</div>
          <div class="gal__thumbs" role="group" aria-label="Ракурсы">${[0, 1, 2].map(a => `<button type="button" data-thumb="${a}" aria-label="${esc(p.angles[a])}"><img alt="" width="64" height="64"></button>`).join('')}</div>
        </div>
        <div class="pp__info">
          <h2 class="pp__name" id="sheet-h">${esc(p.name)}</h2>
          <p class="pp__price">${fmt(p.price)}<small>демо-цена</small></p>
          <p class="pp__desc">${esc(p.desc)}</p>
          <fieldset class="fs"><legend>Цвет: <span data-cname></span></legend>
            <div class="swatches">${p.colors.map(([id, n, hex]) => `<span class="sw"><input type="radio" name="color" id="c-${id}" value="${id}"${id === c ? ' checked' : ''}><label for="c-${id}"><i style="background:${hex}"></i>${esc(n)}</label></span>`).join('')}</div>
          </fieldset>
          <fieldset class="fs"><legend>Количество</legend>
            <div class="qty"><button type="button" data-q="-1" aria-label="Меньше">−</button><output data-qv aria-live="polite">1</output><button type="button" data-q="1" aria-label="Больше">+</button></div>
          </fieldset>
          <ul class="pp__notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
          <p class="pp__fine">Вымышленный товар: технические характеристики не приводятся, изображения — 3D-рендер.</p>
          <div class="pp__buy"><button class="btn btn--dark" type="button" data-add>В корзину — <span data-sum></span></button></div>
        </div>
      </div>`;
    const track = $('[data-track]', sheet);
    function paint() {
      const cn = colorOf(p, c);
      $('[data-cname]', sheet).textContent = cn[1];
      $$('[data-a]', track).forEach(im => { const a = +im.dataset.a; im.src = img(p.id, c, a); im.alt = `${p.name}, ${cn[1].toLowerCase()} — ${p.angles[a].toLowerCase()}`; });
      $$('[data-thumb] img', sheet).forEach((im, a) => { im.src = img(p.id, c, a, 480); });
      $('[data-qv]', sheet).textContent = q; $('[data-sum]', sheet).textContent = fmt(p.price * q);
    }
    function setAng(a, smooth = true) {
      ang = a; $$('[data-thumb]', sheet).forEach(b => b.setAttribute('aria-current', String(+b.dataset.thumb === a)));
      track.scrollTo({ left: a * track.clientWidth, behavior: smooth && !reduce.matches ? 'smooth' : 'auto' });
    }
    $$('input[name=color]', sheet).forEach(r => r.addEventListener('change', () => {
      c = r.value; paint();
      history.replaceState(history.state, '', `#/p/${p.id}/${c}`); cur = location.hash;
    }));
    $$('[data-q]', sheet).forEach(b => b.addEventListener('click', () => { q = Math.min(9, Math.max(1, q + +b.dataset.q)); paint(); }));
    $$('[data-thumb]', sheet).forEach(b => b.addEventListener('click', () => setAng(+b.dataset.thumb)));
    let sT; track.addEventListener('scroll', () => { clearTimeout(sT); sT = setTimeout(() => { const a = Math.round(track.scrollLeft / track.clientWidth); if (a !== ang) { ang = a; $$('[data-thumb]', sheet).forEach(b => b.setAttribute('aria-current', String(+b.dataset.thumb === a))); } }, 80); }, { passive: true });
    $('[data-close]', sheet).addEventListener('click', closeLayer);
    $('[data-add]', sheet).addEventListener('click', () => {
      add(p.id, c, q); ping();
      toast(`${p.name} · ${colorOf(p, c)[1].toLowerCase()} — в корзине (${count()})`);
      go('#/cart');
    });
    paint(); show(sheet); setAng(0, false);
  }

  /* ---------- корзина ---------- */
  function cartDrawer() {
    const paint = () => {
      const sub = subtotal();
      drawer.innerHTML = `
        <div class="layer-top"><h2 id="drawer-h">Корзина · ${count()}</h2><button class="x" type="button" data-close aria-label="Закрыть корзину">×</button></div>
        <div class="cart">${cart.length ? cart.map((l, i) => {
          const p = P[l.id], cn = colorOf(p, l.c);
          return `<div class="line">
            <img src="${img(l.id, l.c, 0, 480)}" alt="" width="84" height="84">
            <div><div class="line__t"><p class="line__name">${esc(p.name)}</p><button class="rm" type="button" data-rm="${i}">Убрать</button></div>
            <p class="line__var">${esc(cn[1])} · ${fmt(p.price)}</p>
            <div class="line__row"><div class="qty qty--sm"><button type="button" data-lq="${i}" data-d="-1" aria-label="Меньше: ${esc(p.name)}">−</button><output aria-live="polite">${l.q}</output><button type="button" data-lq="${i}" data-d="1" aria-label="Больше: ${esc(p.name)}">+</button></div>
            <span class="line__sum">${fmt(p.price * l.q)}</span></div></div></div>`;
        }).join('') : `<div class="empty"><p>Корзина пуста.</p><a class="btn btn--dark" href="#catalog" data-scroll="catalog">В каталог</a></div>`}</div>
        ${cart.length ? `<div class="totals">
          <div class="trow"><span>Товары</span><span>${fmt(sub)}</span></div>
          <div class="trow"><span>Доставка</span><span>выбор при оформлении</span></div>
          <div class="trow trow--big"><span>Итого <span class="demo-tag">демо</span></span><span data-total>${fmt(sub)}</span></div>
          <a class="btn btn--dark btn--block" href="#/checkout">Оформить — тестовый заказ</a>
        </div>` : ''}`;
      $('[data-close]', drawer).addEventListener('click', closeLayer);
      $$('[data-rm]', drawer).forEach(b => b.addEventListener('click', () => { setCart(cart.filter((_, i) => i !== +b.dataset.rm)); paint(); $('h2', drawer).focus(); }));
      $$('[data-lq]', drawer).forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.lq, next = cart.map(l => ({ ...l })); next[i].q = Math.min(9, Math.max(1, next[i].q + +b.dataset.d)); setCart(next); paint();
        const nb = $(`[data-lq="${i}"][data-d="${b.dataset.d}"]`, drawer); if (nb) nb.focus();
      }));
    };
    paint(); show(drawer);
  }

  /* ---------- оформление ---------- */
  function checkout() {
    if (!cart.length) { history.replaceState(history.state, '', '#/cart'); cur = location.hash; return cartDrawer(); }
    let step = 1;
    const paint = () => {
      const ship = SHIP.find(s => s.id === co.ship) || SHIP[0], sub = subtotal();
      const steps = ['Имя', 'Доставка', 'Оплата'].map((s, i) => `<li${i + 1 === step ? ' aria-current="step"' : i + 1 < step ? ' class="done"' : ''}>${i + 1}. ${s}</li>`).join('');
      let body = '';
      if (step === 1) body = `<h1 id="flow-h">Как к вам обращаться?</h1>
        <p>Это тестовое оформление: имя нигде не сохраняется, кроме вашего браузера, и никуда не отправляется. Можно написать вымышленное.</p>
        <form data-f novalidate><div class="fld"><label for="f-name">Имя</label><input type="text" id="f-name" name="name" autocomplete="off" maxlength="40" value="${esc(co.name)}" aria-describedby="f-name-err"><span class="err" id="f-name-err" role="alert"></span></div>
        <button class="btn btn--dark btn--block" type="submit">Дальше — доставка</button></form>`;
      if (step === 2) body = `<h1 id="flow-h">Доставка</h1><p>Варианты и тарифы — демонстрационные, сроки не обещаем: магазин вымышленный.</p>
        <form data-f><div class="opts" role="radiogroup" aria-label="Способ доставки">${SHIP.map(s => `<div class="opt"><input type="radio" name="ship" id="s-${s.id}" value="${s.id}"${s.id === ship.id ? ' checked' : ''}><label for="s-${s.id}"><span>${esc(s.name)}<small>${esc(s.note)}</small></span><b>${s.cost ? fmt(s.cost) : '0 ₸'}</b></label></div>`).join('')}</div>
        <div class="summary"><div class="trow"><span>Товары</span><span>${fmt(sub)}</span></div><div class="trow"><span>Доставка</span><span data-ship>${fmt(ship.cost)}</span></div><div class="trow trow--big"><span>Итого <span class="demo-tag">демо</span></span><span data-tot>${fmt(sub + ship.cost)}</span></div></div>
        <button class="btn btn--dark btn--block" type="submit">Дальше — оплата</button></form>`;
      if (step === 3) body = `<h1 id="flow-h">Оплата — демо</h1>
        <div class="paycard" aria-hidden="true"><b>ТЕМБР · ДЕМО</b><p>Демонстрационная оплата. Карта не нужна, деньги не списываются.</p></div>
        <div class="summary"><div class="trow"><span>${esc(co.name)}</span><span>${esc(ship.name)}</span></div>${cart.map(l => `<div class="trow"><span>${esc(P[l.id].name)} · ${esc(colorOf(P[l.id], l.c)[1].toLowerCase())} × ${l.q}</span><span>${fmt(P[l.id].price * l.q)}</span></div>`).join('')}
        <div class="trow"><span>Доставка</span><span>${fmt(ship.cost)}</span></div><div class="trow trow--big"><span>К оплате <span class="demo-tag">демо</span></span><span>${fmt(sub + ship.cost)}</span></div></div>
        <form data-f><button class="btn btn--acc btn--block" type="submit">Подтвердить демо-заказ</button><p class="pp__fine">Оплаты не будет: это демонстрация сценария.</p></form>`;
      flow.innerHTML = `<div class="layer-top">${step > 1 ? '<button class="back" type="button" data-prev>← Назад</button>' : '<p>Тестовое оформление</p>'}<button class="x" type="button" data-close aria-label="Закрыть оформление">×</button></div>
        <div class="flow__in"><ol class="steps">${steps}</ol>${body}</div>`;
      $('[data-close]', flow).addEventListener('click', closeLayer);
      const prev = $('[data-prev]', flow); if (prev) prev.addEventListener('click', () => { step--; paint(); focusH(); });
      $$('input[name=ship]', flow).forEach(r => r.addEventListener('change', () => {
        co.ship = r.value; save(CKEY, co); const s = SHIP.find(x => x.id === co.ship);
        $('[data-ship]', flow).textContent = fmt(s.cost); $('[data-tot]', flow).textContent = fmt(subtotal() + s.cost);
      }));
      $('[data-f]', flow).addEventListener('submit', e => {
        e.preventDefault();
        if (step === 1) {
          const v = $('#f-name', flow).value.trim();
          if (v.length < 2) { $('#f-name-err', flow).textContent = 'Введите хотя бы две буквы — можно вымышленное имя.'; $('#f-name', flow).setAttribute('aria-invalid', 'true'); $('#f-name', flow).focus(); return; }
          co.name = v; save(CKEY, co);
        }
        if (step === 3) {
          const ship = SHIP.find(s => s.id === co.ship) || SHIP[0];
          save('tembr-last-v1', { lines: cart, ship: ship.id, name: co.name, total: subtotal() + ship.cost, n: 'Д-' + String(Date.now()).slice(-5) });
          setCart([]);
          go('#/done', true); return;
        }
        step++; paint(); focusH();
      });
    };
    const focusH = () => { const h = $('#flow-h', flow); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); flow.scrollTop = 0; };
    paint(); show(flow);
  }
  function done() {
    const o = load('tembr-last-v1', null);
    flow.innerHTML = `<div class="layer-top"><p>Тестовое оформление</p><button class="x" type="button" data-close aria-label="Закрыть">×</button></div>
      <div class="flow__in done">
        <div class="done__ring" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
        <h1 id="flow-h" class="flow-h">${o ? `Спасибо, ${esc(o.name)}` : 'Демо-заказ'}</h1>
        <p class="done__msg">Демо — без списания денег, заказ никуда не отправлен.</p>
        ${o ? `<div class="summary" style="text-align:left"><div class="trow"><span>Номер (демо)</span><span>${esc(o.n)}</span></div>${o.lines.map(l => `<div class="trow"><span>${esc(P[l.id].name)} · ${esc(colorOf(P[l.id], l.c)[1].toLowerCase())} × ${l.q}</span><span>${fmt(P[l.id].price * l.q)}</span></div>`).join('')}<div class="trow trow--big"><span>Итого <span class="demo-tag">демо</span></span><span>${fmt(o.total)}</span></div></div>` : ''}
        <p>Так выглядит финал покупки в настоящем магазине. Здесь корзина просто очищена.</p>
        <a class="btn btn--dark" href="#/" data-home>Вернуться в магазин</a>
      </div>`;
    $('[data-close]', flow).addEventListener('click', e => { e.preventDefault(); go('#/', true); });
    $('[data-home]', flow).addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); go('#/', true); });
    show(flow);
  }

  /* ---------- старт ---------- */
  renderGrid(); paintCount(); initFilm(); route();
})();
