import { escapeHTML } from "../utils/dom.js";
import { getMediaType, getMediaStatus } from "../utils/media.js";

function formatProgress(record) {
  const kind = record.mediaItem.kind;
  const progress = record.entry.progress || {};
  const metadata = record.mediaItem.categoryMetadata || {};
  const part = (value, total, label) => value === undefined ? "" : label + " " + value + (total ? " / " + total : "");
  if (kind === "movie") return progress.rewatchCount ? "Rewatched " + progress.rewatchCount + " time(s)" : "Single-view archive";
  if (kind === "tv") return [part(progress.currentSeason, metadata.totalSeasons, "Season"), part(progress.currentEpisode, metadata.totalEpisodes, "Episode")].filter(Boolean).join(" · ") || "No episode progress yet";
  if (kind === "anime") return [part(progress.currentSeason, null, "Season"), part(progress.currentEpisode, metadata.totalEpisodes, "Episode")].filter(Boolean).join(" · ") || "No episode progress yet";
  if (kind === "book") return progress.currentPage !== undefined ? "Page " + progress.currentPage + (metadata.totalPages ? " / " + metadata.totalPages : "") : "No page progress yet";
  if (kind === "manga") return [part(progress.currentVolume, null, "Volume"), part(progress.currentChapter, metadata.totalChapters, "Chapter")].filter(Boolean).join(" · ") || "No chapter progress yet";
  if (kind === "game") return [progress.completionPercent !== undefined ? progress.completionPercent + "% complete" : "", progress.playtimeHours !== undefined ? progress.playtimeHours + " hours played" : ""].filter(Boolean).join(" · ") || "No game progress yet";
  return "No progress recorded";
}

function metadataMarkup(item) {
  const rows = [
    ["Creator", item.creator],
    ["Year", item.year],
    ["Genres", item.genres?.join(", ")],
    ["Platform", item.categoryMetadata?.platform],
    ["Developer", item.categoryMetadata?.developer],
    ["Total seasons", item.categoryMetadata?.totalSeasons],
    ["Total episodes", item.categoryMetadata?.totalEpisodes],
    ["Total pages", item.categoryMetadata?.totalPages],
    ["Total chapters", item.categoryMetadata?.totalChapters],
    ["Total volumes", item.categoryMetadata?.totalVolumes],
    ["Page count", item.categoryMetadata?.totalPages],
    ["Publisher", item.categoryMetadata?.publisher],
    ["ISBN", item.categoryMetadata?.isbn],
    ["Runtime", item.categoryMetadata?.runtime ? item.categoryMetadata.runtime + " min" : ""],
    ["Season breakdown", (item.categoryMetadata?.seasons || []).map((season) => [season.name, season.episodeCount ? season.episodeCount + " episodes" : ""].filter(Boolean).join(" · ")).join(" / ")],
    ["Studios", item.categoryMetadata?.studios?.join(", ")],
    ["Authors", item.categoryMetadata?.authors?.join(", ")],
    ["Provider", item.categoryMetadata?.catalogue?.sourceLabel]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  return rows.map(([label, value]) => '<div class="detail-meta-row"><span>' + escapeHTML(label) + '</span><strong>' + escapeHTML(value) + '</strong></div>').join("");
}

export function renderMediaDetail(record) {
  const item = record.mediaItem;
  const entry = record.entry;
  const type = getMediaType(item.kind);
  const status = getMediaStatus(entry.status);
  const cover = item.coverUrl
    ? '<img src="' + escapeHTML(item.coverUrl) + '" alt="Cover for ' + escapeHTML(item.title) + '" referrerpolicy="no-referrer">'
    : '<span aria-hidden="true">' + escapeHTML(type.symbol) + '</span>';
  const rating = entry.rating === null || entry.rating === undefined ? "Not rated" : entry.rating + " / 10";
  const source = item.categoryMetadata?.catalogue;
  const attribution = source?.provider === "rawg" && source.sourceUrl
    ? '<a class="media-card-source detail-source-link" href="' + escapeHTML(source.sourceUrl) + '" target="_blank" rel="noopener noreferrer">SOURCE · RAWG ↗</a>'
    : "";
  return '<section class="detail-page">' +
    '<div class="detail-backline"><a class="text-link" href="#/library"><span aria-hidden="true">←</span> Back to library</a><span>ARCHIVE ENTRY</span></div>' +
    '<div class="detail-main"><div class="detail-cover">' + cover + '</div>' +
      '<div class="detail-copy"><p class="eyebrow">' + escapeHTML(type.label) + ' · ADDED ' + escapeHTML(new Date(entry.addedAt).toLocaleDateString()) + '</p>' +
        '<h1 class="detail-title">' + escapeHTML(item.title) + '</h1>' +
        '<p class="detail-description">' + escapeHTML(item.description || "No description has been added.") + '</p>' +
        '<div class="detail-status-line"><label for="detail-status-select">STATUS</label><select id="detail-status-select" data-current-status="' + escapeHTML(entry.status) + '">' +
          ["PLANNED","IN_PROGRESS","COMPLETED","PAUSED","DROPPED"].map((value) => '<option value="' + value + '"' + (entry.status === value ? " selected" : "") + '>' + escapeHTML(getMediaStatus(value).label) + '</option>').join("") +
        '</select><span class="detail-status-feedback" id="detail-status-feedback" aria-live="polite">' + escapeHTML(status.label) + '</span></div>' +
        '<div class="detail-progress"><span>YOUR PROGRESS</span><strong>' + escapeHTML(formatProgress(record)) + '</strong></div>' +
        '<div class="detail-rating"><span>YOUR RATING</span><strong>' + escapeHTML(rating) + '</strong></div>' +
        '<div class="detail-actions"><a class="button button-dark" href="#/add?edit=' + encodeURIComponent(entry.id) + '">Edit entry <span aria-hidden="true">↗</span></a><button class="button button-danger-outline" type="button" id="delete-entry">Delete entry <span aria-hidden="true">×</span></button></div>' +
      '</div></div>' +
      '<div class="detail-lower"><section><p class="eyebrow">REFERENCE</p><div class="detail-meta">' + (metadataMarkup(item) || '<p class="detail-muted">No extra metadata.</p>') + '</div>' + attribution + '</section>' +
        '<section><p class="eyebrow">PERSONAL NOTES</p><p class="detail-notes">' + escapeHTML(entry.notes || "No personal notes yet.") + '</p></section></div>' +
      '<div class="detail-history"><span>LAST UPDATED · ' + escapeHTML(new Date(entry.updatedAt).toLocaleString()) + '</span>' +
        (entry.completedAt ? '<span>LAST COMPLETED · ' + escapeHTML(new Date(entry.completedAt).toLocaleDateString()) + '</span>' : "") +
        (entry.completionHistory?.length ? '<span>COMPLETION RECORDS · ' + escapeHTML(entry.completionHistory.length) + '</span>' : "") +
        '<span>STATUS CHANGES · ' + escapeHTML(entry.statusHistory?.length || 1) + '</span></div>' +
  '</section>';
}
