import { renderSearchResult } from "./search-result.js";

export function renderSearchResults(items) {
  return '<div class="catalog-results-grid">' + items.map(renderSearchResult).join("") + '</div>';
}
