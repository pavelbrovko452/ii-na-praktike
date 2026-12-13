/* ОСЬ — демо-концепт. Плёнка сборки по прокрутке, этапы производства, демо-форма. Без библиотек. */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const pad = i => String(i).padStart(2, '0');
  const DPR = Math.min(2, window.devicePixelRatio || 1);

  /* ---------- последовательности кадров ---------- */
  function Seq(base, n) {
    const imgs = new Array(n), ok = new Array(n).fill(false); let started = false;
    const loadOne = i => new Promise(res => { if (imgs[i]) return res(); const im = new Image(); im.decoding = 'async'; im.onload = () => { ok[i] = true; res(); }; im.onerror = () => res(); im.src = `${base}/${pad(i)}.webp`; imgs[i] = im; });
    return {
      n,
      start() {
        if (started) return; started = true;
        // порядок: края, середина, затем всё плотнее — плёнка «проявляется» сразу целиком
        const order = [], seen = new Set(); const push = i => { if (!seen.has(i)) { seen.add(i); order.push(i); } };
        push(0); push(n - 1); for (let step = 16; step >= 1; step >>= 1) for (let i = 0; i < n; i += step) push(i);
        let k = 0; const next = () => { if (k >= order.length) return; const i = order[k++]; loadOne(i).then(next); };
        for (let j = 0; j < 4; j++) next();
      },
      get(i) { // ближайший загруженный кадр
        for (let d = 0; d < n; d++) { if (ok[i - d]) return imgs[i - d]; if (ok[i + d]) return imgs[i + d]; }
        return null;
      }
    };
  }
  function drawCover(cv, img) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const W = Math.round(w * DPR), H = Math.round(h * DPR);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return { s: s / DPR, ox: (w - dw / DPR) / 2, oy: (h - dh / DPR) / 2, fw: img.naturalWidth, fh: img.naturalHeight };
  }

  /* ---------- герой ---------- */
  const film = $('#film'), stage = $('.film__stage', film), cv = $('#filmCanvas');
  const isDesk = () => innerWidth >= 1024;
  const seqs = { m: Seq('media/film-m', 72), d: Seq('media/film-d', 72) };
  const heroTop = $('#heroTop'), heroLead = $('#heroLead'), heroHint = $('#heroHint'), heroEnd = $('#heroEnd');
  const say1 = $('#say1'), say2 = $('#say2'), gauge = $('#gauge'), tagsBox = $('#tags');
  const NAMES = ['Винты', 'Крышка', 'Подшипник', 'Коронное колесо', 'Солнечная шестерня', 'Сателлиты', 'Водило и выходной вал', 'Корпус'];
  const tags = NAMES.map(t => { const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<b></b><span></span>'; el.lastChild.textContent = t; tagsBox.appendChild(el); return el; });
  let lastFrame = -1, lastSet = '';

  function hero() {
    const r = film.getBoundingClientRect(), vh = innerHeight;
    const p = clamp(-r.top / (r.height - vh));
    if (r.bottom < 0 || r.top > vh) return;
    const set = isDesk() ? 'd' : 'm', seq = seqs[set];
    const fi = Math.round(p * 71);
    let geo = null;
    if (fi !== lastFrame || set !== lastSet || hero.force) {
      const img = seq.get(fi);
      if (img) { geo = drawCover(cv, img); cv.classList.add('on'); hero.geo = geo; lastFrame = fi; lastSet = set; hero.force = false; }
    }
    geo = hero.geo;
    // текстовые планы
    const a = 1 - sm(0.05, 0.15, p);
    heroTop.style.opacity = a; heroTop.style.translate = `0 ${-40 * (1 - a)}px`;
    heroLead.style.opacity = a; heroHint.style.opacity = a;
    const s1 = sm(0.28, 0.34, p) * (1 - sm(0.5, 0.56, p)), s2 = sm(0.6, 0.66, p) * (1 - sm(0.8, 0.86, p));
    say1.style.opacity = s1; say1.style.translate = `0 ${24 * (1 - sm(0.28, 0.36, p))}px`;
    say2.style.opacity = s2; say2.style.translate = `0 ${24 * (1 - sm(0.6, 0.68, p))}px`;
    const e = sm(0.88, 0.96, p); heroEnd.style.opacity = e; heroEnd.style.display = e > 0.02 ? 'flex' : 'none';
    heroLead.style.display = heroHint.style.display = e > 0.02 ? 'none' : '';
    gauge.style.setProperty('--g', (p * 100).toFixed(1) + '%');
    // выноски деталей — привязаны к экранным координатам деталей в кадре
    const T = window.OS_TAGS && window.OS_TAGS[set];
    const ta = sm(0.035, 0.08, p) * (1 - sm(0.24, 0.32, p));
    if (!T || !geo || ta <= 0.001 || fi >= T.length) { tags.forEach(t => t.style.opacity = 0); return; }
    const W = stage.clientWidth, f = T[fi], used = [];
    f.forEach(([cx, cy, ex], i) => {
      const el = tags[i], X = x => geo.ox + x * geo.fw * geo.s, Y = y => geo.oy + y * geo.fh * geo.s;
      const xc = X(cx), xe = X(ex), y = Y(cy), rr = xe - xc, lead = set === 'd' ? 46 : 18;
      const tw = el.lastChild.offsetWidth || 120;
      let side = i % 2 ? -1 : 1;
      const fits = s => s > 0 ? xe + lead + tw < W - 8 : xc - rr - lead - tw > 8;
      if (!fits(side)) side = -side;
      if (!fits(side) || used.some(u => Math.abs(u - y) < 24)) { el.style.opacity = 0; return; }
      used.push(y);
      const x0 = side > 0 ? xe : xc - rr;
      el.style.flexDirection = side > 0 ? 'row' : 'row-reverse';
      el.firstChild.style.width = lead + 'px'; el.firstChild.style.margin = side > 0 ? '0 8px 0 0' : '0 0 0 8px';
      el.firstChild.style.transformOrigin = side > 0 ? 'left' : 'right';
      el.style.transform = `translate(${side > 0 ? x0 : x0 - lead - 8 - tw}px, ${y - 12}px)`;
      el.style.opacity = ta;
    });
  }

  /* ---------- этапы ---------- */
  const sts = $$('.st');
  const rail = $$('#rail a');
  const stSeq = { mill: Seq('media/mill', 36), cut: Seq('media/cut', 36) };
  const fx = {
    wipe(el, q) { const w = 100 - 100 * sm(0.12, 0.8, q); $('.wipe', el).style.setProperty('--w', w + '%'); $('.wipe-edge', el).style.setProperty('--w', w + '%'); $('.wipe-edge', el).style.opacity = w > 0.5 && w < 99.5 ? 1 : 0; },
    zoom(el, q) { el.style.setProperty('--z', (1.22 - 0.22 * q).toFixed(4)); el.style.setProperty('--x', (8 - 46 * q).toFixed(2) + '%'); },
    seq(el, q) {
      const s = stSeq[el.dataset.seq], c = $('canvas', el), i = Math.round(clamp(q * 1.15 - 0.05) * 35);
      if (el._i === i && c.classList.contains('on')) return;
      const img = s.get(i); if (img) { drawCover(c, img); c.classList.add('on'); el._i = i; }
      const t = $('.turn', el); if (t) t.style.setProperty('--r', (-583 * q).toFixed(1) + 'deg');
    },
    probe(el, q) { el.style.setProperty('--s', (8 + 80 * q).toFixed(2) + '%'); $$('.pt', el).forEach((p, k) => p.classList.toggle('on', q > 0.12 + k * 0.17)); }
  };
  function stages() {
    const vh = innerHeight; let active = -1;
    sts.forEach((el, k) => {
      const r = el.getBoundingClientRect(), inner = $('.st__in', el);
      const top = parseFloat(getComputedStyle(inner).top) || 0, h = inner.offsetHeight;
      const q = clamp((top - r.top) / Math.max(1, r.height - h));
      if (r.top < vh * 0.55 && r.bottom > vh * 0.45) active = k;
      if (rail[k]) rail[k].style.setProperty('--p', (q * 100).toFixed(1) + '%');
      if (r.bottom < -50 || r.top > vh + 50) return;
      fx[el.dataset.fx] && fx[el.dataset.fx](el, q);
    });
    rail.forEach((a, k) => { a.classList.toggle('on', k === active); if (k === active) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  }

  /* ---------- цикл ---------- */
  let queued = false;
  const tick = () => { queued = false; hero(); stages(); };
  const req = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };

  if (!RM) {
    // кадры плёнки: первый — сразу, остальные — после загрузки страницы
    const s0 = seqs[isDesk() ? 'd' : 'm'];
    const boot = () => { s0.start(); const poll = setInterval(() => { hero.force = true; req(); }, 250); setTimeout(() => clearInterval(poll), 12000); };
    if (document.readyState === 'complete') boot(); else addEventListener('load', boot, { once: true });
    // последовательности этапов — когда раздел близко
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { stSeq[e.target.dataset.seq].start(); const t = setInterval(() => { e.target._i = -1; req(); }, 300); setTimeout(() => clearInterval(t), 8000); io.unobserve(e.target); } }), { rootMargin: '120% 0px' });
    $$('.st[data-seq]').forEach(el => io.observe(el));
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', () => { hero.force = true; if (isDesk()) seqs.d.start(); else seqs.m.start(); req(); });
    req();
  } else {
    $$('.st canvas, #filmCanvas').forEach(c => c.remove());
  }

  /* появление текста */
  if ('IntersectionObserver' in window && !RM) {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: 0.15 });
    $$('.rv').forEach(el => ro.observe(el));
  } else $$('.rv').forEach(el => el.classList.add('in'));

  /* ---------- демо-форма: ничего не отправляет ---------- */
  const form = $('#reqForm'), file = $('#file'), drop = $('#drop'), done = $('#done');
  file.addEventListener('change', () => {
    const f = file.files && file.files[0];
    $('#dropT').textContent = f ? f.name : 'Чертёж или эскиз';
    $('#dropS').textContent = f ? 'Файл выбран. В демо он никуда не загружается.' : 'PDF, DWG, STEP, фото — нажмите или перетащите файл';
  });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, () => drop.classList.add('over')));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
  /* ---------- конфигуратор: сборка + расчёт (цены примера) ---------- */
  const PR = { part: [18000, 'Деталь'], unit: [64000, 'Узел 3–5 деталей'], gear: [145000, 'Редуктор под ключ'] };
  const MF = { al: [1, 'алюминий'], st: [1.25, 'сталь'], br: [1.6, 'бронза'] };
  const CV = { none: [0, 'без покрытия'], anod: [0.12, 'анодирование'], ox: [0.08, 'оксидирование'] };
  const FR = { part: 0, unit: 40, gear: 71 };
  const TINT = { al: 'brightness(1.12) saturate(.6)', st: 'none', br: 'sepia(.55) saturate(1.5) hue-rotate(-12deg) brightness(1.05)' };
  const cs = { kind: 'gear', mat: 'st', cov: 'none', qty: 10 };
  const money = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0|,/g, ' ') + ' ₸';
  const disc = q => q >= 200 ? .25 : q >= 50 ? .18 : q >= 10 ? .1 : 0;
  const QS = [1, 5, 10, 25, 50, 100, 200, 500];
  const cimg = $('#calcImg'), rng = $('#calcRange'), ctag = $('#calcTag');
  const frames = []; let fAnim = 0;
  const fsrc = i => `media/film-m/${pad(i)}.webp`;
  function preload() { if (frames.length) return; for (let i = 0; i < 72; i += 3) { const im = new Image(); im.src = fsrc(i); frames.push(im); } }
  function showFrame(i) { i = Math.round(i); cimg.src = fsrc(i); rng.value = i; ctag.textContent = i > 64 ? 'собрано' : i < 8 ? 'разнесено' : 'сборка…'; cimg.alt = i > 64 ? 'Редуктор ОСЬ в сборке' : 'Детали редуктора ОСЬ собираются'; }
  function animateTo(to) {
    cancelAnimationFrame(fAnim); const from = +rng.value;
    if (RM) return showFrame(to);
    const t0 = performance.now(), dur = 300 + Math.abs(to - from) * 18;
    const st = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); showFrame(from + (to - from) * e); if (k < 1) fAnim = requestAnimationFrame(st); };
    fAnim = requestAnimationFrame(st);
  }
  function calc() {
    const unit = PR[cs.kind][0] * MF[cs.mat][0] * (1 + CV[cs.cov][0]), d = disc(cs.qty), tot = unit * cs.qty * (1 - d);
    $('#sUnit').textContent = money(unit); $('#sDisc').textContent = d ? `−${d * 100}%` : 'нет'; $('#sTot').textContent = money(tot); $('#qtyV').textContent = cs.qty;
    cimg.style.filter = TINT[cs.mat];
    cs.total = tot; cs.text = `${PR[cs.kind][1]}, ${MF[cs.mat][1]}, ${CV[cs.cov][1]}, ${cs.qty} шт. — ${money(tot)}`;
  }
  $$('.opts').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    $$('button', g).forEach(x => x.setAttribute('aria-pressed', String(x === b))); cs[g.dataset.g] = b.dataset.v;
    if (g.dataset.g === 'kind') { preload(); animateTo(FR[cs.kind]); }
    calc();
  }));
  $$('.qty button').forEach(b => b.addEventListener('click', () => { const k = QS.indexOf(cs.qty); cs.qty = QS[Math.max(0, Math.min(QS.length - 1, k + +b.dataset.q))]; calc(); }));
  rng.addEventListener('input', () => { cancelAnimationFrame(fAnim); preload(); showFrame(+rng.value); });
  if ('IntersectionObserver' in window && !RM) {
    const co = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { preload(); co.disconnect(); setTimeout(() => { showFrame(0); setTimeout(() => animateTo(FR[cs.kind]), 500); }, 250); } }), { threshold: .35 });
    co.observe($('.calc__view'));
  }
  calc();
  const pickT = $('#pickT');
  $('#toReq').addEventListener('click', () => { pickT.textContent = cs.text; $('#pick').classList.add('on'); });

  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const nm = $('#nm'), ct = $('#ct'); [nm, ct].forEach(x => x.removeAttribute('aria-invalid'));
    if (!nm.value.trim() || !ct.value.trim()) {
      const bad = !nm.value.trim() ? nm : ct; bad.setAttribute('aria-invalid', 'true');
      done.innerHTML = `<b>Заполните поле «${bad === nm ? 'Имя' : 'Телефон или мессенджер'}».</b>`; done.classList.add('on'); return;
    }
    const id = 'ОСЬ-Д' + (100 + Math.floor(Math.random() * 900));
    const f = file.files && file.files[0];
    const rows = [['Расчёт', $('#pick').classList.contains('on') ? cs.text : 'без конфигуратора'], ['Файл', f ? f.name : 'не приложен'], ['Имя', nm.value.trim()], ['Контакт', ct.value.trim()]];
    done.innerHTML = (window.DemoKit ? DemoKit.card('Заявка ' + id, rows, 'Демо: заявка не отправлена, файл не загружен, данные не сохранены.') : '')
      + `<p class="conf"><b>Подтверждение клиенту (демо):</b> «${window.DemoKit ? DemoKit.esc(nm.value.trim()) : ''}, заявка ${id} принята — инженер посмотрит чертёж и вернётся с вопросами и расчётом».</p>`;
    done.classList.add('on');
    window.DemoKit && DemoKit.notify('Новая заявка — владельцу (демо)', `ОСЬ: ${id}, ${nm.value.trim()}`);
    form.reset(); file.dispatchEvent(new Event('change'));
  });

  /* ---------- демо-чат ---------- */
  window.DemoKit && DemoKit.init({
    brand: 'ОСЬ', accent: '#ff5a1a', ink: '#170a03',
    greet: 'Здравствуйте! Это чат сайта ОСЬ. Подскажу по заказу деталей и узлов.',
    quick: [
      { q: 'Работаете по моему чертежу?', keys: ['чертёж', 'чертеж', 'эскиз', 'dwg', 'step'], a: 'Да. Пришлите чертёж, эскиз или фото образца — инженер разберёт узел на детали и вернётся с вопросами и расчётом.' },
      { q: 'Какие материалы?', keys: ['материал', 'сталь', 'алюмин', 'бронз'], a: 'Сталь, алюминий и бронза. Материал подбираем под нагрузку и среду, где будет работать деталь.' },
      { q: 'Можно одну деталь?', keys: ['одну', 'штук', 'партия', 'сколько'], a: 'Да, от одной детали. В конфигураторе на сайте видно, как меняется расчёт для партии — цены там примерные.' }
    ],
    serviceAsk: 'Какая работа нужна?',
    services: ['Токарная обработка', 'Фрезерная обработка', 'Сборка узла под ключ']
  });

  /* возврат ровно на экран проекта в разделе (без JS ссылка ведёт на раздел целиком) */
  document.querySelectorAll('a[href="../../index.html#sites"]').forEach((a) => a.setAttribute('href', '../../index.html#sites/2'));
})();
