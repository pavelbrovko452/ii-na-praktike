/* SHOP-023/024: публичный DEMO LIZZA — витрина, корзина, демонстрационный заказ и оплата.
 * SHOP-024: управления товарами в публичном DEMO нет — ни интерфейса, ни кода; каталог только исходный (catalog.js).
 * Всё состояние посетителя — только в его браузере (localStorage): сервер отдаёт неизменяемые файлы, общего
 * изменяемого состояния нет, поэтому изменения одного посетителя не видны другому и не касаются настоящего LIZZA.
 * Деньги — целые тенге (Number.isSafeInteger), без дробей и округлений. Платёжные сервисы не вызываются.
 * Разметка строится только через textContent/атрибуты (без innerHTML с данными) — защита от XSS. */
(function () {
	'use strict';
	var CAT = window.LZ_CATALOG, CFG = window.LZ_CONFIG || {};
	var KEY = 'lzd1', MAX_QTY = 99;
	var view = document.querySelector('[data-view]'), hero = document.getElementById('hero');

	/* ---------- состояние посетителя ---------- */
	var mem = null;
	function fresh() { return { v: 1, cart: [], orders: [], seq: 0, draft: null, delivery: 'pickup' }; }
	function load() {
		if (mem) { return mem; }
		var s = null;
		try { s = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
		mem = s && s.v === 1 ? s : fresh();
		['cart', 'orders'].forEach(function (k) { if (!Array.isArray(mem[k])) { mem[k] = []; } });
		delete mem.edits; delete mem.added;   // SHOP-024: прежние правки каталога из браузера не применяются
		return mem;
	}
	function save() { try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* приватный режим: только в памяти вкладки */ } }

	/* ---------- деньги: только целые тенге ---------- */
	function int(v) { return typeof v === 'number' && Number.isSafeInteger(v) ? v : NaN; }
	function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸'; }

	/* ---------- товары: исходный каталог + правки и новые товары этого посетителя ---------- */
	function products() { return CAT.products; }   // SHOP-024: только исходный каталог, изменить его из браузера нельзя
	function product(id) { var all = products(); for (var i = 0; i < all.length; i++) { if (all[i].id === id) { return all[i]; } } return null; }
	function unitPrice(p) { return int(p.price); }
	function salePrice(p) { return p.sale === null || p.sale === undefined ? int(p.price) : int(p.sale); }
	function sold(pid, color, size) {   // продано посетителю в ОПЛАЧЕННЫХ демо-заказах
		var n = 0;
		load().orders.forEach(function (o) { if (o.status === 'paid') { o.items.forEach(function (it) { if (it.pid === pid && it.color === color && it.size === size) { n += it.qty; } }); } });
		return n;
	}
	function avail(p, color, size) {
		var base = p && p.stock ? p.stock[color + '|' + size] : undefined;
		if (!Number.isSafeInteger(base) || base < 0) { return 0; }
		return Math.max(0, base - sold(p.id, color, size));
	}
	function catName(id) { for (var i = 0; i < CAT.categories.length; i++) { if (CAT.categories[i].id === id) { return CAT.categories[i].name; } } return ''; }

	/* ---------- DOM ---------- */
	function h(tag, attrs) {
		var el = document.createElement(tag);
		if (attrs) {
			Object.keys(attrs).forEach(function (k) {
				var v = attrs[k];
				if (v === null || v === undefined || v === false) { return; }
				if (k === 'text') { el.textContent = v; } else if (k === 'on') { Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); }); } else if (k === 'class') { el.className = v; } else if (k === 'style') { el.style.cssText = v; } else { el.setAttribute(k, v === true ? '' : String(v)); }
			});
		}
		for (var i = 2; i < arguments.length; i++) { add(el, arguments[i]); }
		return el;
	}
	function add(el, c) { if (c === null || c === undefined || c === false) { return; } if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; } el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); }
	function go(hash) { if (location.hash === hash) { render(); } else { location.hash = hash; } }
	var toastT = 0;
	function toast(msg) { var t = document.querySelector('[data-toast]'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600); }
	function priceEl(p, cls) {
		var s = salePrice(p), r = unitPrice(p);
		return h('span', { class: 'price ' + (cls || '') }, s < r ? [h('del', { text: money(r) }), ' ', h('ins', { text: money(s) })] : money(r));
	}
	function photo(p, i, lazy) { var ph = (p.photos || [])[i || 0]; return h('img', { src: ph ? ph.src : 'img/og.jpg', alt: p.name + (i ? ' — фото ' + (i + 1) : ''), width: 640, height: 800, loading: lazy ? 'lazy' : null, decoding: 'async' }); }

	function card(p) {
		var any = false;
		p.colors.forEach(function (c) { p.sizes.forEach(function (s) { if (avail(p, c, s) > 0) { any = true; } }); });
		return h('li', { class: 'product lzd-card' },
			h('a', { href: '#/p/' + encodeURIComponent(p.id), class: 'woocommerce-LoopProduct-link' },
				h('div', { class: 'lzc-cover' }, photo(p, 0, true), p.photos.length > 1 ? h('span', { class: 'lzd-count', text: p.photos.length + ' фото' }) : null, salePrice(p) < unitPrice(p) ? h('span', { class: 'onsale', text: 'Скидка' }) : null),
				h('h2', { class: 'woocommerce-loop-product__title', text: p.name }),
				h('span', { class: 'card-attrs', text: p.sizes.join(' · ') + (p.colors.length > 1 ? ' — ' + p.colors.length + ' цвета' : ' — ' + p.colors[0]) }),
				priceEl(p),
				any ? null : h('span', { class: 'stock out-of-stock', text: 'Нет в наличии' })));
	}
	function grid(list) {
		if (!list.length) { return h('div', { class: 'lz-empty' }, h('p', { text: 'Ничего не найдено. Попробуйте другую категорию или запрос.' })); }
		return h('ul', { class: 'products lzd-grid' }, list.map(card));
	}
	function chips(active) {
		var used = {}; products().forEach(function (p) { used[p.category] = true; });
		return h('nav', { class: 'lz-chips lzd-chips', 'aria-label': 'Категории' }, h('div', { class: 'lz-chips__row' },
			h('a', { class: 'lz-chip', href: '#/catalog', 'aria-pressed': active ? 'false' : 'true', text: 'Все' }),
			CAT.categories.filter(function (c) { return used[c.id]; }).map(function (c) { return h('a', { class: 'lz-chip', href: '#/c/' + c.id, 'aria-pressed': active === c.id ? 'true' : 'false', text: c.name }); })));
	}
	function searchBox(q) {
		var inp = h('input', { class: 'lz-search__input', type: 'search', name: 'q', maxlength: 60, placeholder: 'Что вы ищете?', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Поиск товаров', value: q || '' });
		return h('form', { class: 'lz-search lzd-search', role: 'search', on: { submit: function (e) { e.preventDefault(); go('#/search/' + encodeURIComponent(inp.value.trim().slice(0, 60))); } } },
			h('span', { class: 'lz-search__icon', 'aria-hidden': 'true', text: '⌕' }), inp, h('button', { class: 'btn lzd-btn-sm', type: 'submit', text: 'Найти' }));
	}

	/* ---------- страницы ---------- */
	function pageHome() {
		return [
			h('section', { class: 'lz-all' }, h('div', { class: 'lz-wrap' },
				searchBox(''), chips(''),
				h('h2', { text: 'Все товары' }),
				h('p', { class: 'lz-all__sub', text: '15 демонстрационных моделей: выберите цвет и размер, оформите заказ и пройдите демо-оплату.' }),
				grid(products()))),
			promo()
		];
	}
	function promo() {
		return h('section', { class: 'lzd-promo' }, h('div', { class: 'lz-wrap' },
			h('h2', { text: 'Это демонстрация интернет-магазина' }),
			h('p', { text: 'Каталог, выбор цвета и размера, корзина и оформление заказа работают как в настоящем магазине. Оплата демонстрационная — деньги не списываются.' }),
			h('p', { class: 'lzd-actions' }, h('a', { class: 'btn', href: '#/want', text: 'Хочу такой интернет-магазин' }))));
	}
	function pageCatalog(cid) {
		var list = products().filter(function (p) { return !cid || p.category === cid; });
		return h('section', { class: 'lz-all' }, h('div', { class: 'lz-wrap' }, chips(cid), h('h1', { class: 'lzd-h1', text: cid ? catName(cid) || 'Каталог' : 'Весь каталог' }), grid(list)));
	}
	function pageSearch(q) {
		var n = q.toLowerCase(), list = !n ? [] : products().filter(function (p) { return (p.name + ' ' + catName(p.category) + ' ' + p.colors.join(' ') + ' ' + (p.desc || '')).toLowerCase().indexOf(n) >= 0; });
		return h('section', { class: 'lz-all' }, h('div', { class: 'lz-wrap' }, h('h1', { class: 'lzd-h1', text: 'Поиск' }), searchBox(q),
			q ? h('p', { class: 'lz-all__sub', 'data-search-result': '', text: 'По запросу «' + q + '»: ' + list.length }) : null, q ? grid(list) : null));
	}

	function pageProduct(id) {
		var p = product(id);
		if (!p) { return notFound(); }
		var color = p.colors[0], size = null, qty = 1, idx = 0;
		var firstFree = p.sizes.filter(function (s) { return avail(p, color, s) > 0; })[0];
		size = firstFree || null;
		var track = h('div', { class: 'lzd-gal__track', tabindex: 0, 'aria-label': 'Фотографии товара' }, p.photos.map(function (ph, i) { return h('figure', { class: 'lzd-gal__item' }, photo(p, i, i > 0)); }));
		var dots = h('div', { class: 'lzd-gal__dots' }, p.photos.length > 1 ? p.photos.map(function (ph, i) { return h('button', { type: 'button', 'aria-label': 'Фото ' + (i + 1), 'data-dot': i, on: { click: function () { idx = i; track.scrollTo({ left: track.clientWidth * i, behavior: 'smooth' }); mark(); } } }); }) : null);
		function mark() { Array.prototype.forEach.call(dots.children, function (d, i) { d.setAttribute('aria-current', i === idx ? 'true' : 'false'); }); }
		track.addEventListener('scroll', function () { var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== idx) { idx = i; mark(); } }, { passive: true });
		var colorBox = h('div', { class: 'lzd-opts', role: 'group', 'aria-label': 'Цвет' }), sizeBox = h('div', { class: 'lzd-opts', role: 'group', 'aria-label': 'Размер' });
		var stockEl = h('p', { class: 'stock', 'data-stock': '' }), qtyEl = h('output', { class: 'lzd-qty__n', 'data-qty': '', text: '1' });
		var addBtn = h('button', { class: 'single_add_to_cart_button button lzd-add', type: 'button', 'data-add': '', text: 'В корзину' });
		var colorLbl = h('span', { class: 'lzd-optname', 'data-color-name': '' }), sizeLbl = h('span', { class: 'lzd-optname', 'data-size-name': '' });
		function draw() {
			colorBox.textContent = ''; sizeBox.textContent = '';
			p.colors.forEach(function (c) {
				var free = p.sizes.some(function (s) { return avail(p, c, s) > 0; });
				colorBox.appendChild(h('button', { type: 'button', class: 'lzd-swatch' + (free ? '' : ' is-out'), 'aria-pressed': c === color ? 'true' : 'false', 'aria-label': c + (free ? '' : ' — нет в наличии'), 'data-color': c, title: c, on: { click: function () { color = c; if (size && avail(p, color, size) < 1) { size = p.sizes.filter(function (s) { return avail(p, color, s) > 0; })[0] || null; } qty = 1; draw(); } } },
					h('span', { class: 'lzd-swatch__dot', style: 'background:' + (CAT.colors[c] || '#ccc') })));
			});
			p.sizes.forEach(function (s) {
				var n = avail(p, color, s);
				sizeBox.appendChild(h('button', { type: 'button', class: 'lzd-size' + (n > 0 ? '' : ' is-out'), 'aria-pressed': s === size ? 'true' : 'false', disabled: n > 0 ? null : true, 'data-size': s, 'aria-label': 'Размер ' + s + (n > 0 ? '' : ' — нет в наличии'), on: { click: function () { size = s; qty = 1; draw(); } } }, s));
			});
			colorLbl.textContent = color; sizeLbl.textContent = size || 'нет в наличии в этом цвете';
			var n = size ? avail(p, color, size) : 0;
			if (qty > n) { qty = Math.max(1, n); }
			qtyEl.textContent = String(qty);
			stockEl.textContent = n > 0 ? (n <= 2 ? 'Осталось ' + n + ' шт. (демо-остаток)' : 'В наличии: ' + n + ' шт. (демо-остаток)') : 'Нет в наличии';
			stockEl.className = 'stock ' + (n > 0 ? 'in-stock' : 'out-of-stock');
			addBtn.disabled = !(size && n > 0);
		}
		function step(d) { var n = size ? avail(p, color, size) : 0; var v = qty + d; if (v >= 1 && v <= Math.min(n, MAX_QTY)) { qty = v; qtyEl.textContent = String(qty); } }
		addBtn.addEventListener('click', function () {
			var r = cartAdd(p.id, color, size, qty);
			toast(r.ok ? 'Добавлено в корзину: ' + p.name + ', ' + color + ', ' + size : r.msg);
			updateCount();
		});
		draw(); mark();
		return h('section', { class: 'single-product lzd-product' }, h('div', { class: 'lz-wrap lzd-product__grid' },
			h('div', { class: 'lzd-gal' }, track, dots),
			h('div', { class: 'summary' },
				h('p', { class: 'lzd-crumb' }, h('a', { href: '#/c/' + p.category, text: catName(p.category) })),
				h('h1', { class: 'product_title', text: p.name }),
				priceEl(p, 'lzd-price'),
				p.desc ? h('p', { class: 'woocommerce-product-details__short-description', text: p.desc }) : null,
				h('p', { class: 'lzd-label' }, 'Цвет: ', colorLbl), colorBox,
				h('p', { class: 'lzd-label' }, 'Размер: ', sizeLbl), sizeBox, stockEl,
				h('div', { class: 'lzd-buy' },
					h('div', { class: 'lzd-qty', role: 'group', 'aria-label': 'Количество' }, h('button', { type: 'button', 'aria-label': 'Меньше', 'data-minus': '', text: '−', on: { click: function () { step(-1); } } }), qtyEl, h('button', { type: 'button', 'aria-label': 'Больше', 'data-plus': '', text: '+', on: { click: function () { step(1); } } })),
					addBtn),
				h('p', { class: 'lzd-small', text: 'Демонстрационный товар: цена и остаток условные.' }))));
	}

	/* ---------- корзина ---------- */
	function cartAdd(pid, color, size, qty) {
		var p = product(pid), st = load();
		if (!p || p.colors.indexOf(color) < 0 || p.sizes.indexOf(size) < 0) { return { ok: false, msg: 'Выберите цвет и размер' }; }
		if (!Number.isSafeInteger(qty) || qty < 1) { return { ok: false, msg: 'Неверное количество' }; }
		var k = pid + '|' + color + '|' + size, line = st.cart.filter(function (l) { return l.k === k; })[0];
		var have = line ? line.qty : 0, n = avail(p, color, size);
		if (have + qty > n || have + qty > MAX_QTY) { return { ok: false, msg: 'Больше нет в наличии: доступно ' + Math.max(0, n - have) + ' шт.' }; }
		if (line) { line.qty += qty; } else { st.cart.push({ k: k, qty: qty }); }
		save(); return { ok: true };
	}
	function lines() {   // строки корзины с проверкой: товар/вариация существуют, количество ≤ остатку
		return load().cart.map(function (l) {
			var a = String(l.k).split('|'), p = product(a[0]), color = a[1], size = a[2];
			var ok = !!p && p.colors.indexOf(color) >= 0 && p.sizes.indexOf(size) >= 0;
			var n = ok ? avail(p, color, size) : 0, qty = Number.isSafeInteger(l.qty) && l.qty > 0 ? l.qty : 0;
			return { k: l.k, p: p, color: color, size: size, qty: qty, n: n, ok: ok && qty >= 1 && qty <= n };
		});
	}
	function totals(ls, delId) {
		var sub = 0, disc = 0;
		ls.forEach(function (l) { if (l.ok) { sub += unitPrice(l.p) * l.qty; disc += (unitPrice(l.p) - salePrice(l.p)) * l.qty; } });
		var del = CAT.delivery.filter(function (d) { return d.id === delId; })[0] || CAT.delivery[0];
		var total = sub - disc + del.price;
		if (!Number.isSafeInteger(total) || disc < 0 || disc > sub || total < 0) { throw new Error('нарушен денежный инвариант'); }
		return { sub: sub, disc: disc, del: del, total: total };
	}
	function setQty(k, q) {
		var st = load(), l = st.cart.filter(function (x) { return x.k === k; })[0];
		if (!l) { return; }
		var x = lines().filter(function (y) { return y.k === k; })[0];
		if (q < 1) { st.cart = st.cart.filter(function (y) { return y.k !== k; }); } else if (x && q <= Math.min(x.n, MAX_QTY)) { l.qty = q; } else { toast('Больше нет в наличии'); }
		save(); updateCount(); render();
	}
	function sumRows(t) {
		return h('dl', { class: 'lzd-sum', 'data-totals': '' },
			h('dt', { text: 'Товары' }), h('dd', { 'data-subtotal': t.sub, text: money(t.sub) }),
			h('dt', { text: 'Скидка' }), h('dd', { 'data-discount': t.disc, text: t.disc ? '−' + money(t.disc) : money(0) }),
			h('dt', { text: 'Получение' }), h('dd', { 'data-delivery': t.del.price, text: t.del.price ? money(t.del.price) : 'бесплатно' }),
			h('dt', { class: 'lzd-sum__total', text: 'Итого' }), h('dd', { class: 'lzd-sum__total', 'data-total': t.total, text: money(t.total) }));
	}
	function pageCart() {
		var st = load(), ls = lines();
		if (!ls.length) { return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: 'Корзина' }), h('p', { text: 'Корзина пуста.' }), h('a', { class: 'btn', href: '#/catalog', text: 'Перейти в каталог' })); }
		var t = totals(ls, st.delivery);
		return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: 'Корзина' }),
			h('ul', { class: 'lzd-lines' }, ls.map(function (l) {
				return h('li', { class: 'lzd-line' + (l.ok ? '' : ' is-bad'), 'data-line': l.k },
					l.p ? photo(l.p, 0, true) : h('span'),
					h('div', null, h('b', { text: l.p ? l.p.name : 'Товар удалён' }), h('span', { class: 'lzd-small', text: l.color + ', ' + l.size }),
						l.ok ? (l.p ? priceEl(l.p) : null) : h('span', { class: 'stock out-of-stock', text: 'Нет в наличии в таком количестве — уменьшите или удалите' })),
					h('div', { class: 'lzd-qty' }, h('button', { type: 'button', 'aria-label': 'Меньше', 'data-minus': '', text: '−', on: { click: function () { setQty(l.k, l.qty - 1); } } }), h('output', { 'data-qty': '', text: String(l.qty) }), h('button', { type: 'button', 'aria-label': 'Больше', 'data-plus': '', text: '+', on: { click: function () { setQty(l.k, l.qty + 1); } } })),
					h('button', { type: 'button', class: 'lzd-link', 'data-remove': '', text: 'Удалить', on: { click: function () { setQty(l.k, 0); } } }));
			})),
			h('fieldset', { class: 'lzd-delivery' }, h('legend', { text: 'Способ получения (демо)' }), CAT.delivery.map(function (d) {
				return h('label', null, h('input', { type: 'radio', name: 'del', value: d.id, checked: st.delivery === d.id, on: { change: function () { st.delivery = d.id; save(); render(); } } }), ' ' + d.name + ' — ' + (d.price ? money(d.price) : 'бесплатно'));
			})),
			sumRows(t),
			h('button', { class: 'btn lzd-wide', type: 'button', 'data-checkout': '', disabled: ls.every(function (l) { return l.ok; }) ? null : true, text: 'Оформить заказ', on: { click: function () { go('#/checkout'); } } }));
	}
	function pageCheckout() {
		var st = load(), ls = lines();
		if (!ls.length) { return pageCart(); }
		if (!ls.every(function (l) { return l.ok; })) { return pageCart(); }
		if (!st.draft) { st.draft = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); save(); }
		var t = totals(ls, st.delivery);
		var name = h('input', { type: 'text', maxlength: 40, autocomplete: 'off', placeholder: 'Например: Гость DEMO', 'aria-label': 'Имя (необязательно)' });
		return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: 'Оформление заказа' }),
			h('p', { class: 'lzd-note', text: 'Телефон, адрес, ФИО и банковские данные не нужны — это демонстрация. Заказ не передаётся в доставку.' }),
			h('label', { class: 'lzd-field' }, 'Имя для заказа (необязательно)', name),
			h('ul', { class: 'lzd-lines lzd-lines--short' }, ls.map(function (l) { return h('li', null, l.p.name + ', ' + l.color + ', ' + l.size + ' × ' + l.qty + ' — ' + money(salePrice(l.p) * l.qty)); })),
			h('p', { text: 'Получение: ' + t.del.name }), sumRows(t),
			h('button', { class: 'btn lzd-wide', type: 'button', 'data-place': '', text: 'Подтвердить заказ', on: { click: function () { var o = placeOrder(name.value); if (o) { go('#/pay/' + o.id); } } } }));
	}
	function placeOrder(nm) {
		var st = load(), ls = lines();
		var ex = st.orders.filter(function (o) { return st.draft && o.draft === st.draft; })[0];
		if (ex) { return ex; }   // повторное нажатие / обновление — тот же заказ, без дубля
		if (!ls.length || !ls.every(function (l) { return l.ok; })) { toast('Проверьте корзину'); return null; }
		var t = totals(ls, st.delivery);
		st.seq += 1;
		var o = { id: 'o' + st.seq + '-' + st.draft.slice(1, 7), n: 'D-' + (1000 + st.seq), draft: st.draft, name: String(nm || '').trim().slice(0, 40) || 'Гость DEMO',
			items: ls.map(function (l) { return { pid: l.p.id, name: l.p.name, color: l.color, size: l.size, qty: l.qty, unit: unitPrice(l.p), price: salePrice(l.p) }; }),
			sub: t.sub, disc: t.disc, delivery: { id: t.del.id, name: t.del.name, price: t.del.price }, total: t.total, status: 'awaiting', created: new Date().toISOString() };
		st.orders.push(o); st.cart = []; st.draft = null; save(); updateCount();
		return o;
	}
	function order(id) { return load().orders.filter(function (o) { return o.id === id; })[0] || null; }
	function statusText(s) { return { awaiting: 'Ожидает оплаты', paid: 'Оплачен (демо)', declined: 'Оплата отклонена' }[s] || s; }
	function pagePay(id) {
		var o = order(id);
		if (!o) { return notFound(); }
		if (o.status === 'paid') { return pageOrder(id); }
		return h('section', { class: 'lz-wrap lzd-page lzd-pay' }, h('h1', { class: 'lzd-h1', text: 'Оплата заказа ' + o.n }),
			h('p', { class: 'lzd-pay__warn', role: 'note', text: 'Демонстрационная оплата. Деньги не списываются.' }),
			o.status === 'declined' ? h('p', { class: 'stock out-of-stock', 'data-declined': '', text: 'Оплата отклонена (демо). Можно попробовать ещё раз.' }) : null,
			h('p', null, 'К оплате: ', h('b', { 'data-total': o.total, text: money(o.total) })),
			h('p', { class: 'lzd-small', text: 'Здесь в настоящем магазине откроется оплата через Kaspi. В демонстрации платёжные сервисы не вызываются.' }),
			h('p', { class: 'lzd-actions' },
				h('button', { class: 'btn', type: 'button', 'data-pay-ok': '', text: 'Оплатить (демо — успешно)', on: { click: function () { payOrder(o.id, true); } } }), ' ',
				h('button', { class: 'btn btn--ghost', type: 'button', 'data-pay-fail': '', text: 'Отклонить оплату (демо)', on: { click: function () { payOrder(o.id, false); } } })));
	}
	function payOrder(id, ok) {
		var st = load(), o = order(id);
		if (!o || o.status === 'paid') { go('#/order/' + id); return; }   // повтор — без второй оплаты и списания
		if (!ok) { o.status = 'declined'; save(); render(); return; }
		for (var i = 0; i < o.items.length; i++) {   // остаток мог измениться в «управлении» — проверка до оплаты
			var it = o.items[i], p = product(it.pid);
			if (!p || avail(p, it.color, it.size) < it.qty) { toast('Товара «' + it.name + '» больше нет в таком количестве — оплата не выполнена'); return; }
		}
		o.status = 'paid'; o.paidAt = new Date().toISOString(); save();   // остаток уменьшается ровно один раз — по оплаченному заказу
		go('#/order/' + id);
	}
	function pageOrder(id) {
		var o = order(id);
		if (!o) { return notFound(); }
		return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: o.status === 'paid' ? 'Спасибо! Заказ ' + o.n + ' оформлен' : 'Заказ ' + o.n }),
			h('p', { 'data-order-status': o.status, text: 'Статус: ' + statusText(o.status) + (o.status === 'paid' ? '. Деньги не списывались — это демонстрация.' : '') }),
			h('p', { text: 'Получатель: ' + o.name + '. Получение: ' + o.delivery.name + '.' }),
			h('ul', { class: 'lzd-lines lzd-lines--short' }, o.items.map(function (it) { return h('li', null, it.name + ', ' + it.color + ', ' + it.size + ' × ' + it.qty + ' — ' + money(it.price * it.qty)); })),
			sumRows({ sub: o.sub, disc: o.disc, del: o.delivery, total: o.total }),
			o.status !== 'paid' ? h('a', { class: 'btn', href: '#/pay/' + o.id, text: 'Перейти к оплате' }) : null, ' ',
			h('a', { class: 'btn btn--ghost', href: '#/catalog', text: 'Продолжить покупки' }), promo());
	}
	function pageOrders() {
		var os = load().orders.slice().reverse();
		return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: 'Мои демо-заказы' }),
			os.length ? h('ul', { class: 'lzd-lines lzd-lines--short' }, os.map(function (o) { return h('li', null, h('a', { href: '#/order/' + o.id, text: o.n }), ' — ' + statusText(o.status) + ' — ' + money(o.total)); })) : h('p', { text: 'Заказов пока нет.' }), resetBtn());
	}

	/* ---------- сброс демонстрации (корзина и демо-заказы этого браузера) ---------- */
	function resetBtn() {
		return h('button', { class: 'btn btn--ghost', type: 'button', 'data-reset': '', text: 'Сбросить демонстрацию', on: { click: function () { mem = fresh(); try { window.localStorage.removeItem(KEY); } catch (e) { /* нет хранилища */ } updateCount(); toast('Демонстрация сброшена: корзина и демо-заказы очищены'); go('#/'); } } });
	}

	function pageWant() {
		var u = String(CFG.contactUrl || ''), okUrl = /^https:\/\/(wa\.me|t\.me|api\.whatsapp\.com)\/[A-Za-z0-9_?=&%+\/.-]{1,200}$/.test(u);
		return h('section', { class: 'lz-wrap lzd-page lzd-want' }, h('h1', { class: 'lzd-h1', text: 'Хочу такой интернет-магазин' }),
			h('p', { text: 'Этот магазин сделан «ИИ на практике»: витрина под ваш бренд, карточки с цветами и размерами, корзина, оформление заказа и кабинет управления товарами с телефона.' }),
			h('p', null, h('b', { text: 'Интернет-магазин — от 150 000 ₸.' }), ' Подключение оплаты, доставки, учёта и других интеграций оценивается отдельно, в зависимости от задачи.'),
			okUrl ? h('p', null, h('a', { class: 'btn', href: u, rel: 'noopener', target: '_blank', 'data-contact': '', text: String(CFG.contactLabel || 'Написать «ИИ на практике»') }))
				: h('p', { class: 'lzd-note', 'data-no-contact': '', text: 'Контакт для заказа сообщит человек, который отправил вам эту ссылку.' }),
			h('p', null, h('a', { class: 'btn btn--ghost', href: '#/', text: 'Вернуться в магазин' })));
	}
	function notFound() { return h('section', { class: 'lz-wrap lzd-page' }, h('h1', { class: 'lzd-h1', text: 'Страница не найдена' }), h('a', { class: 'btn', href: '#/', text: 'На главную' })); }

	/* ---------- маршрутизация, шапка, меню ---------- */
	function updateCount() {
		var n = 0; load().cart.forEach(function (l) { n += Number.isSafeInteger(l.qty) ? l.qty : 0; });
		Array.prototype.forEach.call(document.querySelectorAll('[data-cart-count]'), function (el) { el.textContent = String(n); el.hidden = n === 0; });
	}
	function render() {
		var r = decodeURIComponent((location.hash || '#/').slice(1)).split('/').filter(Boolean), a = r[0] || '', b = r.slice(1).join('/');
		var out;
		try {
			out = a === '' ? pageHome() : a === 'catalog' ? pageCatalog('') : a === 'c' ? pageCatalog(b) : a === 'search' ? pageSearch(b) : a === 'p' ? pageProduct(b)
				: a === 'cart' ? pageCart() : a === 'checkout' ? pageCheckout() : a === 'pay' ? pagePay(b) : a === 'order' ? pageOrder(b) : a === 'orders' ? pageOrders()
				: a === 'want' ? pageWant() : notFound();
		} catch (e) { out = h('section', { class: 'lz-wrap lzd-page' }, h('p', { class: 'woocommerce-error', text: 'Ошибка демонстрации: ' + e.message }), resetBtn()); }
		hero.hidden = a !== '';
		view.textContent = ''; add(view, out);
		var tab = a === '' ? 'home' : (a === 'catalog' || a === 'c' || a === 'p') ? 'catalog' : a === 'search' ? 'search' : (a === 'cart' || a === 'checkout') ? 'cart' : '';
		Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (t) { if (t.getAttribute('data-tab') === tab) { t.setAttribute('aria-current', 'page'); } else { t.removeAttribute('aria-current'); } });
		document.title = (a === '' ? 'LIZZA — демонстрационный интернет-магазин' : (view.querySelector('h1') || {}).textContent + ' · LIZZA DEMO') + ' · «ИИ на практике»';
		if (a !== '') { window.scrollTo(0, 0); }
		updateCount();
	}
	var drawer = document.getElementById('site-drawer'), opener = document.querySelector('[data-drawer-open]');
	function setDrawer(open) { drawer.classList.toggle('is-open', open); drawer.setAttribute('aria-hidden', open ? 'false' : 'true'); opener.setAttribute('aria-expanded', open ? 'true' : 'false'); document.body.classList.toggle('drawer-open', open); }
	opener.addEventListener('click', function () { setDrawer(true); });
	Array.prototype.forEach.call(document.querySelectorAll('[data-drawer-close]'), function (b) { b.addEventListener('click', function () { setDrawer(false); }); });
	drawer.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) { setDrawer(false); } });
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setDrawer(false); } });
	var dc = document.querySelector('[data-drawer-cats]');
	CAT.categories.forEach(function (c) { dc.appendChild(h('li', null, h('a', { href: '#/c/' + c.id, text: c.name }))); });
	/* статичные ссылки шапки и меню: обычный адрес ?route=…, внутри демо — переход по hash без перезагрузки */
	var qRoute = new URLSearchParams(location.search).get('route');
	if (qRoute !== null && /^\/[a-z0-9\/-]*$/.test(qRoute)) { history.replaceState(null, '', location.pathname + '#' + qRoute); }
	document.addEventListener('click', function (e) {
		var a = e.target.closest && e.target.closest('a[href^="index.html?route="]');
		if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { return; }
		var r = new URLSearchParams(a.search).get('route') || '/';
		e.preventDefault(); go('#' + r);
	});
	window.addEventListener('hashchange', render);
	window.addEventListener('storage', function (e) { if (e.key === KEY) { mem = null; render(); } });   // другая вкладка этого же посетителя
	render();

	/* ---------- живая обложка: только после загрузки, без анимации при «уменьшить движение» и экономии трафика ---------- */
	window.addEventListener('load', function () {
		var c = navigator.connection || {};
		if ((window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || c.saveData) { return; }
		var box = hero.querySelector('.lz-hero__media'), img = box.querySelector('img');
		var v = h('video', { muted: true, playsinline: true, loop: true, preload: 'none', poster: 'img/hero.jpg', 'aria-hidden': 'true', class: 'lzd-hero-video' });
		v.muted = true;
		v.addEventListener('playing', function () { img.style.visibility = 'hidden'; });
		v.addEventListener('error', function () { v.remove(); img.style.visibility = ''; });
		v.src = 'img/hero.mp4'; box.appendChild(v);
		var pr = v.play(); if (pr && pr.catch) { pr.catch(function () { v.remove(); img.style.visibility = ''; }); }
	});
}());
