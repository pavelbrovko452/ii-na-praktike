/* Капитошка — поведение темы. Без зависимостей и внешних запросов; весь контент и формы работают и без JS. */
(function () {
	'use strict';

	var D = window.kapitoshkaData || { i18n: {} };
	var T = D.i18n || {};
	var root = document.documentElement;
	var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var desktop = window.matchMedia('(min-width: 1024px)');
	var tablet = window.matchMedia('(min-width: 768px)');

	function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
	function qsa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
	function el(tag, cls, text) {
		var n = document.createElement(tag);
		if (cls) { n.className = cls; }
		if (text !== undefined && text !== null) { n.textContent = text; }
		return n;
	}
	function debounce(fn, ms) {
		var t;
		return function () {
			var a = arguments, c = this;
			window.clearTimeout(t);
			t = window.setTimeout(function () { fn.apply(c, a); }, ms);
		};
	}
	function pop(node, cls) {
		if (!node || reduce) { return; }
		node.classList.remove(cls);
		void node.offsetWidth;
		node.classList.add(cls);
		window.setTimeout(function () { node.classList.remove(cls); }, 320);
	}
	function focusables(container) {
		return qsa('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])', container).filter(function (n) {
			return n.offsetParent !== null || n === document.activeElement;
		});
	}
	function trapTab(e, container) {
		if (e.key !== 'Tab') { return; }
		var f = focusables(container);
		if (!f.length) { return; }
		var first = f[0], last = f[f.length - 1];
		if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
		else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
	}

	/* ---------- Шапка: тень при прокрутке ---------- */
	function initHeader() {
		var header = qs('[data-header]');
		if (!header) { return; }
		function update() { header.classList.toggle('is-compact', window.scrollY > 8); }
		window.addEventListener('scroll', update, { passive: true });
		update();
	}

	/* ---------- Меню-лист (телефон) ---------- */
	function initMenu() {
		var toggle = qs('[data-menu-toggle]');
		var sheet = qs('[data-menu-sheet]');
		if (!toggle || !sheet) { return; }
		var last = null;
		function isOpen() { return root.classList.contains('menu-open'); }
		function open() {
			last = document.activeElement;
			root.classList.add('menu-open');
			toggle.setAttribute('aria-expanded', 'true');
			var s = qs('input[type="search"]', sheet);
			window.setTimeout(function () { (s || focusables(sheet)[0] || sheet).focus({ preventScroll: true }); }, reduce ? 0 : 60);
		}
		function shut(restore) {
			root.classList.remove('menu-open');
			toggle.setAttribute('aria-expanded', 'false');
			if (restore !== false) { (last || toggle).focus(); }
		}
		toggle.addEventListener('click', function () { if (isOpen()) { shut(); } else { open(); } });
		qsa('[data-menu-close]', sheet).forEach(function (b) { b.addEventListener('click', function () { shut(); }); });
		document.addEventListener('keydown', function (e) {
			if (!isOpen()) { return; }
			if (e.key === 'Escape') { shut(); return; }
			trapTab(e, sheet);
		});
		sheet.addEventListener('click', function (e) {
			if (e.target.closest && e.target.closest('a[href]')) { shut(false); }
		});
		desktop.addEventListener('change', function () { if (desktop.matches) { shut(false); } });
	}

	/* ---------- Поиск: панель под шапкой ---------- */
	function initSearch() {
		var btn = qs('[data-search-toggle]');
		var panel = qs('[data-search-panel]');
		if (!btn || !panel) { return; }
		function set(open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			panel.classList.toggle('is-open', open);
			if (open) { var i = qs('input[type="search"]', panel); if (i) { i.focus(); } }
		}
		btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
		});
	}

	/* ---------- Обложка: пауза анимации ---------- */
	function initHero() {
		var btn = qs('[data-hero-toggle]');
		var svg = qs('.kp-hero');
		if (!btn || !svg) { return; }
		var text = qs('[data-hero-toggle-text]', btn);
		btn.addEventListener('click', function () {
			var paused = svg.classList.toggle('is-paused');
			btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
			if (text) { text.textContent = paused ? btn.getAttribute('data-label-play') : btn.getAttribute('data-label-stop'); }
		});
	}

	/* ---------- Избранное (localStorage, без персональных данных) ---------- */
	var FAV_KEY = 'kp_favorites';
	function favLoad() {
		try {
			var a = JSON.parse(window.localStorage.getItem(FAV_KEY) || '[]');
			return Array.isArray(a) ? a.map(Number).filter(function (n) { return n > 0 && isFinite(n); }) : [];
		} catch (e) { return []; }
	}
	function favSave(list) {
		try { window.localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) { /* хранилище недоступно */ }
	}
	function favHas(id) { return favLoad().indexOf(Number(id)) !== -1; }
	function favToggle(id) {
		id = Number(id);
		var list = favLoad();
		var i = list.indexOf(id);
		if (i === -1) { list.unshift(id); } else { list.splice(i, 1); }
		favSave(list);
		return i === -1;
	}
	function favSync() {
		var list = favLoad();
		qsa('[data-fav-id]').forEach(function (b) {
			var on = list.indexOf(Number(b.getAttribute('data-fav-id'))) !== -1;
			var name = b.getAttribute('data-fav-name') || '';
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
			b.classList.toggle('is-on', on);
			if (b.classList.contains('fav-btn')) {
				b.setAttribute('aria-label', (on ? T.favRemove : T.favAdd) + (name ? ': ' + name : ''));
			}
			var t = qs('.fav-toggle__text', b);
			if (t) { t.textContent = on ? T.favIn : T.favTo; }
		});
		qsa('[data-fav-count]').forEach(function (c) {
			c.textContent = String(list.length);
			c.setAttribute('data-count', String(list.length));
			c.hidden = list.length === 0;
		});
		qsa('[data-fav-link]').forEach(function (a) {
			a.setAttribute('aria-label', list.length ? T.nameFav + ', ' + T.itemsLabel + ': ' + list.length : T.nameFav);
		});
	}
	function initFavorites() {
		favSync();
		document.addEventListener('click', function (e) {
			var b = e.target.closest && e.target.closest('[data-fav-id]');
			if (!b) { return; }
			e.preventDefault();
			favToggle(b.getAttribute('data-fav-id'));
			favSync();
			pop(b, 'is-pop');
			qsa('[data-fav-link] .count-badge').forEach(function (c) { pop(c, 'is-bounce'); });
			document.dispatchEvent(new CustomEvent('kp:favchange'));
		});
		window.addEventListener('storage', function (e) {
			if (e.key === FAV_KEY) { favSync(); document.dispatchEvent(new CustomEvent('kp:favchange')); }
		});
	}

	/* Страница «Избранное»: карточки через Store API WooCommerce. */
	function ageLabel(terms) {
		var lo = 99, hi = 0;
		terms.forEach(function (t) {
			var m = /^(\d+)-(\d+)$/.exec(t.slug);
			if (m) { lo = Math.min(lo, +m[1]); hi = Math.max(hi, +m[2]); }
		});
		if (!hi) { return null; }
		var n10 = hi % 10, n100 = hi % 100;
		var unit = (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) ? T.yearsAlt : T.years;
		return { range: lo + '–' + hi, unit: unit };
	}
	var TONES = {
		'logika-myshlenie': 'mint', 'melkaya-motorika': 'coral', 'konstruktory': 'sky', 'uchimsya-schitat': 'sun',
		'bukvy-rech': 'lilac', 'tvorchestvo': 'pink', 'pamyat-vnimanie': 'lime', 'podarochnye-nabory': 'peach'
	};
	function attrTerms(p, tax) {
		var out = [];
		(p.attributes || []).forEach(function (a) { if (a.taxonomy === tax) { out = a.terms || []; } });
		return out;
	}
	function buildCard(p) {
		var cat = (p.categories && p.categories[0]) ? p.categories[0].slug : '';
		var card = el('article', 'card tone-' + (TONES[cat] || 'mint') + (p.is_in_stock ? '' : ' is-soldout'));
		card.setAttribute('data-product-id', String(p.id));
		var media = el('div', 'card__media');
		var im = p.images && p.images[0];
		if (im) {
			var img = el('img', 'card__img');
			img.src = im.src;
			if (im.srcset) { img.srcset = im.srcset; img.sizes = '(min-width: 1440px) 300px, (min-width: 768px) 30vw, 46vw'; }
			img.alt = im.alt || p.name;
			img.loading = 'lazy';
			img.decoding = 'async';
			media.appendChild(img);
		}
		var age = ageLabel(attrTerms(p, 'pa_age'));
		if (age) {
			var st = el('span', 'sticker');
			st.appendChild(el('b', 'sticker__num', age.range));
			st.appendChild(el('span', 'sticker__unit', age.unit));
			media.appendChild(st);
		}
		var fav = el('button', 'fav-btn');
		fav.type = 'button';
		fav.setAttribute('data-fav-id', String(p.id));
		fav.setAttribute('data-fav-name', p.name);
		fav.setAttribute('aria-pressed', 'false');
		fav.innerHTML = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5C6 16 3.2 12.8 3.2 9.2A4.7 4.7 0 0 1 12 7.2a4.7 4.7 0 0 1 8.8 2C20.8 12.8 18 16 12 20.5Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
		media.appendChild(fav);
		var badges = el('span', 'badges');
		if (!p.is_in_stock) { badges.appendChild(el('span', 'badge badge--out', T.outOfStock)); }
		else if (p.on_sale) { badges.appendChild(el('span', 'badge badge--sale', T.sale)); }
		media.appendChild(badges);
		card.appendChild(media);

		var body = el('div', 'card__body');
		var h = el('h3', 'card__title');
		var a = el('a', 'card__link', p.name);
		a.href = p.permalink;
		h.appendChild(a);
		body.appendChild(h);
		var skills = attrTerms(p, 'pa_skill').slice(0, 2);
		if (skills.length) {
			var ul = el('ul', 'card__skills');
			skills.forEach(function (s) { ul.appendChild(el('li', '', s.name)); });
			body.appendChild(ul);
		}
		var buy = el('div', 'card__buy');
		var price = el('span', 'price');
		price.innerHTML = p.price_html || ''; // разметка цены сформирована самим WooCommerce на сервере
		buy.appendChild(price);
		if (!p.is_in_stock) {
			var dis = el('button', 'btn btn--disabled btn--block', T.outOfStock);
			dis.type = 'button';
			dis.disabled = true;
			buy.appendChild(dis);
		} else if (p.type === 'simple' && p.add_to_cart && p.add_to_cart.url) {
			var add = el('a', 'btn btn--coral btn--block button add_to_cart_button ajax_add_to_cart product_type_simple', T.toCart);
			add.href = p.add_to_cart.url;
			add.setAttribute('data-product_id', String(p.id));
			add.setAttribute('data-quantity', '1');
			add.setAttribute('rel', 'nofollow');
			buy.appendChild(add);
		} else {
			var more = el('a', 'btn btn--ghost btn--block', T.choose);
			more.href = p.permalink;
			buy.appendChild(more);
		}
		body.appendChild(buy);
		card.appendChild(body);
		return card;
	}
	function initFavPage() {
		var rootEl = qs('[data-fav-root]');
		if (!rootEl) { return; }
		var status = qs('[data-fav-status]', rootEl);
		var list = qs('[data-fav-list]', rootEl);
		var empty = qs('[data-fav-empty]', rootEl);
		var token = 0;
		function showEmpty() {
			status.hidden = true;
			list.hidden = true;
			empty.hidden = false;
		}
		function render() {
			var ids = favLoad();
			var my = ++token;
			if (!ids.length) { showEmpty(); return; }
			status.hidden = false;
			status.textContent = 'Загружаем игрушки…';
			var url = D.storeApi + 'products?per_page=100&include=' + ids.join(',');
			fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
				.then(function (r) { if (!r.ok) { throw new Error('http'); } return r.json(); })
				.then(function (items) {
					if (my !== token) { return; }
					var byId = {};
					items.forEach(function (p) { byId[p.id] = p; });
					var ordered = ids.map(function (id) { return byId[id]; }).filter(Boolean);
					if (!ordered.length) { showEmpty(); return; }
					list.textContent = '';
					ordered.forEach(function (p) {
						var li = el('li', 'product-grid__item');
						li.appendChild(buildCard(p));
						list.appendChild(li);
					});
					status.hidden = true;
					empty.hidden = true;
					list.hidden = false;
					favSync();
				})
				.catch(function () {
					status.hidden = false;
					status.textContent = T.favLoadError;
				});
		}
		// Убрали сердечко — карточка исчезает сразу.
		document.addEventListener('kp:favchange', function () {
			var ids = favLoad();
			qsa('.product-grid__item', list).forEach(function (li) {
				var c = qs('[data-product-id]', li);
				if (c && ids.indexOf(Number(c.getAttribute('data-product-id'))) === -1) { li.remove(); }
			});
			if (!ids.length || !qs('.product-grid__item', list)) { showEmpty(); }
		});
		render();
	}

	/* ---------- Счётчик «Показать игрушки (N)» через Store API ---------- */
	function countToys(state, cb) {
		if (!D.storeApi || !window.fetch) { return null; }
		var p = new URLSearchParams();
		p.set('per_page', '1');
		var i = 0;
		['age', 'skill'].forEach(function (k) {
			if (state[k] && state[k].length) {
				p.set('attributes[' + i + '][attribute]', 'pa_' + k);
				state[k].forEach(function (s) { p.append('attributes[' + i + '][slug][]', s); });
				i++;
			}
		});
		if (state.min) { p.set('min_price', String(state.min)); }
		if (state.max) { p.set('max_price', String(state.max)); }
		if (state.instock) { p.append('stock_status[]', 'instock'); }
		if (state.category) { p.set('category', String(state.category)); }
		var ctrl = window.AbortController ? new AbortController() : null;
		fetch(D.storeApi + 'products?' + p.toString(), { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
			.then(function (r) {
				if (!r.ok) { throw new Error('http'); }
				var total = r.headers.get('X-WP-Total');
				cb(total === null ? null : parseInt(total, 10));
			})
			.catch(function () { cb(null); });
		return ctrl;
	}
	function labelWithCount(node, n) {
		if (!node) { return; }
		node.textContent = (n === null || isNaN(n)) ? T.showToys : T.showToys + ' (' + n + ')';
	}
	function shopUrlFor(state) {
		var q = [];
		if (state.age.length) { q.push('filter_age=' + encodeURIComponent(state.age.join(',')), 'query_type_age=or'); }
		if (state.skill.length) { q.push('filter_skill=' + encodeURIComponent(state.skill.join(',')), 'query_type_skill=or'); }
		return (D.shopUrl || '/') + (q.length ? (D.shopUrl.indexOf('?') === -1 ? '?' : '&') + q.join('&') : '');
	}

	/* ---------- Подбор «Выбрать игрушку» ---------- */
	function initPicker() {
		qsa('[data-picker]').forEach(function (form) {
			var label = qs('[data-picker-label]', form);
			function state() {
				var age = qs('[data-picker-age]:checked', form);
				return {
					age: age ? [age.value] : [],
					skill: qsa('[data-picker-skill]:checked', form).map(function (c) { return c.value; }),
					min: 0, max: 0, instock: false, category: 0
				};
			}
			var ctrl = null;
			var refresh = debounce(function () {
				if (ctrl) { ctrl.abort(); }
				var s = state();
				if (!s.age.length && !s.skill.length) { labelWithCount(label, null); return; }
				ctrl = countToys(s, function (n) { labelWithCount(label, n); });
			}, 220);
			form.addEventListener('change', function (e) {
				var t = e.target;
				if (t && t.matches && t.matches('[data-picker-age]')) { pop(t.closest('.bubble'), 'is-pop'); }
				refresh();
			});
			form.addEventListener('submit', function (e) {
				e.preventDefault();
				window.location.assign(shopUrlFor(state()));
			});
		});
	}

	/* ---------- Фильтры каталога: нижний лист (телефон), счётчик, переключатель ---------- */
	function initFilters() {
		var wrap = qs('[data-filters]');
		if (!wrap) { return; }
		var form = qs('[data-filters-form]', wrap);
		var openBtn = qs('[data-filters-open]');
		var panel = qs('.filters__panel', wrap);
		var label = qs('[data-filters-label]', wrap);
		var cat = parseInt(wrap.getAttribute('data-category') || '0', 10) || 0;
		var last = null;
		var ctrl = null;

		function isOpen() { return wrap.classList.contains('is-open'); }
		function open() {
			last = document.activeElement;
			wrap.classList.add('is-open');
			root.classList.add('filters-open');
			if (openBtn) { openBtn.setAttribute('aria-expanded', 'true'); }
			qsa('[data-filters-close].filters__backdrop', wrap).forEach(function (b) { b.hidden = false; });
			panel.setAttribute('role', 'dialog');
			panel.setAttribute('aria-modal', 'true');
			panel.setAttribute('aria-label', 'Фильтры');
			window.setTimeout(function () { var f = focusables(panel)[0]; if (f) { f.focus({ preventScroll: true }); } }, reduce ? 0 : 60);
		}
		function shut(restore) {
			wrap.classList.remove('is-open');
			root.classList.remove('filters-open');
			if (openBtn) { openBtn.setAttribute('aria-expanded', 'false'); }
			qsa('.filters__backdrop', wrap).forEach(function (b) { b.hidden = true; });
			panel.removeAttribute('role');
			panel.removeAttribute('aria-modal');
			panel.removeAttribute('aria-label');
			if (restore !== false && last) { last.focus(); }
		}
		if (openBtn) { openBtn.addEventListener('click', function () { if (isOpen()) { shut(); } else { open(); } }); }
		qsa('[data-filters-close]', wrap).forEach(function (b) { b.addEventListener('click', function () { shut(); }); });
		document.addEventListener('keydown', function (e) {
			if (!isOpen()) { return; }
			if (e.key === 'Escape') { shut(); return; }
			trapTab(e, panel);
		});
		desktop.addEventListener('change', function () {
			if (desktop.matches) { shut(false); }
			syncFolds();
		});

		// Свёрнутые группы на телефоне/планшете, раскрытые на десктопе.
		var folds = qsa('[data-fold]', wrap);
		function syncFolds() {
			folds.forEach(function (d) {
				if (desktop.matches) { d.setAttribute('open', ''); }
				else if (!d.hasAttribute('data-active') && !d.dataset.touched) { d.removeAttribute('open'); }
			});
		}
		folds.forEach(function (d) { d.addEventListener('toggle', function () { if (!desktop.matches) { d.dataset.touched = '1'; } }); });
		syncFolds();

		if (!form) { return; }
		function state() {
			return {
				age: qsa('[data-attr="age"]:checked', form).map(function (c) { return c.value; }),
				skill: qsa('[data-attr="skill"]:checked', form).map(function (c) { return c.value; }),
				min: parseInt((qs('[name="min_price"]', form) || {}).value || '0', 10) || 0,
				max: parseInt((qs('[name="max_price"]', form) || {}).value || '0', 10) || 0,
				instock: !!(qs('[data-instock]', form) || {}).checked,
				category: cat
			};
		}
		var refresh = debounce(function () {
			if (ctrl) { ctrl.abort(); }
			ctrl = countToys(state(), function (n) { labelWithCount(label, n); });
		}, 220);
		form.addEventListener('change', function (e) {
			var t = e.target;
			if (t && t.hasAttribute && t.hasAttribute('data-instock')) {
				var s = qs('[data-switch-state]', form);
				if (s) { s.textContent = t.checked ? 'Вкл.' : 'Выкл.'; }
			}
			refresh();
		});
		form.addEventListener('input', function (e) { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-price')) { refresh(); } });

		// Сортировка применяется сразу.
		var sort = qs('[data-sort]');
		if (sort) { sort.addEventListener('change', function () { if (sort.form) { sort.form.submit(); } }); }
	}

	/* ---------- Выбор варианта: чипы и образцы поверх нативного select ---------- */
	function initVariations() {
		qsa('form.variations_form').forEach(function (form) {
			var variations = [];
			try { variations = JSON.parse(form.getAttribute('data-product_variations') || '[]') || []; } catch (e) { variations = []; }
			qsa('.vopts', form).forEach(function (group) {
				var select = document.getElementById(group.getAttribute('data-vopts-for'));
				if (!select) { return; }
				var attrKey = 'attribute_' + select.name.replace(/^attribute_/, '');
				group.classList.add('is-ready');
				select.classList.add('is-synced');
				select.setAttribute('tabindex', '-1');
				select.setAttribute('aria-hidden', 'true');
				var buttons = qsa('.vopt', group);
				function sync() {
					buttons.forEach(function (b) {
						var v = b.getAttribute('data-value');
						var exists = qsa('option', select).some(function (o) { return o.value === v && !o.disabled; });
						var soldOut = variations.length > 0 && !variations.some(function (x) { return x.attributes && x.attributes[attrKey] === v && x.is_in_stock; });
						b.classList.toggle('is-na', soldOut);
						b.setAttribute('aria-disabled', exists ? 'false' : 'true');
						b.setAttribute('aria-pressed', select.value === v ? 'true' : 'false');
					});
				}
				buttons.forEach(function (b) {
					b.addEventListener('click', function () {
						if (b.getAttribute('aria-disabled') === 'true') { return; }
						select.value = b.getAttribute('data-value');
						select.dispatchEvent(new Event('change', { bubbles: true }));
						pop(b, 'is-pop');
						sync();
					});
				});
				select.addEventListener('change', sync);
				if (window.jQuery) {
					window.jQuery(form).on('woocommerce_update_variation_values woocommerce_variation_has_changed reset_data found_variation hide_variation', function () { window.setTimeout(sync, 0); });
				}
				sync();
			});
		});
	}

	/* ---------- Шаг количества −/+ ---------- */
	var MINUS = '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
	var PLUS = '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
	function initQty() {
		qsa('form.cart .quantity').forEach(function (box) {
			var input = qs('input.qty', box);
			if (!input || input.type === 'hidden' || box.classList.contains('is-stepped')) { return; }
			box.classList.add('is-stepped');
			function mk(cls, label, svg, dir) {
				var b = el('button', 'qty-btn ' + cls);
				b.type = 'button';
				b.setAttribute('aria-label', label);
				b.innerHTML = svg;
				b.addEventListener('click', function () {
					if (dir > 0) { input.stepUp(); } else { input.stepDown(); }
					input.dispatchEvent(new Event('change', { bubbles: true }));
				});
				return b;
			}
			box.insertBefore(mk('qty-btn--minus', T.qtyMinus, MINUS, -1), input);
			box.appendChild(mk('qty-btn--plus', T.qtyPlus, PLUS, 1));
		});
	}

	/* ---------- Нижняя панель покупки (телефон) ---------- */
	function initBuybar() {
		var bar = qs('[data-buybar]');
		var addBtn = qs('.single_add_to_cart_button');
		if (!bar || !addBtn) { return; }
		var priceEl = qs('[data-buybar-price]', bar);
		var btn = qs('[data-buybar-btn]', bar);
		var form = addBtn.closest('form');
		var shown = false;
		function priceText() {
			var v = qs('.woocommerce-variation-price .price');
			var p = (v && v.textContent.trim()) ? v : qs('.summary .price-row .price, .summary p.price');
			return p ? p.textContent.replace(/\s+/g, ' ').trim() : '';
		}
		function update() {
			var r = addBtn.getBoundingClientRect();
			var past = r.bottom < 0 && !tablet.matches;
			if (past) { priceEl.textContent = priceText(); }
			if (past === shown) { return; }
			shown = past;
			bar.hidden = !past;
			document.body.classList.toggle('has-buybar', past);
		}
		btn.addEventListener('click', function () {
			var disabled = addBtn.disabled || addBtn.classList.contains('disabled');
			if (disabled) {
				var target = (form && qs('.vopt, select', form)) || addBtn;
				(form || addBtn).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
				window.setTimeout(function () { target.focus({ preventScroll: true }); }, reduce ? 0 : 300);
			} else {
				addBtn.click();
			}
		});
		window.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		update();
	}

	/* ---------- «Добавлено» и счётчик корзины (быстрое добавление из каталога) ---------- */
	function initAddedFeedback() {
		if (!window.jQuery) { return; }
		window.jQuery(document.body).on('added_to_cart', function (e, fragments, hash, $btn) {
			if (fragments) {
				Object.keys(fragments).forEach(function (sel) {
					qsa(sel).forEach(function (n) { n.outerHTML = fragments[sel]; });
				});
			}
			qsa('[data-cart-count]').forEach(function (c) { pop(c, 'is-bounce'); });
			var b = $btn && $btn[0];
			if (b) {
				var old = b.getAttribute('data-kp-label') || b.textContent;
				b.setAttribute('data-kp-label', old);
				b.style.minWidth = b.offsetWidth + 'px';
				b.textContent = '';
				b.insertAdjacentHTML('beforeend', '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
				b.appendChild(document.createTextNode(' ' + T.added));
				window.setTimeout(function () { b.textContent = old; b.style.minWidth = ''; }, 1600);
			}
		});
	}

	function init() {
		initHeader(); initMenu(); initSearch(); initHero(); initFavorites(); initFavPage();
		initPicker(); initFilters(); initVariations(); initQty(); initBuybar(); initAddedFeedback();
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
