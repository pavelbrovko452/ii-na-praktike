/* «ИИ на практике» — клиентская логика демо-превью (статический снимок витрины).
 * Всё работает только в браузере посетителя: корзина в localStorage, никаких сетевых запросов с данными,
 * персональные данные не запрашиваются и не сохраняются, деньги не списываются.
 * Данные: window.KP_DEMO_DATA (снимок Store API + условия доставки/купонов каталога), window.KP_DEMO (корень, страница).
 * Владелец: Store Builder. */
(function () {
  'use strict';
  var D = window.KP_DEMO_DATA || { products: [], variations: {} };
  var C = window.KP_DEMO || { root: './', page: 'index.html' };
  var ROOT = C.root;
  var KEY = 'kp_demo_cart_v1';
  var CKEY = 'kp_demo_coupon_v1';
  var byId = {};
  D.products.forEach(function (p) { byId[p.id] = p; });
  var money = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸'; };
  var esc = function (s) { var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; };
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* хранилище недоступно */ } updateCount(); }
  function itemInfo(it) {
    var p = byId[it.id];
    var v = it.vid ? D.variations[it.vid] : null;
    if (!p) return null;
    return { name: p.name + (v ? ' — ' + Object.keys(v.attributes || {}).map(function (k) { return v.attributes[k]; }).join(', ') : ''), price: v ? v.price : p.price, image: (v && v.image) || p.image, url: p.url, inStock: v ? v.inStock : p.inStock };
  }
  function count() { return load().reduce(function (a, i) { return a + i.qty; }, 0); }
  function updateCount() {
    var n = count();
    document.querySelectorAll('.kp-cart-link').forEach(function (a) {
      a.setAttribute('aria-label', 'Корзина, товаров: ' + n);
      var b = a.querySelector('.count-badge');
      if (b) { b.textContent = n; b.hidden = n === 0; }
    });
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'kp-demo-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('is-hide'); }, 2200);
    setTimeout(function () { t.remove(); }, 2800);
  }
  function add(id, vid, qty) {
    var c = load();
    var f = c.filter(function (i) { return i.id === id && (i.vid || 0) === (vid || 0); })[0];
    if (f) f.qty += qty; else c.push({ id: id, vid: vid || 0, qty: qty });
    save(c);
    var p = byId[id];
    toast('«' + (p ? p.name : 'Игрушка') + '» добавлена в корзину');
  }
  function go(file) { location.href = ROOT + file; }

  // ---------- Подмена Store API для скриптов темы (избранное, счётчик подбора) ----------
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  function matches(p, q) {
    for (var i = 0; i < 8; i++) {
      var tax = q.get('attributes[' + i + '][attribute]');
      if (!tax) break;
      var slugs = q.getAll('attributes[' + i + '][slug][]');
      var a = p.attributes.filter(function (x) { return x.taxonomy === tax; })[0];
      if (!a || !slugs.some(function (s) { return a.terms.indexOf(s) >= 0; })) return false;
    }
    var min = +q.get('min_price') || 0, max = +q.get('max_price') || 0;
    if (min && p.prices && +p.prices.price < min) return false;
    if (max && p.prices && +p.prices.price > max) return false;
    if (q.getAll('stock_status[]').indexOf('instock') >= 0 && !p.is_in_stock) return false;
    var cat = q.get('category');
    if (cat && !(p.categories || []).some(function (c) { return String(c.id) === cat || c.slug === cat; })) return false;
    var inc = q.get('include');
    if (inc && inc.split(',').map(Number).indexOf(p.id) < 0) return false;
    return true;
  }
  window.fetch = function (url, opts) {
    var u = typeof url === 'string' ? url : (url && url.url) || '';
    var m = u.match(/wc\/store\/v1\/products\?(.*)$/);
    if (m) {
      var q = new URLSearchParams(m[1]);
      var list = (D.storeApiProducts || []).filter(function (p) { return matches(p, q); }).map(function (p) {
        var c = JSON.parse(JSON.stringify(p));
        c.permalink = ROOT + p.permalink;
        (c.images || []).forEach(function (im) { im.src = ROOT + im.src; im.thumbnail = ROOT + im.thumbnail; });
        return c;
      });
      var per = +q.get('per_page') || 10;
      return Promise.resolve(new Response(JSON.stringify(list.slice(0, per)), { status: 200, headers: { 'Content-Type': 'application/json', 'X-WP-Total': String(list.length) } }));
    }
    if (/wp-json|wc-ajax|admin-ajax/.test(u)) return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    return realFetch ? realFetch(url, opts) : Promise.reject(new Error('fetch'));
  };

  // ---------- Карточки и формы «В корзину» ----------
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.add_to_cart_button.product_type_simple, a.ajax_add_to_cart');
    if (a && a.dataset.product_id) { e.preventDefault(); add(+a.dataset.product_id, 0, +(a.dataset.quantity || 1)); return; }
    var dis = e.target.closest && e.target.closest('a[data-demo-disabled]');
    if (dis) { e.preventDefault(); toast('В демо-превью этот раздел недоступен: он работает только на стенде магазина.'); }
  }, true);

  function setupVariations(form) {
    var vars = [];
    try { vars = JSON.parse(form.getAttribute('data-product_variations') || '[]'); } catch (e) { vars = []; }
    var btn = form.querySelector('.single_add_to_cart_button');
    var vidInput = form.querySelector('input[name="variation_id"]');
    var priceBox = form.querySelector('.woocommerce-variation-price');
    var availBox = form.querySelector('.woocommerce-variation-availability');
    var single = form.querySelector('.single_variation');
    function current() {
      var sel = {};
      form.querySelectorAll('select[name^="attribute_"]').forEach(function (s) { sel[s.name] = s.value; });
      var full = Object.keys(sel).every(function (k) { return sel[k]; });
      if (!full) return null;
      return vars.filter(function (v) { return Object.keys(v.attributes).every(function (k) { return !v.attributes[k] || v.attributes[k] === sel[k]; }); })[0] || null;
    }
    function update() {
      var v = current();
      if (single) single.style.display = v ? '' : 'none';
      if (vidInput) vidInput.value = v ? v.variation_id : 0;
      if (!priceBox && single) { priceBox = document.createElement('div'); priceBox.className = 'woocommerce-variation-price'; single.prepend(priceBox); }
      if (priceBox) {
        var vd = v ? D.variations[v.variation_id] : null;
        priceBox.innerHTML = v ? (v.price_html || (vd ? '<span class="price">' + (vd.regular > vd.price ? '<del>' + money(vd.regular) + '</del> ' : '') + money(vd.price) + '</span>' : '')) : '';
      }
      if (availBox) availBox.innerHTML = v ? (v.availability_html || '') : '';
      var ok = v && v.is_in_stock && v.is_purchasable !== false;
      if (btn) { btn.disabled = !ok; btn.classList.toggle('disabled', !ok); btn.classList.toggle('wc-variation-is-unavailable', !!v && !ok); }
    }
    form.addEventListener('change', update);
    var reset = form.querySelector('.reset_variations');
    if (reset) reset.addEventListener('click', function (e) { e.preventDefault(); form.querySelectorAll('select[name^="attribute_"]').forEach(function (s) { s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); }); update(); });
    update();
  }
  document.querySelectorAll('form.variations_form').forEach(setupVariations);
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.matches && f.matches('form.cart')) {
      e.preventDefault();
      var qty = Math.max(1, parseInt((f.querySelector('input.qty, input[name="quantity"]') || { value: 1 }).value, 10) || 1);
      var pid = +(f.getAttribute('data-product_id') || (f.querySelector('[name="add-to-cart"]') || {}).value || 0);
      var vid = +((f.querySelector('input[name="variation_id"]') || {}).value || 0);
      if (f.classList.contains('variations_form') && !vid) { toast('Выберите вариант игрушки'); return; }
      add(pid, vid, qty);
      return;
    }
    // Поиск и фильтры: формы GET ведут на снимок каталога с параметрами — фильтрация на странице.
    if (f.method && f.method.toLowerCase() === 'get' && f.getAttribute('action')) {
      e.preventDefault();
      var q = new URLSearchParams(new FormData(f));
      go('shop/index.html?' + q.toString());
    }
  }, true);

  // ---------- Каталог: фильтры, поиск, сортировка по снимку ----------
  function catalogPage() {
    var grid = document.querySelector('ul.products, .product-grid');
    if (!grid || !/^(shop|product-category)\//.test(C.page)) return;
    var q = new URLSearchParams(location.search);
    var keys = ['filter_age', 'filter_skill', 'min_price', 'max_price', 'v_nalichii', 'orderby', 's'];
    if (!keys.some(function (k) { return q.get(k); })) return;
    var catM = C.page.match(/^product-category\/([^/]+)\//);
    var list = D.products.filter(function (p) {
      if (catM && p.categories.indexOf(catM[1]) < 0) return false;
      var age = (q.get('filter_age') || '').split(',').filter(Boolean);
      var skill = (q.get('filter_skill') || '').split(',').filter(Boolean);
      var at = function (t) { var a = p.attributes.filter(function (x) { return x.taxonomy === t; })[0]; return a ? a.terms : []; };
      if (age.length && !age.some(function (s) { return at('pa_age').indexOf(s) >= 0; })) return false;
      if (skill.length && !skill.some(function (s) { return at('pa_skill').indexOf(s) >= 0; })) return false;
      // как WooCommerce: диапазон цен товара пересекается с [min_price, max_price]
      if (q.get('min_price') && p.priceMax < +q.get('min_price')) return false;
      if (q.get('max_price') && p.priceMin > +q.get('max_price')) return false;
      if (q.get('v_nalichii') && !p.inStock) return false;
      var s = (q.get('s') || '').toLowerCase().trim();
      if (s && !s.split(/\s+/).every(function (w) { return (p.text || p.name.toLowerCase()).indexOf(w) >= 0; })) return false;
      return true;
    });
    var ob = q.get('orderby') || '';
    if (ob === 'price') list.sort(function (a, b) { return a.priceMin - b.priceMin; });
    if (ob === 'price-desc') list.sort(function (a, b) { return b.priceMax - a.priceMax; });
    if (ob === 'date') list.sort(function (a, b) { return b.id - a.id; });
    // Карточки: собрать из всех страниц снимка каталога
    var pagesToLoad = (D.shopPages && D.shopPages.length) ? D.shopPages.slice() : ['shop/index.html'];
    Promise.all(pagesToLoad.map(function (f) { return realFetch(ROOT + f).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }); }))
      .then(function (htmls) {
        var cards = {};
        htmls.forEach(function (h, i) {
          if (!h) return;
          var doc = new DOMParser().parseFromString(h, 'text/html');
          var base = pagesToLoad[i].split('/').slice(0, -1);
          doc.querySelectorAll('ul.products > li, .product-grid > li').forEach(function (li) {
            var idEl = li.querySelector('[data-product_id],[data-product-id]');
            if (!idEl) return;
            var id = +(idEl.getAttribute('data-product_id') || idEl.getAttribute('data-product-id'));
            li.querySelectorAll('[href],[src]').forEach(function (e) {
              ['href', 'src'].forEach(function (at) {
                var v = e.getAttribute(at);
                if (!v || /^(#|data:|https?:|mailto:|tel:)/.test(v)) return;
                var abs = new URL(v, 'http://x/' + base.join('/') + '/').pathname.replace(/^\//, '');
                e.setAttribute(at, ROOT + abs);
              });
            });
            cards[id] = li;
          });
        });
        grid.textContent = '';
        list.forEach(function (p) { if (cards[p.id]) grid.appendChild(cards[p.id]); });
        document.querySelectorAll('.woocommerce-pagination, nav.pagination').forEach(function (n) { n.hidden = true; });
        var cnt = document.querySelector('.toolbar__count, .woocommerce-result-count');
        if (cnt) cnt.textContent = 'Найдено: ' + list.length;
        if (!list.length) { var e = document.createElement('p'); e.className = 'kp-demo-empty'; e.textContent = 'По этим условиям игрушек не найдено. Попробуйте изменить фильтры.'; grid.after(e); }
      });
  }

  // ---------- Корзина и оформление (демо) ----------
  function totals(c, method, coupon) {
    var sub = c.reduce(function (a, i) { var x = itemInfo(i); return a + (x ? x.price * i.qty : 0); }, 0);
    var disc = 0, cmsg = '';
    if (coupon) {
      var cp = (D.coupons || []).filter(function (k) { return k.code === coupon.toUpperCase(); })[0];
      if (!cp) cmsg = 'Такого промокода нет.';
      else if (cp.min_amount && sub < cp.min_amount) cmsg = 'Промокод действует от ' + money(cp.min_amount) + '.';
      else { disc = cp.type === 'percent' ? Math.floor(sub * cp.amount / 100) : Math.min(cp.amount, sub); cmsg = 'Промокод применён: ' + cp.description; }
    }
    var m = (D.shipping.methods || []);
    var free = m.filter(function (x) { return x.type === 'free_shipping'; })[0];
    var flat = m.filter(function (x) { return x.type === 'flat_rate'; })[0];
    var opts = [];
    if (free && sub >= free.min_amount) opts.push({ id: 'free', title: free.title, cost: 0 });
    else if (flat) opts.push({ id: 'flat', title: flat.title, cost: flat.cost });
    if (D.shipping.pickup) opts.push({ id: 'pickup', title: D.shipping.pickup.title + ' — ' + D.shipping.pickup.name, cost: 0 });
    var sel = opts.filter(function (o) { return o.id === method; })[0] || opts[0];
    return { sub: sub, disc: disc, cmsg: cmsg, opts: opts, ship: sel, total: sub - disc + (sel ? sel.cost : 0) };
  }
  function mainEl() { return document.querySelector('main') || document.body; }
  function renderCart() {
    var main = mainEl();
    var c = load();
    var state = renderCart.state || (renderCart.state = { method: '', coupon: localStorage.getItem(CKEY) || '' });
    var t = totals(c, state.method, state.coupon);
    var h = '<section class="kp-demo-cart"><h1>Корзина</h1>';
    if (!c.length) {
      h += '<p>Ваша корзина пока пуста.</p><p><a class="btn btn--coral" href="' + ROOT + 'shop/index.html">Выбрать игрушку</a></p></section>';
      main.innerHTML = h; return;
    }
    h += '<ul class="kp-demo-lines">';
    c.forEach(function (it, i) {
      var x = itemInfo(it); if (!x) return;
      h += '<li><img src="' + ROOT + esc(x.image) + '" alt="" width="72" height="72"><div><a href="' + ROOT + esc(x.url) + '">' + esc(x.name) + '</a><div>' + money(x.price) + ' × ' +
        '<button type="button" class="kp-q" data-i="' + i + '" data-d="-1" aria-label="Уменьшить количество">−</button> <span>' + it.qty + '</span> ' +
        '<button type="button" class="kp-q" data-i="' + i + '" data-d="1" aria-label="Увеличить количество">+</button></div></div>' +
        '<strong>' + money(x.price * it.qty) + '</strong><button type="button" class="kp-rm" data-i="' + i + '" aria-label="Удалить ' + esc(x.name) + '">Удалить</button></li>';
    });
    h += '</ul><div class="kp-demo-totals"><form class="kp-coupon"><label for="kp-c">Промокод</label> <input id="kp-c" value="' + esc(state.coupon) + '" autocomplete="off"> <button class="btn btn--mint" type="submit">Применить</button></form>' +
      (t.cmsg ? '<p class="kp-demo-msg">' + esc(t.cmsg) + '</p>' : '') +
      '<fieldset><legend>Способ получения</legend>' + t.opts.map(function (o) { return '<label><input type="radio" name="kp-ship" value="' + o.id + '"' + (t.ship && t.ship.id === o.id ? ' checked' : '') + '> ' + esc(o.title) + ' — ' + (o.cost ? money(o.cost) : 'бесплатно') + '</label>'; }).join('') + '</fieldset>' +
      '<dl><dt>Товары</dt><dd>' + money(t.sub) + '</dd>' + (t.disc ? '<dt>Скидка</dt><dd>−' + money(t.disc) + '</dd>' : '') + '<dt>Доставка</dt><dd>' + (t.ship && t.ship.cost ? money(t.ship.cost) : 'бесплатно') + '</dd><dt>Итого</dt><dd><strong>' + money(t.total) + '</strong></dd></dl>' +
      '<a class="btn btn--coral btn--block" href="' + ROOT + 'checkout/index.html">Оформить заказ</a></div></section>';
    main.innerHTML = h;
    main.querySelectorAll('.kp-q').forEach(function (b) { b.onclick = function () { var c2 = load(); var it = c2[+b.dataset.i]; it.qty = Math.max(1, it.qty + +b.dataset.d); save(c2); renderCart(); }; });
    main.querySelectorAll('.kp-rm').forEach(function (b) { b.onclick = function () { var c2 = load(); c2.splice(+b.dataset.i, 1); save(c2); renderCart(); }; });
    main.querySelector('.kp-coupon').onsubmit = function (e) { e.preventDefault(); state.coupon = main.querySelector('#kp-c').value.trim(); try { localStorage.setItem(CKEY, state.coupon); } catch (x) { /* */ } renderCart(); };
    main.querySelectorAll('input[name="kp-ship"]').forEach(function (r) { r.onchange = function () { state.method = r.value; try { localStorage.setItem('kp_demo_ship_v1', r.value); } catch (x) { /* */ } renderCart(); }; });
  }
  function renderCheckout() {
    var main = mainEl();
    var c = load();
    var coupon = localStorage.getItem(CKEY) || '';
    var t = totals(c, localStorage.getItem('kp_demo_ship_v1') || '', coupon);
    if (!c.length) { main.innerHTML = '<section class="kp-demo-cart"><h1>Оформление заказа</h1><p>Корзина пуста.</p><p><a class="btn btn--coral" href="' + ROOT + 'shop/index.html">Выбрать игрушку</a></p></section>'; return; }
    main.innerHTML = '<section class="kp-demo-cart"><h1>Оформление заказа</h1>' +
      '<p class="kp-demo-note">Демо: поля заполнены тестовыми данными и заблокированы — в превью ничего не вводится, не отправляется и не сохраняется.</p>' +
      '<form class="kp-checkout"><label>Имя <input value="Тест Покупатель" readonly></label><label>Телефон <input value="+7 700 000 00 00" readonly></label><label>Адрес <input value="г. Алматы, ул. Тестовая, 1 (демо)" readonly></label>' +
      '<p><strong>Способ получения:</strong> ' + esc(t.ship ? t.ship.title : '') + '</p><p><strong>Оплата:</strong> ' + esc((D.payment && D.payment.test_title) || 'Демонстрационная оплата') + '</p>' +
      '<dl><dt>Товары</dt><dd>' + money(t.sub) + '</dd>' + (t.disc ? '<dt>Скидка</dt><dd>−' + money(t.disc) + '</dd>' : '') + '<dt>Доставка</dt><dd>' + (t.ship && t.ship.cost ? money(t.ship.cost) : 'бесплатно') + '</dd><dt>Итого</dt><dd><strong>' + money(t.total) + '</strong></dd></dl>' +
      '<button class="btn btn--coral btn--block" type="submit">Подтвердить демо-заказ</button></form></section>';
    main.querySelector('.kp-checkout').onsubmit = function (e) {
      e.preventDefault();
      var no = 'ДЕМО-' + String(Date.now()).slice(-6);
      save([]);
      try { localStorage.removeItem(CKEY); } catch (x) { /* */ }
      main.innerHTML = '<section class="kp-demo-cart"><h1>Спасибо! Демо-заказ оформлен</h1><p>Номер: <strong>' + no + '</strong>. Сумма: <strong>' + money(t.total) + '</strong>.</p>' +
        '<p>Это демонстрация: заказ не отправлен в магазин, деньги не списаны, данные не сохранены. На рабочем стенде заказ создаётся на сервере и виден менеджеру в кабинете.</p>' +
        '<p><a class="btn btn--mint" href="' + ROOT + 'index.html">На главную</a></p></section>';
      main.querySelector('h1').focus && main.querySelector('h1').setAttribute('tabindex', '-1');
    };
  }

  updateCount();
  if (C.page === 'cart/index.html') renderCart();
  if (C.page === 'checkout/index.html') renderCheckout();
  catalogPage();
})();
