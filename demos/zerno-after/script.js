// Учебный сайт (урок №4, улучшенный дизайн): кнопка «Позвонить» НЕ звонит. Она показывает пометку «ДЕМО».
// Чтобы сделать настоящую кнопку, нужен реальный номер кофейни с согласия владельца — тогда здесь будет ссылка tel:.
(function () {
  var toast = document.getElementById('toast');
  var ok = document.getElementById('toast-ok');
  var last = null;

  function open(e) {
    last = e.currentTarget;
    toast.hidden = false;
    ok.focus();
  }
  function close() {
    toast.hidden = true;
    if (last) last.focus();
  }

  document.querySelectorAll('[data-call]').forEach(function (btn) {
    btn.addEventListener('click', open);
  });
  ok.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !toast.hidden) close();
  });

  // Урок №4: нижняя панель звонка на телефоне прячется, когда на экране уже видна кнопка в шапке или в конце страницы.
  var bar = document.querySelector('.callbar');
  var inline = document.querySelectorAll('.hero [data-call], .cta [data-call]');
  if (bar && 'IntersectionObserver' in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      bar.classList.toggle('is-hidden', seen.size > 0);
    });
    inline.forEach(function (b) { io.observe(b); });
  }
})();
