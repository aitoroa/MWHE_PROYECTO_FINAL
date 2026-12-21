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

/* ---------- Pantalla de carga del ladrillo 3D ---------- */
const modelo = document.querySelector(".modelo");
const carga = document.querySelector(".carga");

// model-viewer avisa de cuánto lleva cargado (de 0 a 1)
modelo.addEventListener("progress", function (evento) {
  const porcentaje = Math.round(evento.detail.totalProgress * 100);
  carga.querySelector(".carga-relleno").style.width = porcentaje + "%";
  carga.querySelector(".carga-porcentaje").textContent = porcentaje + " %";
});

modelo.addEventListener("load", function () {
  if (reducirMovimiento) {
    carga.hidden = true;
    return;
  }
  gsap.to(carga, {
    opacity: 0,
    duration: 0.4,
    onComplete: function () {
      carga.hidden = true;
    },
  });
});

if (modelo.loaded) {
  carga.hidden = true;
}

modelo.addEventListener("error", function () {
  carga.querySelector(".carga-porcentaje").textContent =
    "No se ha podido cargar el modelo";
});

/* ---------- UNIVERSOS: abrir y cerrar cada banner ---------- */
const botonesMundo = document.querySelectorAll(".mundo-boton");

function piezasDe(boton) {
  const detalle = document.getElementById(boton.getAttribute("aria-controls"));
  const piezas = detalle.querySelectorAll(".detalle-anim, .detalle-imagen");
  gsap.killTweensOf(detalle);
  gsap.killTweensOf(piezas);
  gsap.set(piezas, { clearProps: "all" });
  gsap.set(detalle, { clearProps: "height" });
  return { detalle: detalle, piezas: piezas };
}

function abrirMundo(boton) {
  const { detalle } = piezasDe(boton);
  boton.setAttribute("aria-expanded", "true");
  boton.querySelector(".mundo-accion").textContent = "Cerrar";
  detalle.hidden = false;

  if (reducirMovimiento) {
    ScrollTrigger.refresh();
    return;
  }

  const tlAbrir = gsap.timeline({
    onComplete: function () {
      ScrollTrigger.refresh();
    },
  });

  tlAbrir
    .from(detalle, {
      height: 0,
      duration: 0.6,
      ease: "power3.inOut",
      clearProps: "height",
    })
    .from(
      detalle.querySelectorAll(".detalle-anim"),
      {
        y: 30,
        opacity: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: "power2.out",
      },
      "-=0.25",
    )
    .from(
      detalle.querySelector(".detalle-imagen"),
      {
        scale: 1.15,
        duration: 0.9,
        ease: "power2.out",
      },
      0,
    );
}

function cerrarMundo(boton, sinAnimacion) {
  const { detalle } = piezasDe(boton);
  boton.setAttribute("aria-expanded", "false");
  boton.querySelector(".mundo-accion").textContent = "Ver más";

  if (reducirMovimiento || sinAnimacion) {
    detalle.hidden = true;
    ScrollTrigger.refresh();
    return;
  }

  gsap.to(detalle, {
    height: 0,
    duration: 0.45,
    ease: "power3.inOut",
    onComplete: function () {
      detalle.hidden = true;
      gsap.set(detalle, { clearProps: "height" });
      ScrollTrigger.refresh();
    },
  });
}

botonesMundo.forEach(function (boton) {
  boton.addEventListener("click", function () {
    const estabaAbierto = boton.getAttribute("aria-expanded") === "true";
    const antes = boton.getBoundingClientRect().top;
    botonesMundo.forEach(function (otro) {
      if (otro !== boton && otro.getAttribute("aria-expanded") === "true") {
        cerrarMundo(otro, true);
      }
    });
    const despues = boton.getBoundingClientRect().top;
    if (despues !== antes) {
      lenis.scrollTo(lenis.scroll + despues - antes, { immediate: true });
    }

    if (estabaAbierto) {
      cerrarMundo(boton);
    } else {
      abrirMundo(boton);
    }
  });
});

document.querySelectorAll(".mundo-cerrar").forEach(function (cerrar) {
  cerrar.addEventListener("click", function () {
    const boton = cerrar.closest(".mundo").querySelector(".mundo-boton");
    cerrarMundo(boton);
    boton.focus();
  });
});

/* ---------- MODAL DEL PRODUCTO ---------- */
const modal = document.querySelector("#modal");
let botonQueAbrio = null;

