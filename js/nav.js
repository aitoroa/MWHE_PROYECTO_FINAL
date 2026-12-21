// Navbar: menú móvil, enlaces internos, mosaico de fichas de los enlaces y cursor (mano y pinza).
(() => {
  /* Menú móvil (hamburguesa) */
  const toggle = document.getElementById("nav-toggle");
  const menu = document.getElementById("nav-menu");
  const desktop = window.matchMedia("(min-width: 48rem)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.dataset.open = String(open);
    if (window.lenis) open ? window.lenis.stop() : window.lenis.start();
  }

  toggle.addEventListener("click", () =>
    setOpen(toggle.getAttribute("aria-expanded") !== "true"),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
  desktop.addEventListener("change", () => setOpen(false));

  /* Enlaces internos con scroll suave (Lenis) */
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target =
      link.getAttribute("href") === "#top"
        ? 0
        : document.querySelector(link.getAttribute("href"));
    if (target === null) return;
    e.preventDefault();
    if (window.lenis) window.lenis.scrollTo(target, { offset: -64 });
    else target === 0 ? window.scrollTo(0, 0) : target.scrollIntoView();
    if (target !== 0) target.focus({ preventScroll: true });
  });

  /* Mosaico de fichas de los enlaces */
  const COLORS = ["red", "blue", "green", "yellow", "orange"];
  const UNIT = 20;

  function pick(avoid) {
    const options = COLORS.filter((c) => !avoid.includes(c));
    return options[Math.floor(Math.random() * options.length)];
  }

  function buildMosaic(link) {
    link.querySelector(".mosaic")?.remove();

    const cols = Math.max(2, Math.round(link.offsetWidth / UNIT));
    const rows = Math.max(1, Math.round(link.offsetHeight / UNIT));
    const mosaic = document.createElement("span");
    mosaic.className = "mosaic";
    mosaic.setAttribute("aria-hidden", "true");
    mosaic.style.setProperty("--cols", cols);
    mosaic.style.setProperty("--rows", rows);

    let above = [];
    for (let r = 0; r < rows; r++) {
      const current = [];
      let c = 0;
      while (c < cols) {
        const span = cols - c >= 2 && Math.random() < 0.5 ? 2 : 1;
        const color = pick(
          [current[c - 1], above[c], above[c + span - 1]].filter(Boolean),
        );
        const brick = document.createElement("span");
        brick.className = `b c-${color}`;
        brick.style.gridColumn = `${c + 1} / span ${span}`;
        brick.style.gridRow = String(r + 1);
        brick.style.setProperty("--n", span);
        brick.style.setProperty(
          "--d",
          `${(rows - 1 - r) * 90 + Math.random() * 140}ms`,
        );
        mosaic.appendChild(brick);
        for (let k = 0; k < span; k++) current[c + k] = color;
        c += span;
      }
      above = current;
    }
    link.appendChild(mosaic);
    return mosaic;
  }

  function explode(link) {
    const mosaic = link.querySelector(".mosaic") || buildMosaic(link);
    const lr = link.getBoundingClientRect();
    const lx = lr.left + lr.width / 2;
    const ly = lr.top + lr.height / 2;

    mosaic.classList.remove("is-on", "is-off");
    mosaic.classList.add("is-boom");
    mosaic.querySelectorAll(".b").forEach((b) => {
      const r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2 - lx;
      const cy = r.top + r.height / 2 - ly;
      b.style.setProperty("--dx", `${cx * 2.4 + (Math.random() - 0.5) * 70}px`);
      b.style.setProperty(
        "--dy",
        `${cy * 2.4 - 20 + (Math.random() - 0.5) * 70}px`,
      );
      b.style.setProperty("--rot", `${(Math.random() - 0.5) * 540}deg`);
      b.style.setProperty("--bd", `${Math.random() * 60}ms`);
    });

    link.dataset.boom = "1";
    clearTimeout(link._t);
    link._t = setTimeout(() => {
      mosaic.remove();
      link.classList.remove("is-lit");
    }, 750);
  }

  document.querySelectorAll(".nav-link").forEach((link) => {
    const on = () => {
      if (link.dataset.boom) return;
      const existing = link.querySelector(".mosaic.is-on");
      if (existing) return;
      clearTimeout(link._t);
      link.classList.add("is-lit");
      buildMosaic(link).classList.add("is-on");
    };

    const off = () => {
      if (link.dataset.boom) {
        delete link.dataset.boom;
        return;
      }
      const mosaic = link.querySelector(".mosaic");
      if (!mosaic) return;
      mosaic.classList.replace("is-on", "is-off");
      clearTimeout(link._t);
      link._t = setTimeout(() => {
        mosaic.remove();
        link.classList.remove("is-lit");
      }, 260);
    };

    link.addEventListener("pointerenter", on);
    link.addEventListener("pointerleave", off);
    link.addEventListener("focus", on);
    link.addEventListener("blur", off);

    link.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const isCurrent = link.getAttribute("aria-current") === "page";

      if (reduceMotion.matches) {
        if (isCurrent) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      }

      e.preventDefault();
      explode(link);
      if (isCurrent) {
        setTimeout(() => setOpen(false), 650);
      } else {
        const href = link.href;
        setTimeout(() => {
          window.location.href = href;
        }, 450);
      }
    });
  });

  /* Al hacer clic la mano se cierra como una pinza (se mantiene un instante para que se vea en un clic rápido) */
  if (window.matchMedia("(pointer: fine)").matches) {
    // Precarga de las manos: si no, la cerrada se descarga justo en el primer clic y el cursor tarda en cambiar
    [
      "mano-abierta",
      "mano-abierta-2x",
      "mano-cerrada",
      "mano-cerrada-2x",
    ].forEach((nombre) => {
      new Image().src = `media/universos/${nombre}.png`;
    });
    const html = document.documentElement;
    let temporizador;
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        clearTimeout(temporizador);
        html.classList.add("pinza");
      },
      true,
    );
    const soltar = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => html.classList.remove("pinza"), 220);
    };
    window.addEventListener("pointerup", soltar, true);
    window.addEventListener("pointercancel", soltar, true);
  }

  /* Cursor de mano también sobre los visores 3D (por defecto usan el del sistema) */
  if (
    window.matchMedia("(pointer: fine)").matches &&
    "adoptedStyleSheets" in document
  ) {
    const dir = "media/universos/";
    const cursor = (n, x, y, resto) =>
      `cursor: url("${dir}${n}.png") ${x} ${y}, ${resto} !important;` +
      `cursor: -webkit-image-set(url("${dir}${n}.png") 1x, url("${dir}${n}-2x.png") 2x) ${x} ${y}, ${resto} !important;` +
      `cursor: image-set(url("${dir}${n}.png") 1x, url("${dir}${n}-2x.png") 2x) ${x} ${y}, ${resto} !important;`;
    const css =
      `.userInput, .userInput *, canvas { ${cursor("mano-abierta", 5, 10, "auto")} }` +
      ` .userInput:active, .userInput:active *, canvas:active { ${cursor("mano-cerrada", 5, 10, "grabbing")} }`;
    customElements.whenDefined("model-viewer").then(() => {
      document.querySelectorAll("model-viewer").forEach((mv) => {
        if (!mv.shadowRoot) return;
        const hoja = new CSSStyleSheet();
        hoja.replaceSync(css);
        mv.shadowRoot.adoptedStyleSheets = [
          ...mv.shadowRoot.adoptedStyleSheets,
          hoja,
        ];
      });
    });
  }
})();
