/* ===========================================================================
   HOME · scroll storytelling
   - Pantalla de carga: ladrillos que saltan y se ensamblan en el logo de LEGO (≈ 2,7 s)
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - Montaje: sección fijada (pin + scrub) · caen piernas, torso y cabeza, el muñeco gira
   - Historia: sección fijada con scroll horizontal (pin + scrub) · evolución de los logos
   - Cifras: contadores con toggleActions
   Con "movimiento reducido" no se anima nada: la página se ve en su estado final.
   =========================================================================== */
(() => {
  'use strict';

  // Al recargar, el navegador intenta devolver el scroll donde estaba. Aquí queremos empezar siempre
  // arriba del todo, con el muñeco al principio de su animación.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------------------------ carga */
  // La animación de los ladrillos es solo CSS (dura ≈ 2,7 s). Aquí solo decidimos cuándo cerrar la
  // pantalla: cuando la animación ha terminado Y los modelos 3D ya se han descargado.
  const cargador = $('#cargador');
  const visores = $$('model-viewer');
  const progreso = new Map(visores.map((v) => [v, v.loaded ? 1 : 0]));
  const MINIMO_MS = reduce.matches ? 400 : 2700;
  const inicio = performance.now();
  let real = 0;
  let cerrado = false;

  document.documentElement.classList.add('cargando');

  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    document.documentElement.classList.remove('cargando');
    cargador.classList.add('is-hidden');
    cargador.setAttribute('aria-hidden', 'true');
    volverArriba();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function volverArriba() {
    window.scrollTo(0, 0);
    if (window.lenis) window.lenis.scrollTo(0, { immediate: true, force: true });
  }

  // si la página vuelve de la caché del navegador (botón "atrás"), también empieza arriba
  window.addEventListener('pageshow', (e) => { if (e.persisted) volverArriba(); });

  function esperar() {
    if (cerrado) return;
    if (real >= 1 && performance.now() - inicio >= MINIMO_MS) { cerrar(); return; }
    requestAnimationFrame(esperar);
  }

  function actualizar() {
    real = Array.from(progreso.values()).reduce((a, b) => a + b, 0) / progreso.size;
  }

  visores.forEach((v) => {
    v.addEventListener('progress', (e) => { progreso.set(v, e.detail.totalProgress); actualizar(); });
    v.addEventListener('load', () => { progreso.set(v, 1); actualizar(); });
    v.addEventListener('error', () => { progreso.set(v, 1); actualizar(); });
  });
  actualizar();
  requestAnimationFrame(esperar);
  setTimeout(cerrar, 15000); // seguridad: si algo falla, no dejamos al usuario bloqueado

  /* ------------------------------------------------- control libre del muñeco */
  // El zoom con la rueda solo se activa cuando el muñeco tiene el foco (tras hacer clic):
  // así, al hacer scroll por la página, la rueda no se queda atrapada en el visor.
  const libre = $('.mv--completo');
  if (libre) {
    libre.addEventListener('focusin', () => { libre.removeAttribute('disable-zoom'); libre.setAttribute('data-lenis-prevent-wheel', ''); });
    libre.addEventListener('focusout', () => { libre.setAttribute('disable-zoom', ''); libre.removeAttribute('data-lenis-prevent-wheel'); });
  }

  const reset = $('#reset-vista');
  if (reset) {
    reset.addEventListener('click', () => {
      const v = $('.mv--completo');
      v.cameraTarget = '0m 0.2m 0m';
      v.cameraOrbit = '0deg 80deg 1.05m';
      v.fieldOfView = '30deg';
    });
  }

  /* ----------------------- barra de años de la historia (se genera con las tarjetas) */
  const barraAnios = $('.historia__anios');
  if (barraAnios) {
    $$('.epoca__anio').forEach((el, i) => {
      const li = document.createElement('li');
      li.textContent = el.textContent;
      if (i === 0) li.className = 'is-activo';
      barraAnios.appendChild(li);
    });
  }

  /* ------------------------------------------------------- librerías de scroll */
  if (!window.gsap || !window.ScrollTrigger) return; // sin librerías: queda el estado final del CSS
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Lenis sincronizado con ScrollTrigger (solo si no se pide movimiento reducido)
  if (!reduce.matches && window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    window.lenis = lenis; // nav.js lo usa para los enlaces internos
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const mm = gsap.matchMedia();

  /* ---------------------------------------------------------- con animaciones */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('js-montaje');
    montaje();
    historia();
    cifras(true);
    return () => document.documentElement.classList.remove('js-montaje');
  });

  /* ------------------------------------------------------- movimiento reducido */
  mm.add('(prefers-reduced-motion: reduce)', () => {
    cifras(false);
  });

  /* ================================================================== montaje */
  function montaje() {
    const completo = $('.mv--completo');
    const piernas = $('.mv--piernas');
    const torso = $('.mv--torso');
    const cabeza = $('.mv--cabeza');
    const partes = [piernas, torso, cabeza];
    const texto = $('.montaje__texto');
    const aviso = $('.montaje__aviso');
    const giro = { a: 0 };

    // estado inicial: las piezas arriba, fuera de pantalla; el muñeco completo oculto
    gsap.set(completo, { autoAlpha: 0 });
    gsap.set(partes, { autoAlpha: 1, yPercent: -118 });
    gsap.set(texto, { autoAlpha: 0, y: 40 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#montaje',
        start: 'top top+=64',                       // justo bajo la cabecera fija (4rem)
        end: () => `+=${Math.round(window.innerHeight * 4.4)}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // cada pieza cae, rebota un poco al chocar y se aplasta un instante
    const caida = (el, t) => {
      tl.to(el, { yPercent: 0, duration: 2, ease: 'power2.in' }, t)
        .to(el, { scaleY: 0.965, transformOrigin: '50% 100%', duration: 0.14, ease: 'power1.out' }, t + 2)
        .to(el, { scaleY: 1, duration: 0.35, ease: 'elastic.out(1, 0.45)' }, t + 2.14);
    };
    caida(piernas, 0.4);
    caida(torso, 3.2);
    caida(cabeza, 6.0);
    tl.to(aviso, { autoAlpha: 0, duration: 0.5 }, 0.2);

    // montado: cambiamos a un único modelo (misma geometría) que ya se puede girar con el ratón
    tl.to(completo, { autoAlpha: 1, duration: 0.01 }, 8.9)
      .to(partes, { autoAlpha: 0, duration: 0.01 }, 8.9)
      .set(completo, { pointerEvents: 'auto' }, 8.9);

    // el muñeco gira una vuelta con el scroll
    tl.to(giro, { a: 360, duration: 4, onUpdate: () => { completo.cameraOrbit = `${giro.a}deg 80deg 1.05m`; } }, 9.0);

    // aparece "LEGO · Pieza a pieza, una historia de juego"
    tl.to(texto, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power2.out' }, 11.2)
      .to({}, { duration: 1.2 }); // pequeña pausa final antes de soltar la sección
  }

  /* ======================================================== historia (horizontal) */
  function historia() {
    const pista = $('.historia__pista');
    const viewport = $('.historia__viewport');
    const avance = $('.historia__avance');
    const anios = $$('.historia__anios li');
    if (!pista || !viewport) return;
    const recorrido = () => Math.max(0, pista.scrollWidth - viewport.clientWidth);

    gsap.to(pista, {
      x: () => -recorrido(),
      ease: 'none',
      scrollTrigger: {
        trigger: '#historia',
        start: 'top top+=64',
        end: () => `+=${recorrido()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          avance.style.transform = `scaleX(${Math.max(0.03, self.progress)})`;
          const i = Math.min(anios.length - 1, Math.floor(self.progress * anios.length));
          anios.forEach((li, k) => li.classList.toggle('is-activo', k === i));
        },
      },
    });
  }

  /* ====================================================== cifras (toggleActions) */
  function cifras(animar) {
    $$('[data-contador]').forEach((el) => {
      const fin = Number(el.dataset.contador);
      const formato = (n) => Math.round(n).toLocaleString('es-ES');
      if (!animar) { el.textContent = formato(fin); return; }
      const o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, {
        v: fin,
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => { el.textContent = formato(o.v); },
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
    });
  }
})();
