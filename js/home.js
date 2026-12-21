/* ===========================================================================
   HOME · scroll storytelling
   - Pantalla de carga: ladrillos en fila en el suelo que se montan uno encima de otro formando el logo (≈ 3 s);
     solo sale al entrar a la web o al recargar, no al pulsar "Inicio"
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - Montaje: sección fijada (pin + scrub) · caen piernas, torso y cabeza; luego el muñeco se gira arrastrando
   - Historia: línea de tiempo vertical · cada época es un ladrillo que cae al llegar a pantalla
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
  // La animación de los ladrillos es solo CSS (dura ≈ 3 s). Aquí solo decidimos cuándo cerrar la
  // pantalla: cuando la animación ha terminado Y los modelos 3D ya se han descargado.
  const cargador = $('#cargador');
  const visores = $$('model-viewer');
  const progreso = new Map(visores.map((v) => [v, v.loaded ? 1 : 0]));
  const MINIMO_MS = reduce.matches ? 400 : 3900;
  const inicio = performance.now();
  let real = 0;
  // sin pantalla de carga si vienes de otra página de la web o con el botón de atrás (lo decide el script del <head>)
  const sinCarga = document.documentElement.classList.contains('sin-carga');
  let cerrado = sinCarga;

  if (sinCarga) cargador.setAttribute('aria-hidden', 'true');
  else document.documentElement.classList.add('cargando');

  // El logo se compone de ladrillos: con un tamaño múltiplo de 30 píxeles de pantalla, todas las juntas caen en píxeles enteros
  // y no se ve ninguna línea fina entre los trozos. Al acabar, se quitan las animaciones y queda el logo unido.
  const escena = $('.cargador__escena');
  if (escena) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const dpr = window.devicePixelRatio || 1;   // en pantallas con zoom o escalado (125 %, 150 %...) también tiene que caer en píxeles enteros
    const px = Math.max(150, Math.floor(Math.min(window.innerWidth * 0.42, 22 * rem) * dpr / 30) * 30) / dpr;
    escena.style.setProperty('--tile', px + 'px');
  }
  if (!sinCarga && !reduce.matches) setTimeout(() => cargador.classList.add('unido'), 3400);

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

  // si la página vuelve de la caché del navegador (botón "atrás"), empieza arriba del todo
  window.addEventListener('pageshow', (e) => { if (e.persisted) { volverArriba(); if (window.ScrollTrigger) window.ScrollTrigger.refresh(); } });
  if (sinCarga) window.addEventListener('load', () => { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });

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

  /* ------------- la línea del tiempo va del primer al último círculo rojo (no de borde a borde de la lista) */
  const pistaTiempo = $('.historia__pista');
  function ajustarLinea() {
    const epocas = $$('.epoca', pistaTiempo);
    if (!epocas.length) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const centro = (e) => e.offsetTop + 4 + 2.2 * rem;      // borde de 4 px + posición del círculo dentro del ladrillo
    pistaTiempo.style.setProperty('--linea-top', centro(epocas[0]) + 'px');
    pistaTiempo.style.setProperty('--linea-bottom', (pistaTiempo.offsetHeight - centro(epocas[epocas.length - 1])) + 'px');
  }
  if (pistaTiempo) {
    ajustarLinea();
    if ('ResizeObserver' in window) new ResizeObserver(ajustarLinea).observe(pistaTiempo);
    window.addEventListener('resize', ajustarLinea);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarLinea);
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
    tarjetas();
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
    // cada letra de "LEGO" cae como un ladrillo y rebota (como en el título de Universos)
    const h1 = $('.montaje__h1');
    const palabra = h1.textContent.trim();
    h1.setAttribute('aria-label', palabra);
    h1.replaceChildren(...Array.from(palabra).map((ch) => {
      const s = document.createElement('span');
      s.className = 'letra'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
      return s;
    }));
    const letras = $$('.letra', h1);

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
        scrub: 0.3,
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
    tl.to(texto, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 9.4)
      .from(letras, { y: -320, opacity: 0, duration: 1.2, stagger: 0.12, ease: 'bounce.out' }, 9.4)
      .to({}, { duration: 1.2 }); // pequeña pausa final antes de soltar la sección
  }

  /* ======================================== historia: ladrillos que caen en la línea del tiempo */
  function historia() {
    const pista = $('.historia__pista');
    const epocas = $$('.epoca');
    if (!pista || !epocas.length) return;

    // la línea del tiempo se va dibujando según se baja
    gsap.fromTo(pista, { '--linea': 0 }, {
      '--linea': 1, ease: 'none',
      scrollTrigger: { trigger: pista, start: 'top 75%', end: 'bottom 75%', scrub: 0.25 },
    });

    // cada época cae como un ladrillo y rebota al encajar; si subes, se va hacia arriba
    epocas.forEach((el, i) => {
      gsap.from(el, {
        y: -140, rotate: i % 2 === 0 ? -2.5 : 2.5, opacity: 0, duration: 0.9, ease: 'bounce.out',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
    });
  }

  /* ============================== tarjetas: entran al hacer scroll (como en Universos) */
  function tarjetas() {
    // las cifras suben por tandas, con un pequeño rebote
    const datos = $$('.dato');
    gsap.set(datos, { y: 60, opacity: 0 });
    ScrollTrigger.batch(datos, {
      start: 'top 88%',
      once: true,
      onEnter: (lote) => gsap.to(lote, { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(1.4)' }),
    });
    // las tarjetas de "Sigue explorando" entran desde los lados, una por cada lado
    $$('.tarjeta-wrap').forEach((el, i) => {
      gsap.from(el, {
        xPercent: i % 2 === 0 ? -30 : 30, opacity: 0, duration: 0.7, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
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
