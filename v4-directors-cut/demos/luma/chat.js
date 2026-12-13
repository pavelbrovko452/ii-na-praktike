/* Демо-виджет чата для демо-сайтов ОСЬ / ТАУ / ЛУМА («ИИ на практике», V3).
   Полностью локальная симуляция: сообщения никуда не отправляются, номера мессенджера нет.
   Источник: tools/v3/sites/kit/chat.js → копируется в site/demos/{os,tau,luma}/chat.js (tools/v3/sites/sync-kit.sh).
   API: DemoKit.init(cfg) · DemoKit.card(title, rows, note) · DemoKit.notify(title, text) · DemoKit.money(n) · DemoKit.open() */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ |,/g, ' ') + ' ₸';
  const sleep = (ms) => new Promise((r) => setTimeout(r, RM ? Math.min(ms, 30) : ms));
  const now = () => new Date().toTimeString().slice(0, 5);
  let cfg = null, ui = null, busy = false, greeted = false, leadN = 0;

  function card(title, rows, note) {
    return `<div class="dk-card"><b class="dk-card-h">${esc(title)}</b><dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
      + `<p class="dk-card-n">${esc(note || 'Демо: заявка никуда не отправлена и не сохранена.')}</p></div>`;
  }
  function notify(title, text, kind = 'owner') {
    const box = ensureToasts();
    const t = document.createElement('div'); t.className = 'dk-toast ' + kind; t.setAttribute('role', 'status');
    t.innerHTML = `<i aria-hidden="true">${kind === 'owner' ? '🔔' : '✓'}</i><span><b>${esc(title)}</b><small>${esc(text)}</small></span>`;
    box.appendChild(t); requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 500); }, 6500);
    return t;
  }
  function ensureToasts() { let b = document.querySelector('.dk-toasts'); if (!b) { b = document.createElement('div'); b.className = 'dk-toasts'; document.body.appendChild(b); } return b; }

  /* ---------- пузыри ---------- */
  function bubble(t, who, html) {
    const m = document.createElement('div'); m.className = 'dk-m ' + who;
    m.innerHTML = `<span class="dk-tx">${html ? t : esc(t)}</span><time>${now()}</time>${who === 'out' ? '<i class="dk-ck" aria-label="отправлено"></i>' : ''}`;
    ui.msgs.appendChild(m); ui.msgs.scrollTop = ui.msgs.scrollHeight; return m;
  }
  async function status(m) { const ck = m.querySelector('.dk-ck'); await sleep(300); m.classList.add('dlv'); ck.setAttribute('aria-label', 'доставлено'); await sleep(420); m.classList.add('read'); ck.setAttribute('aria-label', 'прочитано'); }
  async function say(t, html) {
    const ty = document.createElement('div'); ty.className = 'dk-m in dk-typing'; ty.setAttribute('aria-label', `${cfg.brand} печатает`); ty.innerHTML = '<i></i><i></i><i></i>';
    ui.msgs.appendChild(ty); ui.msgs.scrollTop = ui.msgs.scrollHeight; ui.st.textContent = 'печатает…';
    await sleep(650 + Math.min(900, t.length * 8)); ty.remove(); ui.st.textContent = 'онлайн · демо';
    if (html) return bubble(t, 'in', true);
    const m = bubble('', 'in'), tx = m.querySelector('.dk-tx'), w = t.split(' ');
    for (let k = 0; k < w.length; k++) { tx.textContent += (k ? ' ' : '') + w[k]; ui.msgs.scrollTop = ui.msgs.scrollHeight; await sleep(38); }
    return m;
  }
  function chips(list) {
    ui.chips.innerHTML = list.map((c, i) => `<button type="button" data-k="${i}">${esc(c.label)}</button>`).join('');
    ui.chips._list = list;
  }
  function mainChips() { chips([...cfg.quick.map((q) => ({ label: q.q, run: () => run(() => askF(q.q)) })), { label: cfg.leadLabel || 'Оставить заявку', run: () => run(() => leadF(cfg.leadLabel || 'Хочу оставить заявку')) }]); }

  async function run(fn) { if (busy) return; busy = true; ui.chips.classList.add('off'); try { await fn(); } finally { busy = false; ui.chips.classList.remove('off'); } }
  function match(text) {
    const s = text.toLowerCase();
    if (/заяв|запис|брон|заказ|оформ|расч[её]т|посчита/.test(s)) return 'lead';
    return cfg.quick.find((q) => (q.keys || []).some((k) => s.includes(k))) || null;
  }
  async function askF(text) {
    const m = bubble(text, 'out'); await status(m);
    const r = match(text);
    if (r === 'lead') return leadF(null);
    if (r) { await say(r.a); mainChips(); return; }
    await say('Это демо-чат: я отвечаю только на подготовленные вопросы. На настоящем сайте такой вопрос увидит менеджер. Выберите вопрос ниже или оставьте заявку.');
    mainChips();
  }
  async function leadF(text) {
    if (text) { const m = bubble(text, 'out'); await status(m); }
    await say(cfg.serviceAsk || 'Что вас интересует?');
    chips(cfg.services.map((s) => ({ label: s, run: () => run(() => pickF(s)) })));
  }
  async function pickF(service) {
    {
      const m = bubble(service, 'out'); await status(m);
      await say('Оставьте имя и контакт — и заявка уйдёт владельцу сайта. В демо данные никуда не передаются.');
      ui.chips.innerHTML = '';
      const f = bubble(`<form class="dk-form" novalidate><label>Имя<input name="n" autocomplete="off" placeholder="Например, Алия"></label>`
        + `<label>Телефон или ник<input name="c" autocomplete="off" placeholder="+7… или @ник"></label>`
        + `<button type="submit">Отправить заявку</button><p class="dk-err" role="alert"></p></form>`, 'in dk-wide', true);
      const form = f.querySelector('form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const n = form.n.value.trim(), c = form.c.value.trim();
        if (!n || !c) { form.querySelector('.dk-err').textContent = !n ? 'Укажите имя.' : 'Укажите телефон или ник.'; (!n ? form.n : form.c).setAttribute('aria-invalid', 'true'); return; }
        form.querySelectorAll('input,button').forEach((x) => { x.disabled = true; });
        run(() => doneF(service, n, c));
      });
    }
  }
  async function doneF(service, n, c) {
    {
      leadN += 1; const id = `Д-${String(100 + leadN)}`;
      const rows = [['Услуга', service], ['Имя', n], ['Контакт', c], ['Источник', 'чат на сайте']];
      if (cfg.extra) rows.push(...cfg.extra());
      bubble(card(`Заявка ${id}`, rows), 'out dk-wide', true);
      await sleep(500);
      notify('Новая заявка — владельцу (демо)', `${cfg.brand}: ${service}, ${n}`);
      await say(`Спасибо, ${n}! Заявка ${id} принята. На настоящем сайте сейчас пришло бы подтверждение, а владелец увидел бы уведомление. Это демо — ничего не отправлено.`);
      mainChips();
    }
  }

  function open() {
    if (!ui) return; ui.panel.hidden = false; ui.fab.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => ui.panel.classList.add('on')); ui.x.focus({ preventScroll: true });
    if (!greeted) { greeted = true; run(async () => { await say(cfg.greet); mainChips(); }); }
  }
  function close() { ui.panel.classList.remove('on'); ui.fab.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!ui.panel.classList.contains('on')) ui.panel.hidden = true; }, 260); ui.fab.focus({ preventScroll: true }); }

  function init(c) {
    cfg = c;
    const wrap = document.createElement('div'); wrap.className = 'dk';
    if (c.accent) wrap.style.setProperty('--dk-acc', c.accent);
    if (c.ink) wrap.style.setProperty('--dk-ink', c.ink);
    wrap.innerHTML = `<button type="button" class="dk-fab" aria-expanded="false" aria-controls="dkPanel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12Z"/></svg><span>Чат</span><em>демо</em></button>`
      + `<section class="dk-panel" id="dkPanel" role="dialog" aria-label="Чат ${esc(c.brand)} — демо" hidden>`
      + `<header><span class="dk-av" aria-hidden="true">${esc(c.brand.slice(0, 1))}</span><span class="dk-who"><b>${esc(c.brand)}</b><small class="dk-st">онлайн · демо</small></span><button type="button" class="dk-x" aria-label="Закрыть чат">×</button></header>`
      + `<p class="dk-note">Демо: локальная симуляция, сообщения никуда не уходят.</p>`
      + `<div class="dk-msgs" role="log" aria-live="polite"></div><div class="dk-chips"></div>`
      + `<form class="dk-inp"><input type="text" aria-label="Ваш вопрос" placeholder="Ваш вопрос…" autocomplete="off" maxlength="160"><button type="submit" aria-label="Отправить">➤</button></form></section>`;
    document.body.appendChild(wrap);
    ui = { fab: wrap.querySelector('.dk-fab'), panel: wrap.querySelector('.dk-panel'), msgs: wrap.querySelector('.dk-msgs'), chips: wrap.querySelector('.dk-chips'), x: wrap.querySelector('.dk-x'), st: wrap.querySelector('.dk-st'), inp: wrap.querySelector('.dk-inp') };
    ui.fab.addEventListener('click', () => (ui.panel.hidden ? open() : close()));
    ui.x.addEventListener('click', close);
    ui.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    ui.chips.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b || busy) return; ui.chips._list[+b.dataset.k].run(); });
    ui.inp.addEventListener('submit', (e) => { e.preventDefault(); const i = ui.inp.querySelector('input'), t = i.value.trim(); if (!t || busy) return; i.value = ''; run(() => askF(t)); });
    document.querySelectorAll('[data-chat-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(); }));
  }
  window.DemoKit = { init, card, notify, money, esc, open: () => open(), close: () => close() };
})();
