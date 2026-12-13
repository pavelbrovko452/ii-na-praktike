/* V4: главная — первое касание отдаёт управление посетителю (пропуск вступления), плавный переход к пяти мирам. */
(() => {
  const d = document.documentElement;
  const go = () => d.classList.add('go');
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, go, { once: true, passive: true }));
  addEventListener('scroll', go, { once: true, passive: true });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-scroll]'); if (!a) return;
    const t = document.getElementById(a.dataset.scroll); if (!t) return;
    e.preventDefault(); go();
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    t.focus({ preventScroll: true });
  });
})();
