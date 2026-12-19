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
  // Las letras caen como ladrillos
  const tlHero = gsap.timeline({ defaults: { ease: "bounce.out" } });

  tlHero
    .from(".hero-letra", {
      y: -400,
      opacity: 0,
      duration: 0.9,
      stagger: 0.07,
    })

    .from(
      ".hero-texto, .hero-boton",
      {
        y: 20,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: "power2.out",
      },
      "-=0.4",
    );
}
