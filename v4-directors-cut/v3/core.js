/* ИИ на практике — V3 IMMERSIVE: ядро.
   Один контроллер экранов (pager) + жизненный цикл сцены enter / active / exit / dispose.
   Разделы подключаются файлами v3/<id>.js через V3.section(id, {...}).

   Почему свой pager, а не нативный scroll-snap (V2.1):
   в V2.1 горизонтальный scroll-snap-контейнер содержал вертикально прокручиваемые слайды
   и чат с программной плавной прокруткой. В WebKit (iPhone) жест, начатый внутри
   вложенного вертикального скроллера, а также программный scrollTo во время жеста
   могут «забрать» или погасить горизонтальную прокрутку — свайп на второй экран
   не срабатывает. Теперь горизонталь обрабатывает только этот контроллер
   (touch-action: pan-y у слайдов), вертикаль — браузер. Вложенных горизонтальных
   скроллеров нет. */
(() => {
'use strict';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NET = navigator.connection || {};
const LITE = RM || NET.saveData === true || /(^|-)2g$/.test(NET.effectiveType || '');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SECTIONS = {}, TITLES = {}, OPTS = {};
const MSG = {
  home: 'Здравствуйте! Хочу обсудить идею с «ИИ на практике».',
  sites: 'Здравствуйте! Хочу обсудить сайт.', shop: 'Здравствуйте! Хочу интернет-магазин.',
  bots: 'Здравствуйте! Интересует ИИ-администратор для WhatsApp или Telegram-бот.',
  video: 'Здравствуйте! Хочу обсудить ролик.', kids: 'Здравствуйте! Хочу персональную сказку или поздравление для ребёнка.',
  learn: 'Здравствуйте! Хочу записаться на первое бесплатное занятие по ИИ.'
};
const SUBS = {};

/* ===== Строители разметки ===== */
const lines = (t, i0 = 0) => t.split('|').map((s, i) => `<span class="ln" style="--i:${i0 + i}"><span>${s}</span></span>`).join('');
const film = (o) => `<figure class="film ${o.ar || 'v916'} plx" style="background-image:url(${o.poster})" data-film>`
  + `<video muted playsinline ${o.loop === false ? '' : 'loop'} preload="none" disablepictureinpicture data-src="${o.src}" ${o.audio ? 'data-audio="1"' : ''} aria-label="${esc(o.label || '')}"></video>`
  + (o.badge ? `<span class="badge ${o.badgeAm ? 'am' : ''}">${o.badge}</span>` : '') + '<span class="sweep" aria-hidden="true"></span>'
  + (o.subs ? '<div class="subs" aria-live="off"></div>' : '')
  + `<div class="ctl">${o.audio ? '<button type="button" data-vsound aria-pressed="false" aria-label="Включить звук">🔈</button>' : ''}<button type="button" data-vplay aria-label="Пауза">❚❚</button><button type="button" data-vfull aria-label="На весь экран">⛶</button></div>`
  + (o.cap ? `<figcaption class="sr">${esc(o.cap)}</figcaption>` : '') + '</figure>';
const txt = (o) => `<div class="txt ptx">${o.tag ? `<span class="tagl rv ${o.tagAm ? 'am' : ''}" style="--i:0">${o.tag}</span>` : ''}${o.kick ? `<span class="kick2 rv" style="--i:0">${o.kick}</span>` : ''}<h3>${lines(o.h, 1)}</h3>${o.p ? `<p class="rv" style="--i:3">${o.p}</p>` : ''}${o.more || ''}${o.acts ? `<div class="acts rv" style="--i:4">${o.acts}</div>` : ''}</div>`;
const scr = (a, b, cls = '') => `<div class="scr ${cls}">${a}${b}</div>`;
const wa = (k, t = 'Обсудить вашу идею') => `<button class="btn press" type="button" data-wa="${k}">${t}</button>`;
const demo = (href, t = 'Открыть демо') => `<a class="btn am press" href="${href}" data-demo>${t} <span aria-hidden="true">↗</span></a>`;

/* ===== Нажатие: наклон, сжатие, пружинный возврат ===== */
document.addEventListener('pointerdown', (e) => { const b = e.target.closest('.press'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--tilt', ((e.clientX - r.left) / r.width < .5 ? -2.5 : 2.5) + 'deg'); b.classList.add('down'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, () => $$('.press.down').forEach((b) => b.classList.remove('down')), true));

/* ===== Декоративные 3D-видео главной: не больше одного одновременно ===== */
const A = window.V2_ASSETS || {};
const BIG = matchMedia('(min-width:600px)').matches;
const decos = $$('video[data-deco]'), ratio = new Map();
let activeDeco = null;
function decoSrc(v) {
  const k = v.dataset.deco;
  if (k === 'H00') { const h = A.H00 || {}; return v.dataset.phase === 'loop' ? (BIG ? h.loop_960 : h.loop_720) : (BIG ? h.intro_960 : h.intro_720); }
  return v.dataset.src || (A[k] || {}).src;
}
function playDeco(v) {
  if (LITE || document.hidden) return;
  const src = decoSrc(v); if (!src) return;
  if (v.getAttribute('src') !== src) v.src = src;
  v.play().then(() => v.classList.add('live')).catch(() => {});
}
const sheet = $('#sheet'), track = $('#track'), dots = $('#dots'), tabs = $('#tabs');
function pickDeco() {
  let best = null, br = .45;
  if (sheet.hidden && !document.hidden) ratio.forEach((r, v) => { if (r > br) { br = r; best = v; } });
  if (best === activeDeco) return;
  if (activeDeco) { activeDeco.pause(); activeDeco.closest('.dir')?.classList.remove('play'); }
  activeDeco = best;
  if (best) { playDeco(best); best.closest('.dir')?.classList.add('play'); }
}
const heroV = $('#heroV');
heroV?.addEventListener('ended', () => { heroV.dataset.phase = 'loop'; heroV.loop = true; playDeco(heroV); });
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => { es.forEach((e) => ratio.set(e.target.querySelector('video[data-deco]'), e.intersectionRatio)); pickDeco(); }, { threshold: [0, .25, .45, .6, .8, 1] });
  decos.forEach((v) => { ratio.set(v, 0); io.observe(v.parentElement); });
}
$('#intro')?.classList.remove('lit'); requestAnimationFrame(() => requestAnimationFrame(() => $('#intro')?.classList.add('lit')));

/* ===== Сцена: enter / active / exit / dispose ===== */
let cur = null, scenes = [], active = -1, sc = null, lastFocus = null, fromHome = false;
function makeCtx(el, i) {
  const ac = new AbortController(), signal = ac.signal, timers = new Set(), media = new Set();
  const ctx = {
    el, i, signal, section: cur,
    alive: () => !signal.aborted,
    later(fn, ms) { if (signal.aborted) return 0; const t = setTimeout(() => { timers.delete(t); if (!signal.aborted) fn(); }, RM ? Math.min(ms, 40) : ms); timers.add(t); return t; },
    /* await ctx.wait(ms) → true; false, если сцену уже покинули (тогда сразу выходить) */
    wait(ms) { return new Promise((r) => { if (signal.aborted) return r(false); const t = setTimeout(() => { timers.delete(t); r(!signal.aborted); }, RM ? Math.min(ms, 40) : ms); timers.add(t); signal.addEventListener('abort', () => { clearTimeout(t); r(false); }, { once: true }); }); },
    on(target, type, fn, o = {}) { target.addEventListener(type, fn, { ...o, signal }); },
    /* управляемое аудио: останавливается при выходе со сцены */
    audio(src, o = {}) {
      const a = new Audio(src); media.add(a);
      if (o.subs) { const Q = SUBS[o.subs] || o.subsList || []; a.ontimeupdate = () => { const c = Q.find((q) => a.currentTime >= q[0] && a.currentTime < q[1]); o.subEl && (o.subEl.textContent = c ? c[2] : ''); }; }
      a.onended = () => { media.delete(a); o.onend?.(); };
      return a;
    },
    track(m) { media.add(m); return m; },
    restart() { const k = active; exitScene(); enterScene(k); },
    goTo: (k) => goTo(k), next: () => goTo(target + 1), contact: (k) => contact(k)
  };
  ctx._dispose = () => {
    ac.abort(); timers.forEach(clearTimeout); timers.clear();
    media.forEach((m) => { try { m.ontimeupdate = m.onended = null; m.pause(); } catch {} }); media.clear();
  };
  return ctx;
}
function enterScene(i) {
  const el = track.children[i], s = scenes[i]; if (!el || !s) return;
  active = i; sc = makeCtx(el, i);
  $$('.slide', track).forEach((x, k) => { const on = k === i; x.inert = !on; x.setAttribute('aria-hidden', String(!on)); });
  requestAnimationFrame(() => { if (active === i) el.classList.add('on'); });
  const v = $('[data-film] video', el); if (v && !s.manualFilm) filmPlay(v, sc);
  try { s.enter?.(sc); } catch (err) { console.error(err); }
}
function exitScene() {
  if (active < 0 || !sc) return;
  const el = track.children[active], s = scenes[active];
  try { s?.exit?.(sc); } catch (err) { console.error(err); }
  sc._dispose(); sc = null;
  if (el) {
    el.classList.remove('on');
    $$('video', el).forEach((v) => { v.pause(); v.muted = true; });
    $$('[data-vsound]', el).forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.textContent = '🔈'; });
    $$('[aria-pressed="true"][data-reset]', el).forEach((b) => { b.setAttribute('aria-pressed', 'false'); if (b.dataset.reset) b.textContent = b.dataset.reset; });
  }
  active = -1;
}

/* ===== Видео экрана: постер сразу, видео по активности; звук только по жесту ===== */
function filmPlay(v, ctx) {
  if (LITE && !v._user) return;
  if (!v.getAttribute('src')) v.src = v.dataset.src;
  v.play().then(() => v.classList.add('live')).catch(() => {});
  const subs = v.parentElement.querySelector('.subs');
  if (subs && !v._subs) { v._subs = 1; v.addEventListener('timeupdate', () => { const c = (SUBS[v.dataset.src] || []).find((q) => v.currentTime >= q[0] && v.currentTime < q[1]); subs.textContent = !v.muted && c ? c[2] : ''; }); }
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-film]'); if (!f) return; const v = $('video', f); if (!v) return;
  const pb = e.target.closest('[data-vplay]'), sb = e.target.closest('[data-vsound]'), fb = e.target.closest('[data-vfull]');
  if (pb) { v._user = 1; if (v.paused) { filmPlay(v); pb.textContent = '❚❚'; pb.setAttribute('aria-label', 'Пауза'); } else { v.pause(); pb.textContent = '▶'; pb.setAttribute('aria-label', 'Смотреть'); } }
  if (sb) { v._user = 1; const on = v.muted; v.muted = !on; if (on) { v.currentTime = 0; filmPlay(v); } sb.setAttribute('aria-pressed', String(on)); sb.textContent = on ? '🔊' : '🔈'; sb.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук'); }
  if (fb) { if (!v.getAttribute('src')) v.src = v.dataset.src; (v.requestFullscreen || v.webkitEnterFullscreen || (() => {})).call(v); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { decos.forEach((v) => v.pause()); activeDeco = null; $$('video', track).forEach((v) => v.pause()); }
  else { pickDeco(); const el = track.children[active]; const v = el && $('[data-film] video', el); if (v && !sheet.hidden) filmPlay(v); }
});

/* ===== Pager: один целевой индекс, свой жест, прерываемая анимация ===== */
let target = 0, pos = 0, anim = 0, W = 1;
const clampI = (i) => Math.max(0, Math.min(scenes.length - 1, i));
function render(x) {
  pos = x; track.style.transform = `translate3d(${(-x * W).toFixed(1)}px,0,0)`;
  if (!RM) [...track.children].forEach((s, k) => { const d = Math.max(-1, Math.min(1, k - x)); s.style.setProperty('--d', d.toFixed(3)); s.style.setProperty('--ad', Math.abs(d).toFixed(3)); });
}
function animateTo(i) {
  cancelAnimationFrame(anim);
  if (RM) { render(i); return; }
  const from = pos, dist = i - from, dur = Math.min(560, 300 + Math.abs(dist) * 160), t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3.2);
  const step = (t) => { const k = Math.min(1, (t - t0) / dur); render(from + dist * ease(k)); if (k < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}
function goTo(i, smooth = true) {
  if (!scenes.length) return;
  i = clampI(i); target = i;
  smooth ? animateTo(i) : (cancelAnimationFrame(anim), render(i));
  mark(i); setHash(i);
  if (i !== active) { exitScene(); enterScene(i); }
}
function setHash(i) { if (cur) history.replaceState(null, '', `#${cur}${i ? '/' + (i + 1) : ''}`); }
function mark(i) {
  const n = scenes.length;
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
  $('#pos').textContent = `${i + 1} / ${n}`; $('#prev').disabled = i === 0; $('#next').disabled = i === n - 1;
  const T = OPTS[cur]?.tabs;
  if (T) { let t = 0; T.forEach(([, k], n) => { if (i >= k) t = n; }); $$('button', tabs).forEach((b, n) => b.setAttribute('aria-selected', String(n === t))); }
}
/* жест: решаем направление по первым 8–10 px; горизонталь — наша, вертикаль — браузера */
let g = null, suppress = false;
track.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (e.target.closest('[data-noswipe],input[type=range],textarea,select')) return;
  cancelAnimationFrame(anim);
  g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos, t: e.timeStamp, x: e.clientX, v: 0, mode: null };
});
track.addEventListener('pointermove', (e) => {
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.mode) {
    if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.15) { g.mode = 'h'; try { track.setPointerCapture(g.id); } catch {} track.classList.add('drag'); }
    else if (Math.abs(dy) > 9) { g.mode = 'v'; if (pos !== target) animateTo(target); return; }
    else return;
  }
  if (g.mode !== 'h') return;
  e.preventDefault();
  const dt = Math.max(1, e.timeStamp - g.t); g.v = .8 * ((e.clientX - g.x) / dt) + .2 * g.v; g.t = e.timeStamp; g.x = e.clientX;
  let x = g.p0 - dx / W; const max = scenes.length - 1;
  if (x < 0) x = x * .28; if (x > max) x = max + (x - max) * .28;
  render(x);
});
function endDrag(e) {
  if (!g || e.pointerId !== g.id) return;
  const was = g; g = null; track.classList.remove('drag');
  if (was.mode !== 'h') { if (pos !== target) animateTo(target); return; }
  suppress = true; setTimeout(() => { suppress = false; }, 0);
  const dx = e.clientX - was.x0; let i = Math.round(was.p0);
  if (e.type !== 'pointercancel' && (Math.abs(dx) > W * .18 || Math.abs(was.v) > .35)) i += dx < 0 ? 1 : -1;
  goTo(i);
}
track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);
track.addEventListener('click', (e) => { if (suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
track.addEventListener('dragstart', (e) => e.preventDefault());
/* scrollIntoView/фокус может сдвинуть окно просмотра — горизонталью управляет только контроллер */
track.parentElement.addEventListener('scroll', (e) => { const v = e.currentTarget; if (v.scrollLeft || v.scrollTop) { v.scrollLeft = 0; v.scrollTop = 0; } });
addEventListener('resize', () => { if (!scenes.length) return; W = Math.max(1, track.parentElement.clientWidth); render(target); });
document.addEventListener('keydown', (e) => {
  if (sheet.hidden || $('#waDlg').open || e.target.closest('input,textarea,select,[contenteditable],[data-noswipe]')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); goTo(target + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(target - 1); }
  if (e.key === 'Escape' && !$('#waDlg').open) { e.preventDefault(); close(); }
});
$('#prev').onclick = () => goTo(target - 1);
$('#next').onclick = () => goTo(target + 1);
tabs.onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) goTo(+b.dataset.tab); };

/* ===== Раздел: открытие / закрытие / маршруты ===== */
function open(id, idx, sync) {
  const list = SECTIONS[id]; if (!list) return;
  if (cur !== id) {
    exitScene(); cur = id; scenes = list; active = -1;
    $('#shTitle').textContent = TITLES[id];
    sheet.dataset.sec = id;
    track.innerHTML = list.map((s, i) => `<article class="slide" data-i="${i}" ${s.id ? `data-id="${s.id}"` : ''} aria-roledescription="экран" aria-label="${i + 1} из ${list.length}">${typeof s.html === 'function' ? s.html() : s.html}</article>`).join('');
    dots.innerHTML = list.map(() => '<span></span>').join(''); sheet.classList.toggle('one', list.length < 2);
    const T = OPTS[id]?.tabs;
    tabs.classList.toggle('on', !!T);
    tabs.innerHTML = T ? T.map(([t, k], n) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${n === 0}">${t}</button>`).join('') : '';
  }
  if (sheet.hidden) { lastFocus = document.activeElement; sheet.hidden = false; document.body.style.overflow = 'hidden'; requestAnimationFrame(() => sheet.classList.add('on')); pickDeco(); }
  W = Math.max(1, track.parentElement.clientWidth || innerWidth);
  const i = clampI(idx || 0);
  if (i !== active) { target = -1; goTo(i, false); } else { mark(i); setHash(i); }
  if (!sync) requestAnimationFrame(() => $('#back').focus({ preventScroll: true }));
}
function close() {
  exitScene(); cancelAnimationFrame(anim); sheet.classList.remove('on'); sheet.hidden = true; document.body.style.overflow = '';
  track.innerHTML = ''; cur = null; scenes = []; active = -1; delete sheet.dataset.sec;
  history.replaceState(null, '', location.pathname + location.search); lastFocus?.focus?.({ preventScroll: true }); pickDeco();
}
function route(h) { const [id, n] = h.replace(/^#/, '').split('/'); if (SECTIONS[id]) open(id, (parseInt(n, 10) || 1) - 1, true); else if (!sheet.hidden) close(); }
addEventListener('hashchange', () => route(location.hash));
$('#back').onclick = () => { fromHome = false; close(); };
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openFrom(o); return; }
  const gt = e.target.closest('[data-goto]'); if (gt) { goTo(+gt.dataset.goto); return; }
  const w = e.target.closest('[data-wa]'); if (w) { contact(w.dataset.wa); return; }
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
});
/* Фирменный переход: плитка приближается и становится первым кадром сцены (якорь сохраняется) */
function openFrom(o) {
  const id = o.dataset.open; fromHome = true;
  history.pushState(null, '', '#' + id);
  const media = o.querySelector('.tm');
  if (document.startViewTransition && !RM && media) {
    media.style.viewTransitionName = 'scene';
    const t = document.startViewTransition(() => { media.style.viewTransitionName = ''; open(id, 0); sheet.classList.add('on'); const f = track.querySelector('.slide .film,.slide .story,.slide [data-anchor]'); if (f) f.style.viewTransitionName = 'scene'; });
    t.finished.finally(() => { const f = track.querySelector('.slide .film,.slide .story,.slide [data-anchor]'); if (f) f.style.viewTransitionName = ''; });
  } else open(id, 0);
}
$('#wa').onclick = () => contact(cur || 'home');
$('#shWa').onclick = () => contact(scenes[active]?.msg || cur || 'home');
function contact(key) { $('#waText').value = MSG[key] || MSG.home; $('#waStatus').textContent = ''; $('#waDlg').showModal(); }
$('#waCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#waText').value); $('#waStatus').textContent = 'Скопировано. Откройте Instagram и вставьте в Direct.'; } catch { $('#waStatus').textContent = 'Выделите текст и скопируйте вручную.'; } };
async function share(url, btn) { try { if (navigator.share) await navigator.share({ title: 'ИИ на практике', url }); else { await navigator.clipboard.writeText(url); flash(btn, 'Ссылка скопирована'); } } catch {} }
function flash(btn, t) { const o = btn.textContent; btn.textContent = t; setTimeout(() => { btn.textContent = o; }, 2200); }
$('#share').onclick = (e) => share(location.href.split('#')[0], e.currentTarget);
$('#shShare').onclick = (e) => share(location.href, e.currentTarget);

