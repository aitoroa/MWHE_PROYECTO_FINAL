(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const HEADER = 64;

  /* Imágenes y vídeos */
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

})();
