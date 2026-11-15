const carousel = document.querySelector<HTMLElement>("#parcours");

if (carousel) {
  const slides = Array.from(carousel.querySelectorAll<HTMLElement>("[data-carousel-slide]"));
  const steps = Array.from(carousel.querySelectorAll<HTMLAnchorElement>("[data-carousel-step]"));
  const controls = carousel.querySelector<HTMLElement>("[data-carousel-controls]");
  const previousButton = carousel.querySelector<HTMLButtonElement>("[data-carousel-previous]");
  const nextButton = carousel.querySelector<HTMLButtonElement>("[data-carousel-next]");
  const viewport = carousel.querySelector<HTMLElement>("[data-carousel-viewport]");
  const announcement = carousel.querySelector<HTMLElement>("[data-carousel-announcement]");

  if (
    slides.length > 1 &&
    steps.length === slides.length &&
    controls &&
    previousButton &&
    nextButton &&
    viewport &&
    announcement
  ) {
    let activeIndex = 0;

    const indexFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return -1;

      const target = document.getElementById(id);
      const slide = target?.closest<HTMLElement>("[data-carousel-slide]");
      return slide ? slides.indexOf(slide) : -1;
    };

    const activate = (index: number, direction: "next" | "previous") => {
      activeIndex = index;
      carousel.dataset.carouselDirection = direction;
      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === index;
        slide.hidden = !isActive;
        slide.toggleAttribute("data-carousel-active", isActive);
      });
      steps.forEach((step, stepIndex) => {
        if (stepIndex === index) {
          step.setAttribute("aria-current", "step");
        } else {
          step.removeAttribute("aria-current");
        }
      });

      previousButton.disabled = index === 0;
      nextButton.disabled = index === slides.length - 1;
      announcement.textContent = `Étape ${index + 1} sur ${slides.length} : ${
        slides[index].querySelector("article")?.getAttribute("aria-label") ?? ""
      }`;
    };

    const activateFromHash = (scrollToTarget: boolean) => {
      const index = indexFromHash();
      if (index < 0) return;

      activate(index, index < activeIndex ? "previous" : "next");
      if (!scrollToTarget) return;

      requestAnimationFrame(() => {
        const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
        (target ?? slides[index]).scrollIntoView({
          block: "start",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      });
    };

    const navigateToStep = (index: number) => {
      if (index < 0 || index >= slides.length || index === activeIndex) return;

      const direction = index < activeIndex ? "previous" : "next";
      window.history.pushState(null, "", `#${slides[index].id}`);
      activate(index, direction);
    };

    carousel.dataset.carouselEnabled = "true";
    controls.hidden = false;
    const initialIndex = indexFromHash();
    activate(Math.max(initialIndex, 0), "next");
    if (initialIndex >= 0) requestAnimationFrame(() => slides[initialIndex].scrollIntoView());

    window.addEventListener("hashchange", () => activateFromHash(true));
    window.addEventListener("popstate", () => {
      if (!window.location.hash) {
        activate(0, activeIndex > 0 ? "previous" : "next");
      } else {
        activateFromHash(false);
      }
    });

    steps.forEach((step, index) => {
      step.addEventListener("click", (event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        event.preventDefault();
        navigateToStep(index);
      });
    });

    previousButton.addEventListener("click", () => navigateToStep(activeIndex - 1));
    nextButton.addEventListener("click", () => navigateToStep(activeIndex + 1));

    let touchStart: { x: number; y: number } | undefined;

    viewport.addEventListener(
      "touchstart",
      (event) => {
        if (event.touches.length !== 1) {
          touchStart = undefined;
          return;
        }

        touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      },
      { passive: true }
    );

    viewport.addEventListener(
      "touchend",
      (event) => {
        if (!touchStart) return;

        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - touchStart.x;
        const deltaY = touch.clientY - touchStart.y;
        touchStart = undefined;

        if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

        if (deltaX < 0 && activeIndex < slides.length - 1) {
          navigateToStep(activeIndex + 1);
        } else if (deltaX > 0 && activeIndex > 0) {
          navigateToStep(activeIndex - 1);
        }
      },
      { passive: true }
    );
  }
}
