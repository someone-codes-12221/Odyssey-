import { escapeHTML } from "../utils/dom.js";
import { getMediaType } from "../utils/media.js";

export function renderSearchResult(item) {
  const type = getMediaType(item.kind);
  const image = item.cover
    ? '<img class="catalog-result-cover" src="' + escapeHTML(item.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
    : '<span class="catalog-cover-fallback" aria-hidden="true">' + escapeHTML(type.symbol) + '</span>';
  const creator = (item.creators || []).slice(0, 2).join(", ");
  const year = item.year ? String(item.year) : "YEAR UNKNOWN";
  return '<article class="catalog-result">' +
    '<a class="catalog-result-main" href="#/catalogue/' + encodeURIComponent(item.provider) + '/' + encodeURIComponent(item.kind) + '/' + encodeURIComponent(item.externalId) + '" aria-label="Open ' + escapeHTML(item.title) + '">' +
      '<span class="catalog-result-art">' + image + '</span>' +
      '<span class="catalog-result-copy"><span class="catalog-result-kicker">' + escapeHTML(type.label) + ' · ' + escapeHTML(year) + '</span>' +
        '<strong class="catalog-result-title">' + escapeHTML(item.title) + '</strong>' +
        (creator ? '<span class="catalog-result-creator">' + escapeHTML(creator) + '</span>' : '') +
        '<span class="catalog-result-description">' + escapeHTML(item.description || "No description supplied by this catalogue.") + '</span>' +
        '<span class="catalog-result-genres">' + escapeHTML((item.genres || []).slice(0, 3).join(" · ")) + '</span>' +
      '</span><span class="catalog-result-arrow" aria-hidden="true">↗</span></a>' +
      '<a class="catalog-result-source" href="' + escapeHTML(item.sourceUrl || "#") + '" target="_blank" rel="noopener noreferrer">SOURCE · ' + escapeHTML(item.sourceLabel || item.provider) + '</a>' +
    '</article>';
}
