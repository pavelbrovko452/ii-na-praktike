/* V4 Director's Cut — режиссура миров.
   Разделы V3 (v3/<мир>.js) остаются источником проверенных сцен; здесь — новый монтаж каждого мира:
   вход (полный ключевой кадр + одно действие) → 1–2 сильных живых демо → компактный выбор → финал с CTA.
   Сцены, не прошедшие порог арт-критика (project/v4/qa/CRITIC.md), в монтаж не входят. */
(() => {
'use strict';
const { esc, wa, MSG } = V3;
Object.assign(MSG, {
  home: 'Здравствуйте! Хочу обсудить проект с «ИИ на практике».',
  sites: 'Здравствуйте! Хочу обсудить сайт.', shop: 'Здравствуйте! Хочу обсудить интернет-магазин.',
  bots: 'Здравствуйте! Интересует ИИ-администратор для моего бизнеса.', tgbot: 'Здравствуйте! Хочу Telegram-бота для магазина или записи.',
  video: 'Здравствуйте! Хочу обсудить видео.', kids: 'Здравствуйте! Хочу создать сказку или поздравление для ребёнка.',
  learn: 'Здравствуйте! Хочу записаться на первое занятие.', project: 'Здравствуйте! Хочу обсудить мой проект и обучение.'
});
const img = (k) => `<img src="img/v4/w-${k}-1200.webp" srcset="img/v4/w-${k}-640.webp 640w, img/v4/w-${k}-1200.webp 1200w" sizes="(min-width:900px) 55vw, 100vw" alt="" width="1200" height="750" decoding="async">`;
const go = (i, t, am) => `<button class="btn${am ? ' am' : ''} press" type="button" data-goto="${i}">${t}</button>`;
const entry = (k, o) => ({ id: 'entry', msg: o.msg || k, html: `<div class="w4"><div class="w4-ph" data-anchor>${img(k)}</div><div class="w4-tx">
  <span class="kick2 rv" style="--i:0">${o.kick}</span><h3 class="rv" style="--i:1">${o.h}</h3><p class="rv" style="--i:2">${o.p}</p>
  ${o.more ? `<div class="rv" style="--i:3">${o.more}</div>` : ''}<div class="acts rv" style="--i:4">${o.acts}</div></div></div>` });
const finale = (o) => ({ id: 'final', msg: o.msg, html: `<div class="w4f"><span class="kick2 rv" style="--i:0">${o.kick}</span>
  <h3 class="rv" style="--i:1">${o.h}</h3>${o.p ? `<p class="rv" style="--i:2">${o.p}</p>` : ''}<div class="acts rv" style="--i:3">${o.acts}</div>
  <p class="note rv" style="--i:4">Мы ответим в Instagram: кнопка подготовит текст сообщения — отправляете вы сами.</p></div>` });
const pick = (items) => `<nav class="w4pick" aria-label="Примеры">${items.map(([i, t, s]) => `<button type="button" class="press" data-goto="${i}"><b>${t}</b><small>${s}</small></button>`).join('')}</nav>`;
const take = (id, ids) => { const all = V3.get(id).scenes; return ids.map((x) => { const s = all.find((z) => z.id === x); if (!s) throw new Error(id + ': нет сцены ' + x); return s; }); };

const cta = (o) => `<aside class="w4cta"><p class="w4cta-h">${o.h}</p>${o.p ? `<p class="note">${o.p}</p>` : ''}<div class="acts">${o.acts}</div></aside>`;
const withCta = (sc, o) => ({ ...sc, html: (typeof sc.html === 'function' ? sc.html() : sc.html) + cta(o) });
const amb = (b) => b.replace('btn ', 'btn am ');

/* Монтаж по рецензии арт-критика (project/v4/qa/CRITIC-1.md): каждый мир открывается сильнейшим живым демо, фото мира — фон всего листа;
   отдельные экраны-заставки и пустые финальные CTA убраны; клоны и экраны < 80 баллов из витрины исключены (услуги остаются в тексте CTA). */

/* ===== Сайты: магазин в действии; концепты — компактные ссылки на живые демо ===== */
{ const [LIZZA] = take('sites', ['lizza']);
  V3.section('sites', { title: 'Сайты и магазины', scenes: [
    withCta(LIZZA, { h: 'Создадим сайт, который не просто выглядит красиво, а помогает клиенту выбрать и обратиться',
      p: 'Ещё три живых концепта: <a href="demos/os/index.html">ОСЬ — расчёт заказа</a> · <a href="demos/tau/index.html">ТАУ — бронирование</a> · <a href="demos/luma/index.html">ЛУМА — конфигуратор</a>',
      acts: amb(wa('sites', 'Обсудить мой сайт')) + wa('shop', 'Обсудить магазин') })
  ] }); }

/* ===== ИИ-боты: вопрос → уточнение → решение → заявка → человек ===== */
{ const [B01, B02, TG] = take('bots', ['b01', 'b02', 'tg']);
  V3.section('bots', { title: 'ИИ-боты', tabs: [['WhatsApp', 0], ['Запись', 1], ['Telegram', 2]], scenes: [
    B01, B02,
    withCta(TG, { h: 'ИИ-администратор для вашего бизнеса: отвечает, записывает и передаёт заявку человеку',
      p: 'Сценарии под ваши услуги: салон, массаж, учебный центр, магазин.', acts: amb(wa('bots', 'Хочу ИИ-администратора')) + wa('tgbot', 'Хочу Telegram-бота') })
  ] }); }

/* ===== Видео: фильмы этого мира не готовы (ART_PENDING, project/v4/BUDGET.json) — честная услуга без имитации ===== */
{ const F = [['Рекламный ролик товара', 'Ваш товар в руках, крупные планы, финальный кадр с брендом.', 'Нужно: товар или его фото, логотип'],
    ['Мультфильм со своими героями', 'Придумаем персонажей и короткую историю: завязка, событие, финал.', 'Нужно: идея или повод'],
    ['Оживление фото', 'Человек на фото встаёт, делает шаг, взаимодействует — с вашего разрешения.', 'Нужно: фото взрослого с согласием'],
    ['Фото → короткий фильм', 'Из одного портрета — несколько планов и смена кадров.', 'Нужно: 1–3 фото'],
    ['Поздравление по имени', 'Оригинальные герои поздравляют по имени: голос, субтитры, подарок.', 'Нужно: имя и повод']];
  V3.section('video', { title: 'Видео и анимация', scenes: [
    { id: 'formats', msg: 'video', html: `<div class="w4f"><span class="kick2 rv" style="--i:0">Видео и анимация</span><h3 class="rv" style="--i:1">Кино для вашего товара, бренда и семьи</h3>
      <p class="rv" style="--i:2">Нейросети по раскадровке, монтаж, звук и субтитры. Готовые примеры этого раздела сейчас в производстве — показываем только готовое, поэтому здесь описание форматов.</p>
      <ol class="w4list">${F.map(([t, d, n], i) => `<li class="rv" style="--i:${i + 3}"><b>${t}</b><span>${d}</span><small>${n}</small></li>`).join('')}</ol>
      <div class="acts rv" style="--i:9">${amb(wa('video', 'Обсудить видео'))}</div></div>` }
  ] }); }

/* ===== Детям: сказка на ночь первой ===== */
{ const [K03] = take('kids', ['k03']);
  V3.section('kids', { title: 'Детям', scenes: [
    withCta(K03, { h: 'Сказка, где главный герой — ваш ребёнок', p: 'Также: поздравление по имени и приглашение на праздник. Голоса — синтетические взрослые; данные ребёнка не публикуются.',
      acts: amb(wa('kids', 'Создать сказку для моего ребёнка')) })
  ] }); }

/* ===== Обучение: учебный сценарий (идея → продукт) и курс ===== */
{ const [L1, COURSE] = take('learn', ['site', 'course']);
  V3.section('learn', { title: 'Обучение', tabs: [['Попробовать', 0], ['Курс', 1]], scenes: [
    L1,
    withCta(COURSE, { h: 'Ваша идея становится продуктом', p: 'Для предпринимателей, начинающих и тех, у кого уже есть проект.',
      acts: amb(wa('learn', 'Записаться на первое занятие')) + wa('project', 'Обсудить мой проект') })
  ] }); }
})();
