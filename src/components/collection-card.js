import { escapeHTML } from "../utils/dom.js";

export function renderCollectionCover(collection, className = "") {
  const theme = ["paper", "ember", "moss", "ocean", "plum", "midnight"].includes(collection.theme) ? collection.theme : "paper";
  const image = collection.coverUrl
    ? '<img class="collection-cover-image" src="' + escapeHTML(collection.coverUrl) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
    : '<span class="collection-cover-symbol" aria-hidden="true">✣</span><span class="collection-cover-orbit" aria-hidden="true"></span>';
  return '<div class="collection-cover theme-' + theme + ' ' + className + '">' + image +
    '<span class="collection-cover-kicker">ODYSSEY · CURATED</span><span class="collection-cover-mark" aria-hidden="true">O.</span></div>';
}

export function renderCollectionCard(collection, options = {}) {
  const count = Array.isArray(collection.entryIds) ? collection.entryIds.length : 0;
  const created = collection.createdAt ? new Date(collection.createdAt).toLocaleDateString() : "—";
  const updated = collection.updatedAt ? new Date(collection.updatedAt).toLocaleDateString() : "—";
  const reveal = options.editorialReveal
    ? ' data-editorial-reveal="card" style="--editorial-delay:' + (Math.min(Math.max(Number(options.revealOrder) || 0, 0), 7) * 65) + 'ms"'
    : "";
  return '<a class="collection-card' + (options.editorialReveal ? " collection-card--editorial" : "") + '" href="#/collections/' +
    encodeURIComponent(collection.id) + '"' + reveal + '>' +
    renderCollectionCover(collection) +
    '<span class="collection-card-copy"><span class="collection-card-meta">' + count + (count === 1 ? " ENTRY" : " ENTRIES") + '</span>' +
    '<strong>' + escapeHTML(collection.title) + '</strong>' +
    '<span class="collection-card-description">' + escapeHTML(collection.description || "A collection of things worth keeping.") + '</span>' +
    '<span class="collection-card-date">CREATED ' + escapeHTML(created) + ' · UPDATED ' + escapeHTML(updated) + '</span></span></a>';
}
