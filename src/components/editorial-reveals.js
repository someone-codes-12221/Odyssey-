export function createEditorialRevealController(root) {
  if (!root) return { refresh() {}, destroy() {} };

  const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)") || null;
  const supportsViewTimeline = Boolean(
    window.CSS?.supports?.("animation-timeline: view()") ||
    window.CSS?.supports?.("view-timeline-name: --odyssey-scene")
  );

  let revealObserver = null;
  let sceneObserver = null;
  let observedReveals = new Set();
  let activeScenes = new Set();
  let frame = 0;
  let destroyed = false;
  let fallbackListenersAttached = false;

  const isReduced = () => Boolean(motionQuery?.matches);

  const clearSceneValues = () => {
    activeScenes.forEach((scene) => {
      scene.style.removeProperty("--editorial-progress");
      scene.style.removeProperty("--editorial-heading-y");
      scene.style.removeProperty("--editorial-copy-y");
      scene.style.removeProperty("--editorial-art-y");
      scene.style.removeProperty("--editorial-art-scale");
      scene.style.removeProperty("--editorial-compass-y");
    });
    activeScenes.clear();
  };

  const stopObservers = () => {
    revealObserver?.disconnect();
    sceneObserver?.disconnect();
    revealObserver = null;
    sceneObserver = null;
    observedReveals.clear();
    clearSceneValues();
  };

  const revealImmediately = () => {
    root.classList.remove("editorial-motion-ready");
    root.querySelectorAll("[data-editorial-reveal]").forEach((element) => {
      element.classList.add("is-revealed");
    });
  };

  const updateSceneProgress = () => {
    frame = 0;
    if (destroyed || isReduced() || supportsViewTimeline || !activeScenes.size) return;

    const viewportHeight = Math.max(window.innerHeight || 1, 1);
    const measurements = [];

    // Read geometry first, then write only compositor-friendly transform variables.
    activeScenes.forEach((scene) => {
      measurements.push([scene, scene.getBoundingClientRect()]);
    });

    measurements.forEach(([scene, rect]) => {
      const progress = Math.max(0, Math.min(1,
        (viewportHeight - rect.top) / (viewportHeight + Math.max(rect.height, 1))
      ));
      const centered = 0.5 - progress;
      scene.style.setProperty("--editorial-progress", progress.toFixed(3));
      scene.style.setProperty("--editorial-heading-y", (centered * 34).toFixed(1) + "px");
      scene.style.setProperty("--editorial-copy-y", (centered * 20).toFixed(1) + "px");
      scene.style.setProperty("--editorial-art-y", (centered * 48).toFixed(1) + "px");
      scene.style.setProperty("--editorial-art-scale", (1.055 + progress * 0.035).toFixed(3));
      scene.style.setProperty("--editorial-compass-y", (centered * 54).toFixed(1) + "px");
    });
  };

  const scheduleSceneProgress = () => {
    if (destroyed || isReduced() || supportsViewTimeline || frame) return;
    frame = window.requestAnimationFrame
      ? window.requestAnimationFrame(updateSceneProgress)
      : (updateSceneProgress(), 0);
  };

  const handleRevealEntries = (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      revealObserver?.unobserve(entry.target);
      observedReveals.delete(entry.target);
    });
  };

  const handleSceneEntries = (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) activeScenes.add(entry.target);
      else {
        activeScenes.delete(entry.target);
        entry.target.style.removeProperty("--editorial-progress");
        entry.target.style.removeProperty("--editorial-heading-y");
        entry.target.style.removeProperty("--editorial-copy-y");
        entry.target.style.removeProperty("--editorial-art-y");
        entry.target.style.removeProperty("--editorial-art-scale");
        entry.target.style.removeProperty("--editorial-compass-y");
      }
    });
    scheduleSceneProgress();
  };

  const attachFallbackListeners = () => {
    if (fallbackListenersAttached || supportsViewTimeline || isReduced()) return;
    window.addEventListener("scroll", scheduleSceneProgress, { passive: true });
    window.addEventListener("resize", scheduleSceneProgress, { passive: true });
    fallbackListenersAttached = true;
  };

  const detachFallbackListeners = () => {
    if (!fallbackListenersAttached) return;
    window.removeEventListener("scroll", scheduleSceneProgress);
    window.removeEventListener("resize", scheduleSceneProgress);
    fallbackListenersAttached = false;
    if (frame && window.cancelAnimationFrame) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const observeCurrentMarkup = () => {
    stopObservers();
    if (destroyed) return;

    if (isReduced()) {
      root.classList.remove("editorial-motion-ready", "editorial-scroll-fallback");
      revealImmediately();
      return;
    }

    root.classList.add("editorial-motion-ready");
    root.classList.toggle("editorial-scroll-fallback", !supportsViewTimeline);

    if (typeof window.IntersectionObserver !== "function") {
      // Without observers the content remains visible; native timelines may still run.
      revealImmediately();
      return;
    }

    try {
      revealObserver = new IntersectionObserver(handleRevealEntries, {
        root: null,
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.12
      });

      root.querySelectorAll("[data-editorial-reveal]").forEach((element) => {
        if (element.classList.contains("is-revealed")) return;
        revealObserver.observe(element);
        observedReveals.add(element);
      });

      if (!supportsViewTimeline) {
        sceneObserver = new IntersectionObserver(handleSceneEntries, {
          root: null,
          rootMargin: "100% 0px 100% 0px",
          threshold: 0
        });
        root.querySelectorAll("[data-editorial-scene]").forEach((scene) => {
          sceneObserver.observe(scene);
        });
        attachFallbackListeners();
        scheduleSceneProgress();
      }
    } catch {
      stopObservers();
      detachFallbackListeners();
      revealImmediately();
      root.classList.remove("editorial-scroll-fallback");
    }
  };

  const handleMotionChange = () => {
    if (isReduced()) detachFallbackListeners();
    else attachFallbackListeners();
    observeCurrentMarkup();
  };

  if (motionQuery?.addEventListener) motionQuery.addEventListener("change", handleMotionChange);
  else motionQuery?.addListener?.(handleMotionChange);

  observeCurrentMarkup();

  return {
    refresh() {
      if (!destroyed) observeCurrentMarkup();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopObservers();
      detachFallbackListeners();
      if (motionQuery?.removeEventListener) motionQuery.removeEventListener("change", handleMotionChange);
      else motionQuery?.removeListener?.(handleMotionChange);
      root.classList.remove("editorial-motion-ready", "editorial-scroll-fallback");
    }
  };
}
