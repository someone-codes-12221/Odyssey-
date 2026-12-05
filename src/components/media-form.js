import { MEDIA_TYPES, MEDIA_STATUSES, getMediaStatus } from "../utils/media.js";
import { escapeHTML } from "../utils/dom.js";

function valueOf(source, key, fallback = "") {
  return source?.[key] === null || source?.[key] === undefined ? fallback : source[key];
}

function numberField(name, label, value, options = {}) {
  return '<label class="form-field"><span>' + label + '</span><input name="' + name + '" type="number" inputmode="decimal" min="' + (options.min ?? "0") + '"' +
    (options.max !== undefined ? ' max="' + options.max + '"' : "") +
    (options.step ? ' step="' + options.step + '"' : "") +
    ' value="' + escapeHTML(valueOf({ value }, "value")) + '" placeholder="' + (options.placeholder || "—") + '"></label>';
}

function textField(name, label, value, options = {}) {
  return '<label class="form-field"><span>' + label + '</span><input name="' + name + '" type="' + (options.type || "text") + '" value="' + escapeHTML(valueOf({ value }, "value")) + '" placeholder="' + escapeHTML(options.placeholder || "") + '"' + (options.required ? " required" : "") + (options.maxlength ? ' maxlength="' + options.maxlength + '"' : "") + '></label>';
}

export function renderProgressFields(kind, progress = {}, metadata = {}) {
  let fields = "";
  if (kind === "movie") {
    fields = numberField("rewatchCount", "Rewatches", progress.rewatchCount);
  } else if (kind === "tv") {
    fields = numberField("currentSeason", "Current season", progress.currentSeason) +
      numberField("currentEpisode", "Current episode", progress.currentEpisode) +
      numberField("totalSeasons", "Total seasons", metadata.totalSeasons, { min: 1 }) +
      numberField("totalEpisodes", "Total episodes", metadata.totalEpisodes, { min: 1 });
  } else if (kind === "anime") {
    fields = numberField("currentSeason", "Current season", progress.currentSeason) +
      numberField("currentEpisode", "Current episode", progress.currentEpisode) +
      numberField("totalEpisodes", "Total episodes", metadata.totalEpisodes, { min: 1 }) +
      textField("seasonLabel", "Season note", metadata.seasonLabel, { placeholder: "Optional" });
  } else if (kind === "book") {
    fields = numberField("currentPage", "Current page", progress.currentPage) +
      numberField("totalPages", "Total pages", metadata.totalPages, { min: 1 });
  } else if (kind === "manga") {
    fields = numberField("currentChapter", "Current chapter", progress.currentChapter) +
      numberField("totalChapters", "Total chapters", metadata.totalChapters, { min: 1 }) +
      numberField("currentVolume", "Current volume", progress.currentVolume);
  } else if (kind === "game") {
    fields = numberField("completionPercent", "Completion (%)", progress.completionPercent, { min: 0, max: 100, step: "0.5" }) +
      numberField("playtimeHours", "Playtime (hours)", progress.playtimeHours, { min: 0, step: "0.5" }) +
      textField("platform", "Platform", metadata.platform) +
      textField("developer", "Developer", metadata.developer);
  }
  return '<div class="form-grid form-progress-grid">' + fields + '</div>';
}

