export function createEditorialRevealController(root) {
  if (!root) return { refresh() {}, destroy() {} };

  const view = root.ownerDocument?.defaultView || window;
  const reducedMotion = view.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let scenes = [];
  let frame = 0;
  let destroyed = false;

  const clamp = (value) => Math.min(1, Math.max(0, value));

  const collect = () => {
    scenes = [...root.querySelectorAll(
      ".odyssey-opening, .odyssey-chapter[data-scroll-scene], .odyssey-ending"
    )];
  };

  const render = () => {
    frame = 0;
    if (destroyed || reducedMotion) return;
    const viewportHeight = Math.max(1, view.innerHeight || 1);

    scenes.forEach((scene) => {
      const rect = scene.getBoundingClientRect();
      let progress;

      if (scene.dataset.scrollPinned === "true") {
        const stage = scene.querySelector(".odyssey-chapter-content");
        const stageHeight = stage?.getBoundingClientRect().height || viewportHeight;
        const scrollRange = Math.max(1, rect.height - stageHeight);
        progress = clamp(-rect.top / scrollRange);
      } else {
        progress = clamp((viewportHeight - rect.top) / (viewportHeight + rect.height));
      }

      scene.style.setProperty("--odyssey-progress", progress.toFixed(4));
    });
  };

  const schedule = () => {
    if (destroyed || reducedMotion || frame) return;
    frame = view.requestAnimationFrame(render);
  };

  const onVisibilityChange = () => {
    if (root.ownerDocument?.visibilityState === "visible") schedule();
  };

  collect();
  if (reducedMotion) {
    scenes.forEach((scene) => scene.style.setProperty("--odyssey-progress", "0.5"));
  } else {
    view.addEventListener("scroll", schedule, { passive: true });
    view.addEventListener("resize", schedule, { passive: true });
    root.ownerDocument?.addEventListener("visibilitychange", onVisibilityChange);
    schedule();
  }

  return {
    refresh() {
      if (destroyed) return;
      collect();
      schedule();
    },
    destroy() {
      destroyed = true;
      view.removeEventListener("scroll", schedule);
      view.removeEventListener("resize", schedule);
      root.ownerDocument?.removeEventListener("visibilitychange", onVisibilityChange);
      if (frame) view.cancelAnimationFrame(frame);
      frame = 0;
      scenes.forEach((scene) => scene.style.removeProperty("--odyssey-progress"));
      scenes = [];
    }
  };
}
