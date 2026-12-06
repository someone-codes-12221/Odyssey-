import { escapeHTML } from "../utils/dom.js";

export function renderSearchBar(initialCategory = "all") {
  return '<section class="discovery-search-panel" aria-label="Catalogue search">' +
    '<label class="eyebrow" for="catalog-search-input">FIND YOUR NEXT EXPERIENCE</label>' +
    '<div class="discovery-search-wrap"><span class="search-symbol" aria-hidden="true">⌕</span>' +
      '<input id="catalog-search-input" class="discovery-search-input" type="search" maxlength="120" autocomplete="off" enterkeyhint="search" placeholder="Search films, series, anime, books, games…" aria-describedby="catalog-search-hint">' +
      '<button id="catalog-search-clear" class="clear-search" type="button" aria-label="Clear search" hidden>×</button>' +
    '</div><p id="catalog-search-hint" class="discovery-search-hint">Search six real catalogues. Choose a category to narrow the results.</p>' +
    '<div class="discovery-category-row" id="catalog-category-list" role="group" aria-label="Choose catalogue category" data-initial-category="' + escapeHTML(initialCategory) + '"></div>' +
    '</section>';
}