export function renderMediaForm({ kind = "movie", record = null, editing = false } = {}) {
  const item = record?.mediaItem || {};
  const entry = record?.entry || {};
  const metadata = item.categoryMetadata || {};
  const progress = entry.progress || {};
  const selectedKind = MEDIA_TYPES.some((type) => type.id === kind) ? kind : "movie";
  const categoryOptions = MEDIA_TYPES.map((type) =>
    '<option value="' + type.id + '"' + (selectedKind === type.id ? " selected" : "") + '>' + type.label + '</option>'
  ).join("");
  const statusOptions = MEDIA_STATUSES.map((status) =>
    '<option value="' + status.id + '"' + ((entry.status || "PLANNED") === status.id ? " selected" : "") + '>' + status.label + '</option>'
  ).join("");

  return '<form id="library-entry-form" class="media-form" novalidate>' +
    '<div class="form-section-heading"><span>01</span><p>THE WORK</p></div>' +
    '<div class="form-grid">' +
      '<label class="form-field form-field-wide"><span>Title <b>*</b></span><input name="title" required maxlength="180" value="' + escapeHTML(item.title || "") + '" placeholder="Give this experience a name"></label>' +
      '<label class="form-field"><span>Media category</span><select name="kind">' + categoryOptions + '</select></label>' +
      '<label class="form-field"><span>Release / publication year</span><input name="year" type="number" inputmode="numeric" min="1800" max="' + (new Date().getFullYear() + 10) + '" value="' + escapeHTML(valueOf(item, "year")) + '" placeholder="e.g. 2024"></label>' +
      '<label class="form-field"><span>Creator / author / director</span><input name="creator" maxlength="140" value="' + escapeHTML(item.creator || "") + '" placeholder="Optional"></label>' +
      '<label class="form-field"><span>Genres (comma separated)</span><input name="genres" value="' + escapeHTML((item.genres || []).join(", ")) + '" placeholder="Drama, mystery…"></label>' +
      '<label class="form-field form-field-wide"><span>Cover image URL</span><input name="coverUrl" type="url" value="' + escapeHTML(item.coverUrl || "") + '" placeholder="https://…"></label>' +
      '<label class="form-field"><span>External provider</span><input name="provider" value="' + escapeHTML(item.externalProvider?.provider || "") + '" placeholder="Optional"></label>' +
      '<label class="form-field"><span>Provider ID</span><input name="providerId" value="' + escapeHTML(item.externalProvider?.id || "") + '" placeholder="Optional"></label>' +
      '<label class="form-field form-field-wide"><span>Description</span><textarea name="description" rows="3" maxlength="1800" placeholder="A little context, if you want…">' + escapeHTML(item.description || "") + '</textarea></label>' +
    '</div>' +
    '<div class="form-section-heading"><span>02</span><p>YOUR JOURNEY</p></div>' +
    '<div class="form-grid">' +
      '<label class="form-field"><span>Status</span><select name="status">' + statusOptions + '</select></label>' +
      '<label class="form-field"><span>Rating / 10</span><input name="rating" type="number" inputmode="decimal" min="1" max="10" step="0.5" value="' + escapeHTML(valueOf(entry, "rating")) + '" placeholder="Optional"></label>' +
    '</div>' +
    '<div class="form-section-heading form-section-sub"><span>03</span><p>CATEGORY-SPECIFIC PROGRESS</p></div>' +
    '<div id="category-progress-fields">' + renderProgressFields(selectedKind, progress, metadata) + '</div>' +
    '<div class="form-section-heading"><span>04</span><p>PERSONAL NOTES</p></div>' +
    '<label class="form-field form-field-wide"><span>Your notes</span><textarea name="notes" rows="4" maxlength="5000" placeholder="What stayed with you?">' + escapeHTML(entry.notes || "") + '</textarea></label>' +
    '<div class="form-errors" id="form-errors" role="alert" aria-live="polite" hidden></div>' +
    '<div class="form-actions"><button class="button button-dark" type="submit">' + (editing ? "Save changes" : "Add to library") + ' <span aria-hidden="true">↗</span></button><a class="text-link" href="#/library">Cancel <span aria-hidden="true">×</span></a></div>' +
    '<p class="form-footnote">Stored on this device. ODYSSEY does not upload your archive.</p>' +
  '</form>';
}

export function readMediaForm(form) {
  const data = new FormData(form);
  const read = (key) => String(data.get(key) || "").trim();
  const number = (key) => read(key) === "" ? null : Number(read(key));
  const kind = read("kind");
  const categoryMetadata = {};
  const progress = {};
  const put = (target, key) => {
    const value = number(key);
    if (value !== null) target[key] = value;
  };

  if (kind === "tv") {
    put(progress, "currentSeason"); put(progress, "currentEpisode");
    put(categoryMetadata, "totalSeasons"); put(categoryMetadata, "totalEpisodes");
  } else if (kind === "anime") {
    put(progress, "currentSeason"); put(progress, "currentEpisode");
    put(categoryMetadata, "totalEpisodes");
    categoryMetadata.seasonLabel = read("seasonLabel");
  } else if (kind === "book") {
    put(progress, "currentPage"); put(categoryMetadata, "totalPages");
  } else if (kind === "manga") {
    put(progress, "currentChapter"); put(progress, "currentVolume"); put(categoryMetadata, "totalChapters");
  } else if (kind === "game") {
    put(progress, "completionPercent"); put(progress, "playtimeHours");
    categoryMetadata.platform = read("platform");
    categoryMetadata.developer = read("developer");
  } else if (kind === "movie") {
    put(progress, "rewatchCount");
  }

  return {
    title: read("title"),
    kind,
    year: number("year"),
    creator: read("creator"),
    genres: read("genres"),
    coverUrl: read("coverUrl"),
    description: read("description"),
    externalProvider: { provider: read("provider"), id: read("providerId") },
    categoryMetadata,
    status: read("status"),
    rating: number("rating"),
    progress,
    notes: read("notes")
  };
}
