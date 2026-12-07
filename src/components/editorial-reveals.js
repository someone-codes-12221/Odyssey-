export function createEditorialRevealController(root) {
  if (!root) return { refresh() {}, destroy() {} };

  const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)") || null;
  let observer = null;
  let observed = new Set();
  let destroyed = false;

  const stopObserving = () => {
    observer?.disconnect();
    observer = null;
    observed.clear();
  };

  const revealImmediately = () => {
    root.classList.remove("editorial-motion-ready");
    root.querySelectorAll("[data-editorial-reveal]").forEach((element) => {
      element.classList.add("is-revealed");
    });
  };

  const handleEntries = (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer?.unobserve(entry.target);
      observed.delete(entry.target);
    });
  };

  const refresh = () => {
    if (destroyed) return;
    if (!observer) {
      revealImmediately();
      return;
    }

    observed.forEach((element) => observer.unobserve(element));
    observed.clear();

    root.querySelectorAll("[data-editorial-reveal]").forEach((element) => {
      if (element.classList.contains("is-revealed")) return;
      observer.observe(element);
      observed.add(element);
    });
  };

  const configure = () => {
    if (destroyed) return;
    stopObserving();

    if (motionQuery?.matches || typeof window.IntersectionObserver !== "function") {
      revealImmediately();
      return;
    }

    root.classList.add("editorial-motion-ready");
    try {
      observer = new IntersectionObserver(handleEntries, {
        root: null,
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.12
      });
      refresh();
    } catch {
      stopObserving();
      revealImmediately();
    }
  };

  const handleMotionChange = () => configure();
  if (motionQuery?.addEventListener) motionQuery.addEventListener("change", handleMotionChange);
  else motionQuery?.addListener?.(handleMotionChange);

  configure();

  return {
    refresh,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopObserving();
      if (motionQuery?.removeEventListener) motionQuery.removeEventListener("change", handleMotionChange);
      else motionQuery?.removeListener?.(handleMotionChange);
      root.classList.remove("editorial-motion-ready");
    }
  };
}