import { escapeHTML } from "../utils/dom.js";
import { getMediaType } from "../utils/media.js";

function metadataRows(item) {
  const metadata = item.categoryMetadata || {};
  const provider = item.providerMetadata || {};
  const rows = [];
  const add = (label, value) => {
    if (value === null || value === undefined || value === "") return;
    const display = Array.isArray(value) ? value.join(", ") : String(value);
    if (display) rows.push([label, display]);
  };
  add("Release / publication", item.releaseDate);
  add("Genres", (item.genres || []).join(", "));
  add("Creators", (item.creators || []).join(", "));
  add("Runtime", metadata.runtime ? metadata.runtime + " min" : "");
  add("Season breakdown", (metadata.seasons || []).map((season) => [season.name, season.episodeCount ? season.episodeCount + " episodes" : ""].filter(Boolean).join(" · ")).join(" / "));
  add("Episodes", metadata.totalEpisodes);
  add("Seasons", metadata.totalSeasons);
  add("Chapters", metadata.totalChapters);
  add("Volumes", metadata.totalVolumes);
  add("Pages", metadata.totalPages);
  add("Publisher", metadata.publisher);
  add("ISBN", metadata.isbn);
  add("Developer", metadata.developer);
  add("Platforms", metadata.platform);
  add("Rating", provider.rating ?? provider.averageRating ?? provider.voteAverage);
  add("Metacritic", provider.metacritic);
  add("Status", provider.status);
  add("Studios", metadata.studios);
  add("Authors", metadata.authors);
  add("Language", metadata.originalLanguage || metadata.language);
  return rows;
}

export function renderCatalogueDetail(item) {
  const type = getMediaType(item.kind);
  const art = item.cover
    ? '<img class="catalog-detail-image" src="' + escapeHTML(item.cover) + '" alt="Cover artwork for ' + escapeHTML(item.title) + '" referrerpolicy="no-referrer">'
    : '<span aria-hidden="true">' + escapeHTML(type.symbol) + '</span>';
  const backdrop = item.backdrop ? ' style="--catalog-backdrop:url(&quot;' + escapeHTML(item.backdrop) + '&quot;)"' : "";
  const alternatives = (item.alternativeTitles || []).filter(Boolean);
  const rows = metadataRows(item).map(([label, value]) => '<div class="catalog-detail-meta-row"><span>' + escapeHTML(label) + '</span><strong>' + escapeHTML(value) + '</strong></div>').join("");
  return '<article class="catalog-detail">' +
    '<div class="catalog-detail-backdrop"' + backdrop + '></div>' +
    '<div class="catalog-detail-top"><a class="text-link" href="#/add">← Back to search</a><span class="eyebrow">CATALOGUE DETAIL · ' + escapeHTML(item.sourceLabel || item.provider) + '</span></div>' +
    '<div class="catalog-detail-main"><div class="catalog-detail-art">' + art + '</div><div class="catalog-detail-copy">' +
      '<p class="eyebrow">' + escapeHTML(type.label) + (item.year ? " · " + escapeHTML(item.year) : "") + '</p>' +
      '<h1>' + escapeHTML(item.title) + '</h1>' +
      (alternatives.length ? '<p class="catalog-alt-titles">ALSO KNOWN AS · ' + escapeHTML(alternatives.join(" · ")) + '</p>' : '') +
      '<p class="catalog-detail-description">' + escapeHTML(item.description || "This catalogue has not supplied a description.") + '</p>' +
      '<div class="catalog-detail-actions"><label class="catalog-status-field"><span>ADD AS</span><select id="catalog-add-status"><option value="PLANNED">Planned</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="PAUSED">Paused</option><option value="DROPPED">Dropped</option></select></label><button class="button button-dark" id="catalog-add-button" type="button">Add to my library <span aria-hidden="true">↗</span></button></div>' +
      '<p id="catalog-add-feedback" class="catalog-add-feedback" role="status" aria-live="polite"></p>' +
      '<a class="catalog-source-link" href="' + escapeHTML(item.sourceUrl || "#") + '" target="_blank" rel="noopener noreferrer">VIEW SOURCE · ' + escapeHTML(item.sourceLabel || item.provider) + ' ↗</a>' +
    '</div></div>' +
    '<section class="catalog-detail-metadata"><p class="eyebrow">CATALOGUE INFORMATION</p>' + (rows || '<p class="catalog-muted">No extra metadata supplied.</p>') + '</section>' +
    (item.warning ? '<p class="catalog-provider-warning">Showing cached catalogue data. The live provider could not be reached: ' + escapeHTML(item.warning) + '</p>' : '') +
  '</article>';
}
