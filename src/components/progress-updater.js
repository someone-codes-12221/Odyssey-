import { escapeHTML } from "../utils/dom.js";
import { getSessionTypes } from "../modules/progress/progress.service.js";

function progressField(name, label, value, options = {}) {
  const max = options.max !== undefined && options.max !== null && Number.isFinite(Number(options.max)) ? ' max="' + escapeHTML(options.max) + '"' : "";
  const min = options.min !== undefined ? options.min : 0;
  const step = options.step || "1";
  return '<label class="quick-progress-field"><span>' + escapeHTML(label) + '</span><input type="number" name="' + name +
    '" inputmode="decimal" min="' + escapeHTML(min) + '"' + max + ' step="' + step + '" value="' +
    (value === undefined || value === null ? "" : escapeHTML(value)) + '"></label>';
}

function progressFields(record) {
  const kind = record.mediaItem.kind;
  const progress = record.entry.progress || {};
  const meta = record.mediaItem.categoryMetadata || {};
  if (kind === "movie") return progressField("rewatchCount", "Rewatches", progress.rewatchCount);
  if (kind === "tv") return progressField("currentSeason", "Current season", progress.currentSeason, { max: meta.totalSeasons }) +
    progressField("currentEpisode", "Current episode", progress.currentEpisode, { max: meta.totalEpisodes });
  if (kind === "anime") return progressField("currentSeason", "Current season", progress.currentSeason) +
    progressField("currentEpisode", "Current episode", progress.currentEpisode, { max: meta.totalEpisodes });
  if (kind === "book") return progressField("currentPage", "Current page", progress.currentPage, { max: meta.totalPages });
  if (kind === "manga") return progressField("currentChapter", "Current chapter", progress.currentChapter, { max: meta.totalChapters }) +
    progressField("currentVolume", "Current volume", progress.currentVolume, { max: meta.totalVolumes });
  if (kind === "game") return progressField("completionPercent", "Completion", progress.completionPercent, { max: 100, step: "0.5" }) +
    progressField("playtimeHours", "Playtime (hours)", progress.playtimeHours, { step: "0.1" });
  return "";
}

function localDateTimeNow() {
  const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

function remaining(kind, field, totalField, record) {
  const total = record.mediaItem.categoryMetadata?.[totalField];
  if (total === null || total === undefined || total === "") return undefined;
  return Math.max(0, Number(total) - (Number(record.entry.progress?.[field]) || 0));
}

function sessionAmountLabel(kind) {
  return ({
    tv: "Episodes completed",
    anime: "Episodes completed",
    book: "Pages read",
    manga: "Chapters read",
    game: "Completion gained (%)"
  })[kind] || "";
}

export function renderProgressUpdater(record) {
  const kind = record.mediaItem.kind;
  const sessionTypes = getSessionTypes(kind);
  const amountLabel = sessionAmountLabel(kind);
  const amountOptions = kind === "tv" || kind === "anime"
    ? { min: 1, max: remaining(kind, "currentEpisode", "totalEpisodes", record) }
    : kind === "book"
      ? { min: 1, max: remaining(kind, "currentPage", "totalPages", record) }
      : kind === "manga"
        ? { min: 1, max: remaining(kind, "currentChapter", "totalChapters", record) }
        : kind === "game"
          ? { min: 1, max: Math.max(0, 100 - (Number(record.entry.progress?.completionPercent) || 0)) }
          : {};
  const amountField = amountLabel
    ? progressField("progressAmount", amountLabel, kind === "game" ? "" : 1, amountOptions)
    : "";
  const durationField = progressField("durationMinutes", "Duration (minutes)", "", { min: 1, max: 1440 });
  const sessions = sessionTypes.map((type) => '<option value="' + type.value + '">' + escapeHTML(type.label) + '</option>').join("");
  return '<section class="experience-section journey-section">' +
    '<div class="experience-section-heading"><p class="eyebrow">B · YOUR JOURNEY</p><h2>Keep your place<span class="accent-period">.</span></h2></div>' +
    '<div class="quick-progress-panel"><form id="quick-progress-form"><div class="quick-progress-fields">' + progressFields(record) + '</div>' +
    '<div class="quick-progress-actions"><button class="button button-dark" type="submit">Update progress</button>' +
    (record.entry.status !== "COMPLETED" ? '<button class="button button-outline" type="button" data-progress-action="complete">' + (kind === "movie" ? "Mark watched" : "Mark completed") + '</button>' : '<span class="progress-complete-label">COMPLETED</span>') +
    (kind === "movie" ? '<button class="text-link" type="button" data-progress-action="rewatch">Log another viewing ↗</button>' : '') +
    '</div><p id="progress-save-feedback" class="form-feedback" role="status" aria-live="polite"></p></form>' +
    '<div class="progress-current"><span>CURRENT RECORD</span><strong>' + escapeHTML(progressSummary(record)) + '</strong></div></div>' +
    '<div class="session-log-panel"><div class="eyebrow">LOG AN EXPERIENCE SESSION</div><p>Record what you actually did. Nothing is added unless you save it.</p>' +
    '<form id="experience-session-form"><div class="session-form-grid">' +
    '<label class="quick-progress-field"><span>Session</span><select name="sessionType" required>' + sessions + '</select></label>' +
    (amountField ? amountField : '') + durationField +
    '<label class="quick-progress-field"><span>Date and time</span><input type="datetime-local" name="occurredAt" required value="' + localDateTimeNow() + '"></label>' +
    '<label class="quick-progress-field session-note-field"><span>Personal note (optional)</span><textarea name="note" rows="2" maxlength="1200" placeholder="A detail from this session…"></textarea></label>' +
    '</div><div class="session-form-actions"><button class="button button-outline" type="submit">Save session</button><span id="session-save-feedback" role="status" aria-live="polite"></span></div></form></div>' +
    '</section>';
}

export function progressSummary(record) {
  const kind = record.mediaItem.kind;
  const progress = record.entry.progress || {};
  const meta = record.mediaItem.categoryMetadata || {};
  if (kind === "movie") return "Rewatched " + (Number(progress.rewatchCount) || 0) + " time(s)";
  if (kind === "tv") return "Season " + (progress.currentSeason ?? "—") + " · Episode " + (progress.currentEpisode ?? "—");
  if (kind === "anime") {
    const current = progress.currentEpisode ?? 0;
    return "Episode " + current + (meta.totalEpisodes ? " / " + meta.totalEpisodes + " · " + Math.round(current / meta.totalEpisodes * 100) + "%" : "");
  }
  if (kind === "book") {
    const current = progress.currentPage ?? 0;
    return "Page " + current + (meta.totalPages ? " / " + meta.totalPages + " · " + Math.round(current / meta.totalPages * 100) + "%" : "");
  }
  if (kind === "manga") {
    const current = progress.currentChapter ?? 0;
    const chapter = "Chapter " + current + (meta.totalChapters ? " / " + meta.totalChapters + " · " + Math.round(current / meta.totalChapters * 100) + "%" : "");
    return [progress.currentVolume !== undefined ? "Volume " + progress.currentVolume : "", chapter].filter(Boolean).join(" · ");
  }
  if (kind === "game") return (progress.completionPercent ?? 0) + "% · " + (progress.playtimeHours ?? 0) + " hours";
  return "No progress recorded";
}
