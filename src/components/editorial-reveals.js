export function createEditorialRevealController(root) {
  if (!root) return { refresh() {}, destroy() {} };

  let observer = null;
  let destroyed = false;

  const revealAll = () => {
    root.querySelectorAll("[data-editorial-reveal]").forEach((element) => {
      element.classList.add("is-revealed");
    });
  };

  const observe = () => {
    observer?.disconnect();
    observer = null;
    if (destroyed) return;

    const targets = [...root.querySelectorAll("[data-editorial-reveal]:not(.is-revealed)")];
    if (!targets.length) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        typeof window.IntersectionObserver !== "function") {
      revealAll();
      return;
    }

    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer?.unobserve(entry.target);
      });
    }, { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.08 });

    targets.forEach((target) => observer.observe(target));
  };

  observe();
  return {
    refresh() {
      if (!destroyed) observe();
    },
    destroy() {
      destroyed = true;
      observer?.disconnect();
      observer = null;
    }
  };
}
