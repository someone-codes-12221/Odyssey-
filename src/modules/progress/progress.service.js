import { getLibraryRecord, saveEntryActivity } from "../library/library.repository.js";
import { emitLibraryChanged } from "../library/library.events.js";
import { createId } from "../library/library.model.js";
import { validateProgressPatch } from "./progress.validation.js";

function diffProgress(before, after) {
  const result = {};
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  keys.forEach((key) => {
    if (before?.[key] !== after?.[key]) result[key] = {
      from: before?.[key] ?? null,
      to: after?.[key] ?? null
    };
  });
  return result;
}

export async function updateProgress(entryId, patch) {
  const record = await getLibraryRecord(entryId);
  if (!record) throw new Error("This archive entry could not be found.");
  const before = record.entry.progress || {};
  const checked = validateProgressPatch(record.mediaItem.kind, before, patch, record.mediaItem.categoryMetadata || {});
  if (!checked.valid) throw new Error(checked.errors.join(" "));
  const changes = diffProgress(before, checked.data);
  if (!Object.keys(changes).length) return record;
  const entry = { ...record.entry, progress: checked.data, updatedAt: new Date().toISOString() };
  await saveEntryActivity(entry, "progress-updated", {
    title: record.mediaItem.title,
    category: record.mediaItem.kind,
    previousProgress: before,
    newProgress: checked.data,
    progressChange: changes
  });
  emitLibraryChanged({ type: "progress-updated", entryId, progressChange: changes });
  return { ...record, entry };
}

const SESSION_TYPES = Object.freeze({
  movie: ["viewing", "rewatch"],
  tv: ["episode"],
  anime: ["episode"],
  book: ["reading"],
  manga: ["chapter"],
  game: ["gameplay"]
});

function validDate(value) {
  if (!value) throw new Error("Choose the date and time this session actually happened.");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid session date and time.");
  if (date.getTime() > Date.now()) throw new Error("A session date cannot be in the future.");
  return date.toISOString();
}

export async function logExperienceSession(entryId, draft = {}) {
  const record = await getLibraryRecord(entryId);
  if (!record) throw new Error("This archive entry could not be found.");
  const kind = record.mediaItem.kind;
  const allowed = SESSION_TYPES[kind] || [];
  if (!allowed.includes(draft.sessionType)) throw new Error("Choose a valid session type for this category.");

  const duration = draft.durationMinutes === "" || draft.durationMinutes === null || draft.durationMinutes === undefined
    ? null : Number(draft.durationMinutes);
  if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) {
    throw new Error("Duration must be a whole number of minutes between 1 and 1,440.");
  }
  const amount = draft.progressAmount === "" || draft.progressAmount === null || draft.progressAmount === undefined
    ? null : Number(draft.progressAmount);
  if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount))) {
    throw new Error("Progress change must be a positive whole number.");
  }
  const note = String(draft.note || "").trim();
  if (note.length > 1200) throw new Error("Session note must be 1,200 characters or fewer.");
  const occurredAt = validDate(draft.occurredAt);

  const before = record.entry.progress || {};
  const patch = {};
  if (kind === "movie" && draft.sessionType === "rewatch") {
    patch.rewatchCount = (Number(before.rewatchCount) || 0) + 1;
  } else if (kind === "tv" || kind === "anime") {
    if (amount !== null) patch.currentEpisode = (Number(before.currentEpisode) || 0) + amount;
  } else if (kind === "book") {
    if (amount !== null) patch.currentPage = (Number(before.currentPage) || 0) + amount;
  } else if (kind === "manga") {
    if (amount !== null) patch.currentChapter = (Number(before.currentChapter) || 0) + amount;
  } else if (kind === "game") {
    if (amount !== null) patch.completionPercent = (Number(before.completionPercent) || 0) + amount;
    if (duration !== null) patch.playtimeHours = Math.round(((Number(before.playtimeHours) || 0) + duration / 60) * 100) / 100;
  }

  const checked = validateProgressPatch(kind, before, patch, record.mediaItem.categoryMetadata || {});
  if (!checked.valid) throw new Error(checked.errors.join(" "));
  const after = checked.data;
  const changes = diffProgress(before, after);
  const sessionId = createId();
  const detail = {
    sessionId,
    entryId,
    category: kind,
    sessionType: draft.sessionType,
    previousProgress: before,
    newProgress: after,
    progressChange: changes,
    durationMinutes: duration,
    note,
    occurredAt
  };
  const entry = Object.keys(changes).length
    ? { ...record.entry, progress: after, updatedAt: new Date().toISOString() }
    : record.entry;
  await saveEntryActivity(entry, "session", detail, occurredAt, sessionId);
  emitLibraryChanged({ type: "session-logged", entryId, sessionId });
  return { ...record, entry, session: detail };
}

export function getSessionTypes(kind) {
  return (SESSION_TYPES[kind] || []).map((value) => ({
    value,
    label: ({
      viewing: "First viewing",
      rewatch: "Rewatch",
      episode: "Watched episode(s)",
      reading: "Reading session",
      chapter: "Read chapter(s)",
      gameplay: "Gameplay session"
    })[value] || value
  }));
}
