import { MEDIA_TYPES } from "../utils/media.js";

export function renderAdd() {
  const options = MEDIA_TYPES.map((item, index) =>
    '<button type="button" class="media-choice" data-media-type="' + item.id + '" aria-pressed="false">' +
      '<span class="media-choice-index">0' + (index + 1) + '</span><span class="media-choice-symbol" aria-hidden="true">' + item.symbol + '</span>' +
      '<span class="media-choice-copy"><strong>' + item.label + '</strong><small>' + item.detail + '</small></span><span class="media-choice-arrow" aria-hidden="true">↗</span>' +
    '</button>'
  ).join("");

  return '<div class="page page-add">' +
    '<section class="page-intro add-intro"><p class="eyebrow">THE FIRST STEP OF THE JOURNEY</p><div class="page-title-row"><h1 id="page-title" class="page-title">Leave a trace<span class="accent-period">.</span></h1><span class="page-index">03 — NEW ENTRY</span></div><p class="page-lede">What did you spend time with? Choose a world to begin with.</p></section>' +
    '<section class="add-layout"><div class="add-list"><div class="list-topline"><span>CHOOSE YOUR MEDIUM</span><span>01 / 06</span></div>' + options + '</div>' +
      '<aside class="add-aside"><div class="add-aside-symbol" aria-hidden="true">✣</div><p class="eyebrow">A NOTE TO SELF</p><p class="add-aside-quote">Pay attention to the things that make you <em>feel something.</em></p><p class="add-aside-caption">Films, pages, pixels, panels. They all belong here.</p></aside>' +
    '</section>' +
    '<div class="selection-note" id="media-selection-note" aria-live="polite"><span class="selection-dot" aria-hidden="true"></span><span>Choose a media type. Catalogue search will be introduced in a later phase.</span></div>' +
  '</div>';
}

export function mountAdd(root) {
  const buttons = Array.from(root.querySelectorAll("[data-media-type]"));
  const note = root.querySelector("#media-selection-note");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((candidate) => {
        const selected = candidate === button;
        candidate.classList.toggle("is-selected", selected);
        candidate.setAttribute("aria-pressed", String(selected));
      });
      const chosen = MEDIA_TYPES.find((item) => item.id === button.dataset.mediaType);
      if (note && chosen) {
        note.innerHTML = '<span class="selection-dot" aria-hidden="true"></span><span><strong>' + chosen.label + ' selected.</strong> Catalogue lookup is not part of Phase 1; your selection is a preview of the next step.</span>';
      }
    });
  });
}
