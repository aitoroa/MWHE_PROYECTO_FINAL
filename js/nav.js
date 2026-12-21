(() => {
  /* ---------- Menú móvil ---------- */
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  const desktop = window.matchMedia('(min-width: 48rem)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.dataset.open = String(open);
    if (window.lenis) open ? window.lenis.stop() : window.lenis.start();
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  desktop.addEventListener('change', () => setOpen(false));

  /* ---------- Enlaces internos (#) con Lenis ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = link.getAttribute('href') === '#top' ? 0 : document.querySelector(link.getAttribute('href'));
    if (target === null) return;
    e.preventDefault();
    if (window.lenis) window.lenis.scrollTo(target, { offset: -64 });
    else (target === 0 ? window.scrollTo(0, 0) : target.scrollIntoView());
    // el foco del teclado sigue al destino (as� "Saltar al contenido" deja el foco en el contenido)
    if (target !== 0) target.focus({ preventScroll: true });
  });

  /* ---------- Mosaico de fichas tipo Tetris ---------- */
  const COLORS = ['red', 'blue', 'green', 'yellow', 'orange'];
  const UNIT = 20; // tamaño aproximado de cada pieza en px

  function pick(avoid) {
    const options = COLORS.filter((c) => !avoid.includes(c));
    return options[Math.floor(Math.random() * options.length)];
  }

  function buildMosaic(link) {
    link.querySelector('.mosaic')?.remove();

    const cols = Math.max(2, Math.round(link.offsetWidth / UNIT));
    const rows = Math.max(1, Math.round(link.offsetHeight / UNIT));
    const mosaic = document.createElement('span');
    mosaic.className = 'mosaic';
    mosaic.setAttribute('aria-hidden', 'true');
    mosaic.style.setProperty('--cols', cols);
    mosaic.style.setProperty('--rows', rows);

    let above = [];
    for (let r = 0; r < rows; r++) {
      const current = [];
      let c = 0;
      while (c < cols) {
        const span = cols - c >= 2 && Math.random() < 0.5 ? 2 : 1;
        const color = pick([current[c - 1], above[c], above[c + span - 1]].filter(Boolean));
        const brick = document.createElement('span');
        brick.className = `b c-${color}`;
        brick.style.gridColumn = `${c + 1} / span ${span}`;
        brick.style.gridRow = String(r + 1);
        brick.style.setProperty('--n', span);
        // las filas de abajo caen primero
        brick.style.setProperty('--d', `${(rows - 1 - r) * 90 + Math.random() * 140}ms`);
        mosaic.appendChild(brick);
        for (let k = 0; k < span; k++) current[c + k] = color;
        c += span;
      }
      above = current;
    }
    link.appendChild(mosaic);
    return mosaic;
  }

  /* Al hacer clic: las fichas explotan hacia fuera */
  function explode(link) {
    const mosaic = link.querySelector('.mosaic') || buildMosaic(link);
    const lr = link.getBoundingClientRect();
    const lx = lr.left + lr.width / 2;
    const ly = lr.top + lr.height / 2;

    mosaic.classList.remove('is-on', 'is-off');
    mosaic.classList.add('is-boom');
    mosaic.querySelectorAll('.b').forEach((b) => {
      const r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2 - lx;
      const cy = r.top + r.height / 2 - ly;
      b.style.setProperty('--dx', `${cx * 2.4 + (Math.random() - 0.5) * 70}px`);
      b.style.setProperty('--dy', `${cy * 2.4 - 20 + (Math.random() - 0.5) * 70}px`);
      b.style.setProperty('--rot', `${(Math.random() - 0.5) * 540}deg`);
      b.style.setProperty('--bd', `${Math.random() * 60}ms`);
    });

    link.dataset.boom = '1';
    clearTimeout(link._t);
    link._t = setTimeout(() => {
      mosaic.remove();
      link.classList.remove('is-lit');
    }, 750);
  }

  document.querySelectorAll('.nav-link').forEach((link) => {
    const on = () => {
      if (link.dataset.boom) return;                       // ya explotó: no reaparece hasta salir y volver
      const existing = link.querySelector('.mosaic.is-on');
      if (existing) return;                                // ya está montado: no lo reconstruyas
      clearTimeout(link._t);
      link.classList.add('is-lit');
      buildMosaic(link).classList.add('is-on');
    };

    const off = () => {
      if (link.dataset.boom) {                             // salimos tras la explosión: reinicia el estado
        delete link.dataset.boom;
        return;
      }
      const mosaic = link.querySelector('.mosaic');
      if (!mosaic) return;
      mosaic.classList.replace('is-on', 'is-off');
      clearTimeout(link._t);
      link._t = setTimeout(() => {
        mosaic.remove();
        link.classList.remove('is-lit');
      }, 260);
    };

    link.addEventListener('pointerenter', on);
    link.addEventListener('pointerleave', off);
    link.addEventListener('focus', on);
    link.addEventListener('blur', off);

    link.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const isCurrent = link.getAttribute('aria-current') === 'page';

      if (reduceMotion.matches) {                          // sin movimiento: comportamiento normal
        if (isCurrent) { e.preventDefault(); setOpen(false); }
        return;
      }

      e.preventDefault();
      explode(link);
      if (isCurrent) {
        setTimeout(() => setOpen(false), 650);
      } else {
        const href = link.href;
        setTimeout(() => { window.location.href = href; }, 450);
      }
    });
  });
})();