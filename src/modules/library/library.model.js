import { MEDIA_TYPES, MEDIA_STATUSES } from "../../utils/media.js";

export function createId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return globalThis.crypto.randomUUID();
  return "od-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
}

export function normalizeTitle(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeEntryJournal(source = {}) {
  const defaults = {
    firstImpressions: "", finalThoughts: "", personalReview: "",
    favouriteMoment: "", favouriteCharacter: "", favouriteCreator: "", mainTakeaway: "",
    rewatchThoughts: "", thoughtsDuringSeries: "", favouriteEpisode: "",
    thoughtsOnEnding: "", favouriteChapter: "", gameplayExperience: "",
    privateNotes: "", highlights: []
  };
  const journal = source && typeof source === "object" ? source : {};
  return {
    ...defaults,
    ...journal,
    highlights: Array.isArray(journal.highlights) ? journal.highlights : []
  };
}

export function createMediaItem(draft, existing = null) {
  const now = new Date().toISOString();
  return {
    id: existing?.id || createId(),
    title: draft.title.trim(),
    normalizedTitle: normalizeTitle(draft.title),
    kind: draft.kind,
    coverUrl: draft.coverUrl || "",
    description: draft.description || "",
    year: draft.year ?? null,
    genres: Array.isArray(draft.genres) ? draft.genres : [],
    creator: draft.creator || "",
    externalProvider: draft.externalProvider || null,
    categoryMetadata: draft.categoryMetadata || {},
    addedAt: existing?.addedAt || now,
    updatedAt: now
  };
}

export function createLibraryEntry(mediaItem, draft, existing = null) {
  const now = new Date().toISOString();
  const status = draft.status || "PLANNED";
  const changed = existing && existing.status !== status;
  const statusHistory = existing?.statusHistory ? [...existing.statusHistory] : [{ status, changedAt: now }];
  const completionHistory = existing?.completionHistory ? [...existing.completionHistory] : [];

  let completedAt = existing?.completedAt || null;
  if ((!existing && status === "COMPLETED") || (changed && status === "COMPLETED")) {
    completedAt = now;
    completionHistory.push(now);
  }
  if (changed) statusHistory.push({ status, changedAt: now });

  return {
    id: existing?.id || createId(),
    mediaItemId: mediaItem.id,
    status,
    progress: draft.progress || {},
    notes: draft.notes || "",
    rating: draft.rating ?? null,
    addedAt: existing?.addedAt || now,
    updatedAt: now,
    completedAt,
    completionHistory,
    statusHistory,
    journal: normalizeEntryJournal(existing?.journal || draft.journal),
    isFavorite: existing ? existing.isFavorite === true : draft.isFavorite === true
  };
}

export function isMediaKind(value) {
  return MEDIA_TYPES.some((item) => item.id === value);
}

export function isMediaStatus(value) {
  return MEDIA_STATUSES.some((item) => item.id === value);
}
