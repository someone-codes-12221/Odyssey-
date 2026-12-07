import { escapeHTML } from "../utils/dom.js";
import { getMediaType, getMediaStatus } from "../utils/media.js";
import { renderFavouriteControl } from "./favourite-control.js";
import { renderJournalEditor } from "./journal-editor.js";
import { renderProgressUpdater, progressSummary } from "./progress-updater.js";
import { renderExperienceTimeline } from "./experience-timeline.js";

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
    ["Publisher", item.categoryMetadata?.publisher],
    ["ISBN", item.categoryMetadata?.isbn],
    ["Runtime", item.categoryMetadata?.runtime ? item.categoryMetadata.runtime + " min" : ""],
    ["Season breakdown", (item.categoryMetadata?.seasons || []).map((season) => [season.name, season.episodeCount ? season.episodeCount + " episodes" : ""].filter(Boolean).join(" · ")).join(" / ")],
    ["Studios", item.categoryMetadata?.studios?.join(", ")],
    ["Authors", item.categoryMetadata?.authors?.join(", ")],
    ["Provider", item.categoryMetadata?.catalogue?.sourceLabel]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  return rows.map(([label, value]) =>
    '<div class="detail-meta-row"><span>' + escapeHTML(label) + '</span><strong>' + escapeHTML(value) + '</strong></div>'
  ).join("");
}

export function renderMediaDetail(record, logs = []) {
  const item = record.mediaItem;
  const entry = record.entry;
  const type = getMediaType(item.kind);
  const status = getMediaStatus(entry.status);
  const cover = item.coverUrl
    ? '<img src="' + escapeHTML(item.coverUrl) + '" alt="Cover for ' + escapeHTML(item.title) + '" referrerpolicy="no-referrer">'
    : '<span aria-hidden="true">' + escapeHTML(type.symbol) + '</span>';
  const rating = entry.rating === null || entry.rating === undefined ? "Not rated" : entry.rating + " / 10";
  const source = item.categoryMetadata?.catalogue;
  const attribution = source?.sourceUrl
    ? '<a class="media-card-source detail-source-link" href="' + escapeHTML(source.sourceUrl) + '" target="_blank" rel="noopener noreferrer">SOURCE · ' + escapeHTML(source.sourceLabel || source.provider || "CATALOGUE") + ' ↗</a>'
    : "";
  const genres = (item.genres || []).map((genre) => '<span class="personal-tag">' + escapeHTML(genre) + '</span>').join("");
  const highlights = (entry.journal?.highlights || []).map((highlight) =>
    '<span class="personal-tag personal-highlight">' + escapeHTML(highlight) + '</span>'
  ).join("");
  return '<div class="detail-page">' +
    '<div class="detail-backline"><a class="text-link" href="#/library"><span aria-hidden="true">←</span> Back to library</a><span>YOUR EXPERIENCE RECORD</span></div>' +
    '<section class="experience-section work-section">' +
      '<p class="eyebrow">A · THE WORK</p>' +
      '<div class="detail-main"><div class="detail-cover">' + cover + '</div>' +
        '<div class="detail-copy"><p class="eyebrow">' + escapeHTML(type.label) + ' · ADDED ' + escapeHTML(new Date(entry.addedAt).toLocaleDateString()) + '</p>' +
          '<h1 class="detail-title">' + escapeHTML(item.title) + '</h1>' +
          '<p class="detail-description">' + escapeHTML(item.description || "No description has been added.") + '</p>' +
          '<div class="detail-meta">' + (metadataMarkup(item) || '<p class="detail-muted">No extra metadata.</p>') + '</div>' + attribution +
        '</div></div>' +
    '</section>' +
    '<section class="experience-section journey-overview">' +
      '<div class="experience-section-heading"><p class="eyebrow">B · YOUR JOURNEY</p><h2>Where you are<span class="accent-period">.</span></h2></div>' +
      '<div class="detail-status-line"><label for="detail-status-select">STATUS</label><select id="detail-status-select" data-current-status="' + escapeHTML(entry.status) + '">' +
        ["PLANNED","IN_PROGRESS","COMPLETED","PAUSED","DROPPED"].map((value) =>
          '<option value="' + value + '"' + (entry.status === value ? " selected" : "") + '>' + escapeHTML(getMediaStatus(value).label) + '</option>'
        ).join("") +
      '</select><span class="detail-status-feedback" id="detail-status-feedback" aria-live="polite">' + escapeHTML(status.label) + '</span></div>' +
      '<div class="journey-summary-grid"><div><span>CURRENT PROGRESS</span><strong>' + escapeHTML(progressSummary(record)) + '</strong></div>' +
      '<div><span>COMPLETION RECORDS</span><strong>' + escapeHTML(entry.completionHistory?.length || 0) + '</strong></div>' +
      '<div><span>LAST COMPLETED</span><strong>' + escapeHTML(entry.completedAt ? new Date(entry.completedAt).toLocaleDateString() : "Not completed yet") + '</strong></div></div>' +
    '</section>' +
    renderProgressUpdater(record) +
    '<section class="experience-section thoughts-section">' +
      '<div class="experience-section-heading"><p class="eyebrow">C · YOUR THOUGHTS</p><h2>The things you keep<span class="accent-period">.</span></h2>' +
      '<p class="section-lede">A personal notebook, not a review assignment. Leave any field empty.</p></div>' +
      '<div class="detail-rating"><span>YOUR RATING</span><strong>' + escapeHTML(rating) + '</strong></div>' +
      renderJournalEditor(record) +
    '</section>' +
    '<section class="experience-section history-section">' +
      '<div class="experience-section-heading"><p class="eyebrow">D · YOUR HISTORY</p><h2>Every trace<span class="accent-period">.</span></h2>' +
      '<p class="section-lede">Only saved activity appears here. ODYSSEY does not invent past sessions.</p></div>' +
      renderExperienceTimeline(record, logs) +
    '</section>' +
    '<section class="experience-section personal-section">' +
      '<div class="experience-section-heading"><p class="eyebrow">E · PERSONAL DETAILS</p><h2>Filed away<span class="accent-period">.</span></h2></div>' +
      '<div class="personal-details-grid"><div><p class="eyebrow">FAVOURITES</p>' + renderFavouriteControl(entry) + '</div>' +
      '<div><p class="eyebrow">COLLECTIONS</p><button class="button button-outline" type="button" id="add-to-collections">＋ Add to collections</button><p class="control-hint" id="collection-membership-feedback">Keep this entry on one or more curated shelves.</p></div>' +
      '<div><p class="eyebrow">TAGS & HIGHLIGHTS</p><div class="personal-tags">' + (genres + highlights || '<span class="detail-muted">No tags or highlights saved.</span>') + '</div></div>' +
      '<div class="personal-notes-block"><p class="eyebrow">EXISTING PERSONAL NOTES</p><p class="detail-notes">' + escapeHTML(entry.notes || "No personal notes yet.") + '</p></div></div>' +
      '<div class="detail-actions"><a class="button button-dark" href="#/add?edit=' + encodeURIComponent(entry.id) + '">Edit entry <span aria-hidden="true">↗</span></a>' +
      '<button class="button button-danger-outline" type="button" id="delete-entry">Delete entry <span aria-hidden="true">×</span></button></div>' +
    '</section>' +
  '</div>';
}
