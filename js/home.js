/* Home: pantalla de carga, montaje 3D del muñeco, historia, cifras y tarjetas (GSAP + ScrollTrigger + Lenis). Con movimiento reducido no se anima nada. */
(() => {
  "use strict";

  // Scroll: empezar siempre arriba
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* Pantalla de carga */
  const cargador = $("#cargador");
  const visores = $$("model-viewer");
  const progreso = new Map(visores.map((v) => [v, v.loaded ? 1 : 0]));
  const MINIMO_MS = reduce.matches ? 400 : 3900;
  const inicio = performance.now();
  let real = 0;
  const sinCarga = document.documentElement.classList.contains("sin-carga");
  let cerrado = sinCarga;

  if (sinCarga) cargador.setAttribute("aria-hidden", "true");
  else document.documentElement.classList.add("cargando");

  const escena = $(".cargador__escena");
  if (escena) {
    const rem =
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const dpr = window.devicePixelRatio || 1;
    const px =
      Math.max(
        150,
        Math.floor((Math.min(window.innerWidth * 0.42, 22 * rem) * dpr) / 30) *
          30,
      ) / dpr;
    escena.style.setProperty("--tile", px + "px");
  }
  if (!sinCarga && !reduce.matches)
    setTimeout(() => cargador.classList.add("unido"), 3400);

  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    document.documentElement.classList.remove("cargando");
    cargador.classList.add("is-hidden");
    cargador.setAttribute("aria-hidden", "true");
    volverArriba();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function volverArriba() {
    window.scrollTo(0, 0);
    if (window.lenis)
      window.lenis.scrollTo(0, { immediate: true, force: true });
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      volverArriba();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }
  });
  if (sinCarga)
    window.addEventListener("load", () => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });

  function esperar() {
    if (cerrado) return;
    if (real >= 1 && performance.now() - inicio >= MINIMO_MS) {
      cerrar();
      return;
    }
    requestAnimationFrame(esperar);
  }

  function actualizar() {
    real =
      Array.from(progreso.values()).reduce((a, b) => a + b, 0) / progreso.size;
  }

  visores.forEach((v) => {
    v.addEventListener("progress", (e) => {
      progreso.set(v, e.detail.totalProgress);
      actualizar();
    });
    v.addEventListener("load", () => {
      progreso.set(v, 1);
      actualizar();
    });
    v.addEventListener("error", () => {
      progreso.set(v, 1);
      actualizar();
    });
  });
  actualizar();
  requestAnimationFrame(esperar);
  setTimeout(cerrar, 15000);

  /* Control libre del muñeco (arrastrar para girarlo) */
  const reset = $("#reset-vista");
  if (reset) {
    reset.addEventListener("click", () => {
      const v = $(".mv--completo");
      v.cameraTarget = "0m 0.2m 0m";
      v.cameraOrbit = "0deg 80deg 1.05m";
    });
  }

  /* Línea de tiempo: posición de la línea */
  const pistaTiempo = $(".historia__pista");
  function ajustarLinea() {
    const epocas = $$(".epoca", pistaTiempo);
    if (!epocas.length) return;
    const rem =
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const centro = (e) => e.offsetTop + 4 + 2.2 * rem;
    pistaTiempo.style.setProperty("--linea-top", centro(epocas[0]) + "px");
    pistaTiempo.style.setProperty(
      "--linea-bottom",
      pistaTiempo.offsetHeight - centro(epocas[epocas.length - 1]) + "px",
    );
  }
  if (pistaTiempo) {
    ajustarLinea();
    if ("ResizeObserver" in window)
      new ResizeObserver(ajustarLinea).observe(pistaTiempo);
    window.addEventListener("resize", ajustarLinea);
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(ajustarLinea);
  }

  /* Librerías de scroll: Lenis + ScrollTrigger */
  if (!window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  if (!reduce.matches && window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    window.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const mm = gsap.matchMedia();

  /* Animaciones */
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    document.documentElement.classList.add("js-montaje");
    montaje();
    historia();
    cifras(true);
    tarjetas();
    return () => document.documentElement.classList.remove("js-montaje");
  });

  /* Movimiento reducido */
  mm.add("(prefers-reduced-motion: reduce)", () => {
    cifras(false);
  });

  /* Montaje del muñeco (pin + scrub) */
  function montaje() {
    const completo = $(".mv--completo");
    const piernas = $(".mv--piernas");
    const torso = $(".mv--torso");
    const cabeza = $(".mv--cabeza");
    const partes = [piernas, torso, cabeza];
    const texto = $(".montaje__texto");
    const aviso = $(".montaje__aviso");
    const h1 = $(".montaje__h1");
    const palabra = h1.textContent.trim();
    h1.setAttribute("aria-label", palabra);
    h1.replaceChildren(
      ...Array.from(palabra).map((ch) => {
        const s = document.createElement("span");
        s.className = "letra";
        s.textContent = ch;
        s.setAttribute("aria-hidden", "true");
        return s;
      }),
    );
    const letras = $$(".letra", h1);

    gsap.set(completo, { autoAlpha: 0 });
    gsap.set(partes, { autoAlpha: 1, yPercent: -118 });
    gsap.set(texto, { autoAlpha: 0, y: 40 });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#montaje",
        start: "top top+=64",
        end: () => `+=${Math.round(window.innerHeight * 3.8)}`,
        pin: true,
        scrub: 0.3,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    const caida = (el, t) => {
      tl.to(el, { yPercent: 0, duration: 2, ease: "power2.in" }, t)
        .to(
          el,
          {
            scaleY: 0.965,
            transformOrigin: "50% 100%",
            duration: 0.14,
            ease: "power1.out",
          },
          t + 2,
        )
        .to(
          el,
          { scaleY: 1, duration: 0.35, ease: "elastic.out(1, 0.45)" },
          t + 2.14,
        );
    };
    caida(piernas, 0.4);
    caida(torso, 3.2);
    caida(cabeza, 6.0);
    tl.to(aviso, { autoAlpha: 0, duration: 0.3 }, 0.05);

    tl.to(completo, { autoAlpha: 1, duration: 0.01 }, 8.9)
      .to(partes, { autoAlpha: 0, duration: 0.01 }, 8.9)
      .set(completo, { pointerEvents: "auto" }, 8.9);

    tl.to(texto, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, 9.4)
      .from(
        letras,
        {
          y: -320,
          opacity: 0,
          duration: 1.2,
          stagger: 0.12,
          ease: "bounce.out",
        },
        9.4,
      )
      .to({}, { duration: 1.2 });
  }

  /* Historia: ladrillos de la línea del tiempo */
  function historia() {
    const pista = $(".historia__pista");
    const epocas = $$(".epoca");
    if (!pista || !epocas.length) return;

    gsap.fromTo(
      pista,
      { "--linea": 0 },
      {
        "--linea": 1,
        ease: "none",
        scrollTrigger: {
          trigger: pista,
          start: "top 75%",
          end: "bottom 75%",
          scrub: 0.25,
        },
      },
    );

    epocas.forEach((el, i) => {
      gsap.from(el, {
        y: -140,
        rotate: i % 2 === 0 ? -2.5 : 2.5,
        opacity: 0,
        duration: 0.9,
        ease: "bounce.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          toggleActions: "play none none reverse",
        },
      });
    });
  }

  /* Tarjetas al hacer scroll */
  function tarjetas() {
    const datos = $$(".dato");
    gsap.set(datos, { y: 60, opacity: 0 });
    ScrollTrigger.batch(datos, {
      start: "top 88%",
      once: true,
      onEnter: (lote) =>
        gsap.to(lote, {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: "back.out(1.4)",
        }),
    });
    $$(".tarjeta-wrap").forEach((el, i) => {
      gsap.from(el, {
        xPercent: i % 2 === 0 ? -30 : 30,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          toggleActions: "play none none reverse",
        },
      });
    });
  }

  /* Cifras: contadores */
  function cifras(animar) {
    $$("[data-contador]").forEach((el) => {
      const fin = Number(el.dataset.contador);
      const formato = (n) => Math.round(n).toLocaleString("es-ES");
      if (!animar) {
        el.textContent = formato(fin);
        return;
      }
      const o = { v: 0 };
      el.textContent = "0";
      gsap.to(o, {
        v: fin,
        duration: 1.8,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = formato(o.v);
        },
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          toggleActions: "play none none reverse",
        },
      });
    });
  }
})();
