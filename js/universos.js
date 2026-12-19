const verMarcadores = window.location.search.includes("marcadores");

const reducirMovimiento = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis();
window.lenis = lenis;

lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add(function (tiempo) {
  lenis.raf(tiempo * 1000);
});
gsap.ticker.lagSmoothing(0);

if (reducirMovimiento) {
  document.documentElement.classList.remove("js");
} else {
  animarPagina();
}

function animarPagina() {
  /* ---------- 1 · ... ---------- */
}
