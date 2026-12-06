import { escapeHTML } from "../utils/dom.js";

export function renderFavouriteControl(entry, options = {}) {
  const active = entry?.isFavorite === true;
  const compact = options.compact ? " favourite-control-compact" : "";
  return '<button class="favourite-control' + compact + (active ? ' is-favourite' : '') +
    '" type="button" data-favorite-toggle="' + escapeHTML(entry.id) + '" aria-pressed="' + String(active) +
    '" aria-label="' + (active ? "Remove from favourites" : "Add to favourites") + '" title="' +
    (active ? "Remove from favourites" : "Add to favourites") + '">' +
    '<span aria-hidden="true">' + (active ? "★" : "☆") + '</span><span class="favourite-control-label">' +
    (active ? "FAVOURITE" : "ADD TO FAVOURITES") + '</span></button>';
}
