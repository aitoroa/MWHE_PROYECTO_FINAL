/* ===========================================================================
   HOME · scroll storytelling
   - Pantalla de carga: ladrillos en fila en el suelo que saltan y construyen el logo de LEGO (≈ 2,9 s)
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - Montaje: sección fijada (pin + scrub) · caen piernas, torso y cabeza; luego el muñeco se gira arrastrando
   - Historia: sección fijada (pin + scrub) · el logotipo va cambiando con el scroll hasta el actual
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
    // la barra muestra el año de inicio de cada época
    $$('.epoca__anio').forEach((el, i) => {
      const li = document.createElement('li');
      li.textContent = el.dataset.anio || el.textContent;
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
    document.documentElement.classList.add('js-evolucion');
    montaje();
    evolucion();
    cifras(true);
    tarjetas();
    return () => document.documentElement.classList.remove('js-montaje', 'js-evolucion');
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
    tl.to(texto, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 9.4)
      .from(letras, { y: -320, opacity: 0, duration: 1.2, stagger: 0.12, ease: 'bounce.out' }, 9.4)
      .to({}, { duration: 1.2 }); // pequeña pausa final antes de soltar la sección
  }

  /* ================================================ historia: el logotipo cambia con el scroll */
  // Sección fijada (pin + scrub). Todas las épocas están apiladas en el mismo sitio; al hacer scroll,
  // el logotipo de cada época se desvanece y se desenfoca mientras el siguiente "se enfoca" en su lugar,
  // y cambian el año y el texto, hasta llegar al logotipo actual.
  function evolucion() {
    const epocas = $$('.epoca');
    const avance = $('.historia__avance');
    const anios = $$('.historia__anios li');
    if (epocas.length < 2) return;
    const n = epocas.length;
    const logo = (e) => $('.epoca__img', e);   // solo se anima el logotipo; el marco con sombra se queda quieto
    const texto = (e) => [$('.epoca__anio', e), $('.epoca__titulo', e), $('.epoca__texto', e)];

    gsap.set(epocas, { autoAlpha: 0 });
    gsap.set(epocas[0], { autoAlpha: 1 });
    // la forma (logotipo) y el texto se cambian por separado: primero se va el texto, luego entra el nuevo
    epocas.slice(1).forEach((e) => gsap.set([logo(e), ...texto(e)], { opacity: 0 }));

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#historia',
        start: 'top top+=64',
        end: () => `+=${Math.round(window.innerHeight * 0.5 * (n - 1))}`,
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          avance.style.transform = `scaleX(${Math.max(0.03, self.progress)})`;
          const i = Math.round(self.progress * (n - 1));
          anios.forEach((li, k) => li.classList.toggle('is-activo', k === i));
        },
      },
    });

    // cada paso dura 1 unidad: 0,45 de cambio de forma y el resto quieto para poder leerlo
    for (let i = 0; i < n - 1; i++) {
      const t = i + 0.5;
      const sale = epocas[i];
      const entra = epocas[i + 1];
      tl.set(entra, { autoAlpha: 1 }, t + 0.05)
        // el logotipo se desenfoca y se encoge mientras el siguiente se enfoca en su lugar (cambio de forma)
        .to(logo(sale), { opacity: 0, scale: 0.82, filter: 'blur(10px)', duration: 0.45, ease: 'power1.in' }, t)
        .fromTo(logo(entra), { opacity: 0, scale: 1.18, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power1.out' }, t + 0.15)
        // el texto sale rápido y el nuevo entra después, para que nunca se pisen
        .to(texto(sale), { opacity: 0, y: -14, duration: 0.2, ease: 'power1.in' }, t)
        .fromTo(texto(entra), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power1.out' }, t + 0.3)
        .set(sale, { autoAlpha: 0 }, t + 0.6);
    }
    tl.to({}, { duration: 0.5 }); // se queda un momento en el logotipo actual antes de soltar la sección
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
