/* ===========================================================================
   HOME · scroll storytelling
   - Pantalla de carga propia para los 4 modelos de <model-viewer>
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - 01 Montaje: sección fijada (pin + scrub) · caen piernas, torso y cabeza, el muñeco gira
   - 02 Historia: sección fijada con scroll horizontal (pin + scrub)
   - 03 Cifras: contadores con toggleActions
   - 04 Sigue explorando: entrada de tarjetas
   Con "movimiento reducido" no se anima nada: la página se ve en su estado final.
   =========================================================================== */
(() => {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------------------------ carga */
  const cargador = $('#cargador');
  const relleno = $('#cargador-progreso');
  const pct = $('#cargador-pct');
  const visores = $$('model-viewer');
  const progreso = new Map(visores.map((v) => [v, v.loaded ? 1 : 0]));
  let cerrado = false;

  document.documentElement.classList.add('cargando');

  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    document.documentElement.classList.remove('cargando');
    cargador.classList.add('is-hidden');
    cargador.setAttribute('aria-hidden', 'true');
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function actualizar() {
    const media = Array.from(progreso.values()).reduce((a, b) => a + b, 0) / progreso.size;
    relleno.style.transform = `scaleX(${media})`;
    pct.textContent = `${Math.round(media * 100)}%`;
    if (media >= 1) setTimeout(cerrar, 250);
  }

  visores.forEach((v) => {
    v.addEventListener('progress', (e) => { progreso.set(v, e.detail.totalProgress); actualizar(); });
    v.addEventListener('load', () => { progreso.set(v, 1); actualizar(); });
    v.addEventListener('error', () => { progreso.set(v, 1); actualizar(); });
  });
  actualizar();
  setTimeout(cerrar, 15000); // seguridad: si algo falla, no dejamos al usuario bloqueado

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
    explorar();
    return () => document.documentElement.classList.remove('js-montaje');
  });

  /* ------------------------------------------------------- movimiento reducido */
  mm.add('(prefers-reduced-motion: reduce)', () => {
    cifras(false);
  });

  /* =============================================================== 01 · montaje */
  function montaje() {
    const completo = $('.mv--completo');
    const piernas = $('.mv--piernas');
    const torso = $('.mv--torso');
    const cabeza = $('.mv--cabeza');
    const partes = [piernas, torso, cabeza];
    const texto = $('.montaje__texto');
    const aviso = $('.montaje__aviso');
    const aro = $('.montaje__aro');
    const pasos = $$('.paso');
    const listaPasos = $('.montaje__pasos');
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
      onUpdate: () => marcarPaso(tl.time()),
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
    tl.to(giro, { a: 360, duration: 4, onUpdate: () => { completo.cameraOrbit = `${giro.a}deg 80deg 1.05m`; } }, 9.0)
      .to(aro, { rotation: 200, duration: 4 }, 9.0);

    // la lista de pasos se va y aparece "LEGO · Pieza a pieza, una historia de juego"
    tl.to(listaPasos, { autoAlpha: 0, duration: 0.8, ease: 'power1.out' }, 11.0)
      .to(texto, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power2.out' }, 11.6)
      .to({}, { duration: 1.2 }); // pequeña pausa final antes de soltar la sección

    let actual = 0;
    function marcarPaso(t) {
      const n = t < 3.2 ? 1 : t < 6.0 ? 2 : 3;
      if (n === actual) return;
      actual = n;
      pasos.forEach((li, i) => li.classList.toggle('is-activo', i === n - 1));
    }
    marcarPaso(0);
  }

  /* ======================================================== 02 · historia (horizontal) */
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
          avance.style.transform = `scaleX(${Math.max(0.05, self.progress)})`;
          const i = Math.min(anios.length - 1, Math.floor(self.progress * anios.length));
          anios.forEach((li, k) => li.classList.toggle('is-activo', k === i));
        },
      },
    });
  }

  /* ========================================================= 03 · cifras (toggleActions) */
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
    if (animar) {
      gsap.from('.dato', {
        y: 50, autoAlpha: 0, duration: 0.8, stagger: 0.15, ease: 'power2.out',
        scrollTrigger: { trigger: '.cifras__lista', start: 'top 85%', toggleActions: 'play none none reverse' },
      });
    }
  }

  /* ====================================================== 04 · sigue explorando */
  function explorar() {
    gsap.from('.tarjeta-wrap', {
      y: 70, autoAlpha: 0, duration: 0.9, stagger: 0.2, ease: 'power3.out',
      scrollTrigger: { trigger: '.explorar__lista', start: 'top 85%', toggleActions: 'play none none reverse' },
    });
  }
})();
