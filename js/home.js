/* ===========================================================================
   HOME · scroll storytelling
   - Pantalla de carga: ladrillos en fila en el suelo que saltan y construyen el logo de LEGO (≈ 2,9 s)
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - Montaje: sección fijada (pin + scrub) · caen piernas, torso y cabeza; luego el muñeco se gira arrastrando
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
  // La animación de los ladrillos es solo CSS (dura ≈ 2,9 s). Aquí solo decidimos cuándo cerrar la
  // pantalla: cuando la animación ha terminado Y los modelos 3D ya se han descargado.
  const cargador = $('#cargador');
  const visores = $$('model-viewer');
  const progreso = new Map(visores.map((v) => [v, v.loaded ? 1 : 0]));
  const MINIMO_MS = reduce.matches ? 400 : 2900;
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

  // si la página vuelve de la caché del navegador (botón "atrás"), se recarga entera: así la carga de
  // ladrillos y el montaje del muñeco empiezan siempre desde cero
  window.addEventListener('pageshow', (e) => { if (e.persisted) { volverArriba(); location.reload(); } });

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
  // Una vez montado, el muñeco se arrastra para girarlo en cualquier dirección. Sin zoom ni desplazamiento
  // (atributos disable-zoom / disable-pan y radio fijo), así que la rueda del ratón sigue haciendo scroll.
  const reset = $('#reset-vista');
  if (reset) {
    reset.addEventListener('click', () => {
      const v = $('.mv--completo');
      v.cameraTarget = '0m 0.2m 0m';
      v.cameraOrbit = '0deg 80deg 1.05m';
    });
  }

  /* ----------------------- barra de años de la historia (se genera con las tarjetas) */
  const barraAnios = $('.historia__anios');
  if (barraAnios) {
    // mientras haya años pendientes ("19??") la barra de años se oculta; al rellenarlos aparece sola
    const hechos = $$('.epoca__anio').filter((el) => !el.textContent.includes('?'));
    hechos.forEach((el, i) => {
      const li = document.createElement('li');
      li.textContent = el.textContent;
      if (i === 0) li.className = 'is-activo';
      barraAnios.appendChild(li);
    });
    if (hechos.length < $$('.epoca__anio').length) barraAnios.hidden = true;   // solo se ve si todas las tarjetas tienen año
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
    cifras(true);
    return () => document.documentElement.classList.remove('js-montaje');
  });

  // La historia se mueve con el scroll solo en escritorio (ratón). En móvil/táctil se desliza libremente
  // con el dedo, sin fijar la sección: así se puede mirar y deslizar a gusto en cuanto se ve.
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 48rem) and (hover: hover)', () => {
    document.documentElement.classList.add('js-historia-pin');
    historia();
    return () => document.documentElement.classList.remove('js-historia-pin');
  });
  historiaLibre();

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

    // estado inicial: las piezas arriba, fuera de pantalla; el muñeco completo oculto
    gsap.set(completo, { autoAlpha: 0 });
    gsap.set(partes, { autoAlpha: 1, yPercent: -118 });
    gsap.set(texto, { autoAlpha: 0, y: 40 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#montaje',
        start: 'top top+=64',                       // justo bajo la cabecera fija (4rem)
        end: () => `+=${Math.round(window.innerHeight * 3.8)}`,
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
    tl.to(aviso, { autoAlpha: 0, duration: 0.3 }, 0.05);   // el aviso desaparece nada más empezar a bajar

    // montado: cambiamos a un único modelo (misma geometría) que ya se puede girar arrastrando
    tl.to(completo, { autoAlpha: 1, duration: 0.01 }, 8.9)
      .to(partes, { autoAlpha: 0, duration: 0.01 }, 8.9)
      .set(completo, { pointerEvents: 'auto' }, 8.9);

    // aparece "LEGO · Pieza a pieza, una historia de juego"
    tl.to(texto, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power2.out' }, 9.4)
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

  // barra de progreso y años siguen el deslizamiento libre (cuando no hay pin)
  function historiaLibre() {
    const viewport = $('.historia__viewport');
    const avance = $('.historia__avance');
    const anios = $$('.historia__anios li');
    if (!viewport || !avance) return;
    viewport.addEventListener('scroll', () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      const prog = max > 0 ? viewport.scrollLeft / max : 0;
      avance.style.transform = `scaleX(${Math.max(0.03, prog)})`;
      const i = Math.min(anios.length - 1, Math.floor(prog * anios.length));
      anios.forEach((li, k) => li.classList.toggle('is-activo', k === i));
    }, { passive: true });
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
