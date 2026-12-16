(() => {
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  const desktop = window.matchMedia('(min-width: 48rem)');

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.dataset.open = String(open);
    if (window.lenis) open ? window.lenis.stop() : window.lenis.start();
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  desktop.addEventListener('change', () => setOpen(false));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = link.getAttribute('href') === '#top' ? 0 : document.querySelector(link.getAttribute('href'));
    if (target === null) return;
    e.preventDefault();
    if (window.lenis) window.lenis.scrollTo(target, { offset: -64 });
    else (target === 0 ? window.scrollTo(0, 0) : target.scrollIntoView());
  });
})();