/* ===== Чат-кит: пузыри, статусы, палец, посимвольный набор (общий для ботов, сайтов, обучения) ===== */
const now = () => new Date().toTimeString().slice(0, 5);
const chat = {
  bubble(box, t, cls, html) { const m = document.createElement('div'); m.className = 'm ' + cls; m.innerHTML = `<span class="tx">${html ? t : esc(t)}</span><time>${now()}</time>${/out/.test(cls) ? '<i class="ck" aria-hidden="true"></i>' : ''}`; box.appendChild(m); box.scrollTop = box.scrollHeight; return m; },
  typing(box) { const m = document.createElement('div'); m.className = 'm in typing'; m.innerHTML = '<span class="sr">печатает…</span><i></i><i></i><i></i>'; box.appendChild(m); box.scrollTop = box.scrollHeight; return m; },
  /* ответ по словам */
  async words(ctx, box, t, cls = 'in') { const m = chat.bubble(box, '', cls); const tx = m.querySelector('.tx'); const w = t.split(' '); for (let k = 0; k < w.length; k++) { tx.textContent += (k ? ' ' : '') + w[k]; box.scrollTop = box.scrollHeight; if (!(await ctx.wait(RM ? 0 : 42))) return m; } return m; },
  async finger(ctx, fg, el, tap = true) { if (!fg || !el) return true; const p = fg.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect(); fg.style.left = (r.left - p.left + r.width / 2) + 'px'; fg.style.top = (r.top - p.top + r.height / 2) + 'px'; fg.classList.add('on'); if (!(await ctx.wait(700))) return false; if (tap) { fg.classList.add('tap'); if (!(await ctx.wait(170))) return false; fg.classList.remove('tap'); } return true; },
  /* набор в поле без фокуса (фокус на телефоне открыл бы клавиатуру и сдвинул экран) */
  async type(ctx, inp, t, ms = 40) { for (const ch of t) { inp.value += ch; if (!(await ctx.wait(ms + (/[ ,.]/.test(ch) ? ms : 0)))) return false; } return true; },
  /* статусы исходящего: отправлено → доставлено → прочитано */
  async status(ctx, m) { m.classList.add('sent'); if (!(await ctx.wait(350))) return false; m.classList.add('dlv'); if (!(await ctx.wait(450))) return false; m.classList.add('read'); return true; }
};

window.V3 = {
  RM, LITE, $, $$, esc, lines, film, txt, scr, wa, demo, MSG, SUBS, chat,
  section(id, o) { SECTIONS[id] = o.scenes; TITLES[id] = o.title; OPTS[id] = o; },
  get(id) { return OPTS[id]; },
  goTo, get active() { return active; }, get section_() { return cur; },
  boot() { if (location.hash) route(location.hash); }
};
})();
