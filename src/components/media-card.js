import { escapeHTML } from "../utils/dom.js";
import { getMediaType, getMediaStatus } from "../utils/media.js";
import { renderFavouriteControl } from "./favourite-control.js";

export function renderMediaCard(record, options = {}) {
  const item = record.mediaItem;
  const entry = record.entry;
  const type = getMediaType(item.kind);
  const status = getMediaStatus(entry.status);
  const imageLoading = options.eagerCover ? "eager" : "lazy";
  const imagePriority = options.eagerCover ? ' fetchpriority="high"' : "";
  const cover = item.coverUrl
    ? '<img class="media-card-cover" src="' + escapeHTML(item.coverUrl) + '" alt="" loading="' + imageLoading + '" decoding="async" referrerpolicy="no-referrer"' + imagePriority + '>'
    : '<span class="media-card-cover-placeholder" aria-hidden="true">' + escapeHTML(type.symbol) + '</span>';
  const artLabel = options.editorialLabel
    ? '<span class="media-card-editorial-flag">' + escapeHTML(options.editorialLabel) + '</span>'
    : "";
  const rating = entry.rating === null || entry.rating === undefined ? "" : '<span class="media-card-rating">✳ ' + escapeHTML(entry.rating) + '/10</span>';
  const compact = options.compact ? " media-card-compact" : "";
  const source = item.categoryMetadata?.catalogue;
  const attribution = source?.provider === "rawg" && source.sourceUrl
    ? '<a class="media-card-source" href="' + escapeHTML(source.sourceUrl) + '" target="_blank" rel="noopener noreferrer">SOURCE · RAWG ↗</a>'
    : "";
  const favouriteMarkup = options.showFavouriteToggle === false
    ? (entry.isFavorite ? '<span class="favourite-indicator" aria-label="Favourite">★</span>' : "")
    : renderFavouriteControl(entry, { compact: true });
  const collectionAction = options.showCollectionAction
    ? '<button class="media-card-collection-action" type="button" data-open-collection-picker="' + escapeHTML(entry.id) + '" aria-label="Add ' + escapeHTML(item.title) + ' to collections">＋ <span>COLLECTION</span></button>'
    : "";
  const editorialMeta = options.editorialMeta
    ? '<span class="media-card-editorial-meta">' + escapeHTML(options.editorialMeta) + '</span>'
    : "";
  const wrapperClass = "media-card-wrap" + (options.wrapperClass ? " " + escapeHTML(options.wrapperClass) : "");
  const reveal = options.editorialReveal
    ? ' data-editorial-reveal="card" style="--editorial-delay:' + (Math.min(Math.max(Number(options.revealOrder) || 0, 0), 7) * 55) + 'ms"'
    : "";
  return '<div class="' + wrapperClass + '"' + reveal + '>' +
    '<a class="media-card' + compact + '" href="#/item/' + encodeURIComponent(entry.id) + '">' +
      '<span class="media-card-art">' + cover + artLabel + '</span>' +
      '<span class="media-card-info"><span class="media-card-meta">' + escapeHTML(type.label) + ' <i>·</i> ' + escapeHTML(status.label) + '</span>' +
      editorialMeta + '<strong class="media-card-title">' + escapeHTML(item.title) + '</strong><span class="media-card-foot">' +
      (item.year ? escapeHTML(item.year) : "ADDED " + escapeHTML(new Date(entry.addedAt).toLocaleDateString())) + rating + '</span></span>' +
    '</a>' + favouriteMarkup + collectionAction + attribution +
  '</div>';
}