function abrirModal(boton) {
  const tarjeta = boton.closest(".tarjeta");
  const imagen = tarjeta.querySelector(".tarjeta-imagen");
  const modalImagen = modal.querySelector(".modal-imagen");

  // La cabecera del modal copia el color y la foto del set de la tarjeta
  modalImagen.style.backgroundColor = getComputedStyle(imagen).backgroundColor;
  const foto = imagen.querySelector("img").cloneNode();
  foto.className = "max-h-80 w-full object-contain drop-shadow-xl";
  foto.removeAttribute("loading");
  modalImagen.replaceChildren(foto);

  modal.querySelector(".modal-universo").textContent = tarjeta
    .querySelector(".tarjeta-universo")
    .textContent.trim();
  modal.querySelector("#modal-titulo").textContent = tarjeta
    .querySelector(".tarjeta-nombre")
    .textContent.trim();
  modal.querySelector(".modal-piezas").textContent =
    tarjeta.querySelector(".tarjeta-piezas").textContent;
  modal.querySelector(".modal-edad").textContent =
    tarjeta.querySelector(".tarjeta-edad").textContent;
  modal.querySelector(".modal-ref").textContent = tarjeta.dataset.ref;
  modal.querySelector(".modal-desc").textContent = tarjeta.dataset.desc;
  modal.querySelector(".modal-enlace").href = tarjeta.dataset.url;

  botonQueAbrio = boton;
  modal.setAttribute("aria-hidden", "false");
  lenis.stop();
  modal.querySelector(".modal-cerrar").focus();

  if (!reducirMovimiento) {
    animarModal();
  }
}

// El fondo se oscurece y la caja salta hacia arriba, como una pieza al encajar
function animarModal() {
  const fondo = modal.querySelector("[data-cerrar]:not(button)");
  const caja = modal.querySelector(".modal-caja");
  gsap.killTweensOf([fondo, caja]);
  gsap.set([fondo, caja], { clearProps: "all" });

  gsap.from(fondo, { opacity: 0, duration: 0.3 });
  gsap.from(caja, {
    y: 80,
    scale: 0.9,
    opacity: 0,
    duration: 0.5,
    ease: "back.out(1.6)",
  });
}

function cerrarModal() {
  modal.setAttribute("aria-hidden", "true");
  lenis.start();
  if (botonQueAbrio) {
    botonQueAbrio.focus();
  }
}

document.querySelector(".rejilla").addEventListener("click", function (evento) {
  const boton = evento.target.closest(".abrir-modal");
  if (boton) {
    abrirModal(boton);
  }
});

modal.addEventListener("click", function (evento) {
  if (evento.target.closest("[data-cerrar]")) {
    cerrarModal();
  }
});

document.addEventListener("keydown", function (evento) {
  if (modal.getAttribute("aria-hidden") === "true") {
    return;
  }

  if (evento.key === "Escape") {
    cerrarModal();
  }

  if (evento.key === "Tab") {
    const enfocables = modal.querySelectorAll("a[href], button");
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }
});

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
    )
    // Ladrillo 3D girando
    .from(
      ".hero-pieza",
      {
        scale: 0.6,
        rotate: -20,
        opacity: 0,
        duration: 1,
        ease: "back.out(1.7)",
      },
      "<",
    );

  gsap.fromTo(
    ".hero-pieza",
    { rotate: 0, y: 0 },
    {
      rotate: 25,
      y: 120,
      ease: "none",
      immediateRender: false,
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
        markers: verMarcadores,
      },
    },
  );

  // La frase se queda fija y se ilumina palabra a palabra (pin + scrub)
  const frase = document.querySelector(".frase-texto");
  frase.innerHTML = frase.textContent
    .trim()
    .split(/\s+/)
    .map(function (palabra) {
      return '<span class="palabra">' + palabra + "</span>";
    })
    .join(" ");

  gsap.from(".palabra", {
    opacity: 0.15,
    stagger: 0.1,
    ease: "none",
    scrollTrigger: {
      trigger: ".frase",
      start: "top top",
      end: "+=120%",
      pin: true,
      scrub: true,
      markers: verMarcadores,
    },
  });

  // Los banners entran desde los lados y sus círculos aparecen uno a uno
  gsap.utils.toArray(".mundo").forEach(function (mundo, i) {
    const tlMundo = gsap.timeline({
      scrollTrigger: {
        trigger: mundo,
        start: "top 85%",
        once: true,
        markers: verMarcadores,
      },
    });

    tlMundo
      .from(mundo, {
        xPercent: i % 2 === 0 ? -30 : 30,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
      })
      .from(
        mundo.querySelectorAll(".mundo-stud"),
        {
          scale: 0,
          duration: 0.35,
          stagger: 0.1,
          ease: "back.out(3)",
        },
        "-=0.2",
      );
  });

  // Animación de las tarjetas del catálogo siguiendo el scroll.
  gsap.utils.toArray(".tarjeta").forEach(function (tarjeta, i) {
    gsap.fromTo(
      tarjeta,
      { y: 150, opacity: 0, scale: 0.9, rotate: i % 2 === 0 ? -4 : 4 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        rotate: 0,
        ease: "power2.out",
        onComplete: function () {
          gsap.set(tarjeta, { clearProps: "transform,translate,rotate,scale" });
        },
        scrollTrigger: {
          trigger: tarjeta,
          start: function () {
            return "top+=" + columnaDe(tarjeta) * 70 + " bottom";
          },
          end: function () {
            return "top+=" + columnaDe(tarjeta) * 70 + " 60%";
          },
          scrub: 1,
          invalidateOnRefresh: true,
          markers: verMarcadores,
        },
      },
    );
  });
}

function columnaDe(tarjeta) {
  const fila = [...tarjeta.parentElement.children].filter(function (otra) {
    return otra.offsetTop === tarjeta.offsetTop;
  });
  return fila.indexOf(tarjeta);
}
