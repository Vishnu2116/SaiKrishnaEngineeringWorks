(() => {
  function pagePath(url) {
    return new URL(url, location.href).pathname.replace(/\/index\.html$/, "/");
  }

  function initNavigation(header) {
    const toggle = header.querySelector("#navToggle");
    const nav = header.querySelector("#mainNav");
    const desktop = matchMedia("(min-width: 56.25rem)");

    if (!toggle || !nav) return;

    const currentPage = pagePath(location.href);
    nav.querySelectorAll("a").forEach((link) => {
      if (pagePath(link.href) === currentPage) {
        link.setAttribute("aria-current", "page");
      }
    });

    const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

    function setMenu(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      nav.inert = !desktop.matches && !open;
    }

    toggle.addEventListener("click", () => setMenu(!isOpen()));

    nav.addEventListener("click", (event) => {
      if (isOpen() && event.target.closest("a")) {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        event.preventDefault();
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (isOpen() && !header.contains(event.target)) {
        const focusWasInMenu = nav.contains(document.activeElement);
        setMenu(false);
        if (focusWasInMenu) toggle.focus();
      }
    });

    header.addEventListener("focusout", (event) => {
      if (isOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) {
        setMenu(false);
      }
    });

    desktop.addEventListener("change", () => {
      const focusWasInMenu = nav.contains(document.activeElement);
      setMenu(false);
      if (!desktop.matches && focusWasInMenu) toggle.focus();
    });

    setMenu(false);
  }

  async function loadFragment(id, initialize) {
    const mount = document.getElementById(id);
    if (!mount) return;

    try {
      const response = await fetch(`${id}.html`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      const component = template.content.querySelector(id);
      if (!component) throw new Error(`Missing ${id} element`);
      mount.replaceChildren(component);
      if (initialize) initialize(mount);
    } catch (error) {
      console.error(`Could not load ${id}.`, error);
    }
  }

  function initHomeCounters() {
    const counters = document.querySelectorAll(".home-stats [data-count-to]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!counters.length || motion.matches || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const counter = entry.target;
        observer.unobserve(counter);
        if (motion.matches) continue;

        const target = Number(counter.dataset.countTo);
        const suffix = counter.dataset.countSuffix || "";
        const start = performance.now();

        function tick(now) {
          const progress = motion.matches ? 1 : Math.min((now - start) / 1200, 1);
          const eased = 1 - (1 - progress) ** 3;
          counter.textContent = Math.round(target * eased) + suffix;
          if (progress < 1) requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });

    counters.forEach((counter) => observer.observe(counter));
  }

  function initPageReveals() {
    const items = document.querySelectorAll(
      ".home [data-home-reveal], .about-page [data-about-reveal], .products-page [data-products-reveal], .clients-page [data-clients-reveal]"
    );
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!items.length || motion.matches || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!motion.matches) entry.target.classList.add("is-revealed");
      }
    }, { rootMargin: "0px 0px -16px" });

    items.forEach((item) => observer.observe(item));
  }

  function initCatalogue(disclosure) {
    const summary = disclosure.querySelector("summary");
    const section = document.getElementById(summary.getAttribute("aria-controls"));
    const heading = section.querySelector("h2");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    disclosure.open = location.hash === `#${section.id}` || location.hash === `#${heading.id}`;

    summary.addEventListener("click", () => {
      if (disclosure.open) return;
      requestAnimationFrame(() => {
        if (!disclosure.open) return;
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ behavior: motion.matches ? "auto" : "smooth", block: "start" });
      });
    });
  }

  function initContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;
    const button = form.querySelector('button[type="submit"]');
    const success = document.getElementById("success-message");
    const error = document.getElementById("error-message");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      form.setAttribute("aria-busy", "true");
      success.hidden = true;
      error.hidden = true;

      try {
        const response = await fetch(form.action, {
          method: form.method,
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (!response.ok || (await response.json())?.success !== true) {
          error.hidden = false;
          return;
        }
        form.reset();
        success.hidden = false;
      } catch {
        error.hidden = false;
      } finally {
        form.removeAttribute("aria-busy");
        button.disabled = false;
      }
    });
  }

  loadFragment("header", initNavigation);
  loadFragment("footer");
  initHomeCounters();
  initPageReveals();
  document.querySelectorAll(".products-page__disclosure, .clients-page__disclosure").forEach(initCatalogue);
  initContactForm();
})();
