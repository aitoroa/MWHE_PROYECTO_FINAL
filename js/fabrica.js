(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const HEADER = 64;

  document.querySelectorAll('.media img').forEach((img) => {
    const drop = () => img.remove();
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener('error', drop, { once: true });
  });
  document.querySelectorAll('.media video').forEach((video) => {
    if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) { video.remove(); return; }
    video.querySelector('source')?.addEventListener('error', () => video.remove(), { once: true });
  });
  if (reduceMotion) {
    document.querySelectorAll('.js-video').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });
  }

  /* Lenis */
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.lenis = lenis;
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollToY = (y) => (window.lenis ? window.lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: 'smooth' }));

  /* Enlaces del hero */
  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  document.addEventListener('click', (e) => {
    const enlace = e.target.closest('.fx-hero a[href^="#"]');
    if (!enlace || reduceMotion) return;
    const destino = document.querySelector(enlace.getAttribute('href'));
    if (!destino) return;
    e.preventDefault();
    e.stopPropagation();
    if (window.lenis) window.lenis.scrollTo(destino, { offset: -HEADER, duration: 2.4, easing: suave });
    else window.scrollTo({ top: destino.getBoundingClientRect().top + window.scrollY - HEADER, behavior: 'smooth' });
  }, true);

  /* AOS */
  if (typeof window.AOS !== 'undefined') {
    AOS.init({ once: true, duration: 800, easing: 'ease-out-cubic', offset: 80, disable: reduceMotion });
  }

  /* GSAP */
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    /* Hero */
    mm.add('(prefers-reduced-motion: no-preference)', () => {

      gsap.to('.fx-hero__inner', {
        yPercent: -18, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.fx-hero', start: 'top top', end: 'bottom top', scrub: true }
      });

    });

    /* Introducción */
    const intro = (final, distancia) => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.fx-intro', start: `top top+=${HEADER}`, end: final,
          pin: true, scrub: true, invalidateOnRefresh: true
        }
      });
      tl.fromTo('.fx-intro__text', { opacity: .3, scale: .96 }, { opacity: 1, scale: 1, duration: .35, ease: 'none' }, 0)
        .to('.sc--l', { x: () => -window.innerWidth * distancia, opacity: 0, rotate: -4, stagger: .04, duration: 1, ease: 'power1.in' }, .15)
        .to('.sc--r', { x: () =>  window.innerWidth * distancia, opacity: 0, rotate:  4, stagger: .04, duration: 1, ease: 'power1.in' }, .15);
    };
    mm.add('(min-width: 48rem) and (prefers-reduced-motion: no-preference)', () => intro('+=130%', .62));
    mm.add('(max-width: 47.99rem) and (prefers-reduced-motion: no-preference)', () => intro('+=70%', .75));

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
