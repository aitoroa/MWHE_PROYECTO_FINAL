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

  /* Estado del proceso */
  const process = document.querySelector('.fx-process');
  const steps = [...document.querySelectorAll('.fx-step')];
  const current = document.querySelector('.js-current');
  const setActive = (i) => {
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    if (current) current.textContent = String(i + 1).padStart(2, '0');
  };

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

    /* Carrusel de escritorio */
    mm.add('(min-width: 64rem) and (prefers-reduced-motion: no-preference)', () => {
      const track = document.querySelector('.fx-track');
      const slides = [...document.querySelectorAll('.fx-slide')];
      const n = slides.length;
      process.classList.add('is-pinned');

      const tween = gsap.to(track, {
        x: () => -(slides[n - 1].offsetLeft - slides[0].offsetLeft),
        ease: 'none',
        scrollTrigger: {
          trigger: process, start: `top top+=${HEADER}`,
          end: () => `+=${(n - 1) * window.innerHeight}`,
          pin: true, scrub: .6, invalidateOnRefresh: true,
          snap: { snapTo: 1 / (n - 1), duration: { min: .2, max: .6 }, ease: 'power1.inOut' },
          onUpdate: (self) => setActive(Math.round(self.progress * (n - 1)))
        }
      });

      const goTo = (i) => {
        const st = tween.scrollTrigger;
        const target = Math.max(0, Math.min(n - 1, i));
        scrollToY(st.start + (st.end - st.start) * (target / (n - 1)));
      };
      const active = () => steps.findIndex((s) => s.classList.contains('is-active'));
      const prev = () => goTo(active() - 1);
      const next = () => goTo(active() + 1);
      document.querySelector('.js-prev').addEventListener('click', prev);
      document.querySelector('.js-next').addEventListener('click', next);

      return () => {
        process.classList.remove('is-pinned');
        document.querySelector('.js-prev').removeEventListener('click', prev);
        document.querySelector('.js-next').removeEventListener('click', next);
        steps.forEach((s) => s.classList.add('is-active'));
      };
    });

    /* Separador */
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.fx-marquee__line', { xPercent: 0 }, {
        xPercent: -50, ease: 'none',
        scrollTrigger: { trigger: '.fx-marquee', start: 'top bottom', end: 'bottom top', scrub: true }
      });
      gsap.utils.toArray('.fb').forEach((b) => {
        const speed = Number(b.dataset.speed) || 1;
        gsap.fromTo(b, { y: 120 * speed, rotate: `-=${20 * speed}` }, {
          y: -120 * speed, rotate: `+=${40 * speed}`, ease: 'none',
          scrollTrigger: { trigger: '.fx-marquee', start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
