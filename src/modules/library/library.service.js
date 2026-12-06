import { validateMediaDraft } from "./library.validation.js";
import { createMediaItem, createLibraryEntry as buildLibraryEntry, normalizeTitle } from "./library.model.js";
import {
  listLibraryRecords, queryLibraryRecords, getLibraryRecord,
  getLibraryRecordForMediaItem as findLibraryRecordForMediaItem,
  findMediaItems, insertLibraryRecord, updateLibraryRecord, removeLibraryRecord,
  saveEntryActivity, getActivityLogsForEntry
} from "./library.repository.js";
import { emitLibraryChanged } from "./library.events.js";
import { MEDIA_STATUSES } from "../../utils/media.js";

export class LibraryValidationError extends Error {
  constructor(errors) {
    super("Please review the highlighted fields.");
    this.name = "LibraryValidationError";
    this.errors = errors;
  }
}
export class DuplicateMediaError extends Error {
  constructor(matches) {
    super("Potential duplicates found.");
    this.name = "DuplicateMediaError";
    this.matches = matches;
  }
}

function externalKey(item) {
  const external = item.externalProvider;
  if (!external?.provider || !external?.id) return "";
  return (external.provider + ":" + item.kind + ":" + external.id).toLocaleLowerCase();
}

export async function findPotentialDuplicates(draft, excludeMediaItemId = null) {
  const kind = draft.kind;
  const titleKey = normalizeTitle(draft.title);
  const provider = draft.externalProvider?.provider || "";
  const providerId = draft.externalProvider?.id || "";
  const expectedKey = provider && providerId ? (provider + ":" + kind + ":" + providerId).toLocaleLowerCase() : "";
  if (!kind || (!titleKey && !expectedKey)) return [];
  const items = await findMediaItems();
  return items.filter((item) => {
    if (item.id === excludeMediaItemId || item.kind !== kind) return false;
    const sameProvider = expectedKey && externalKey(item) === expectedKey;
    const sameTitle = Boolean(titleKey) && item.normalizedTitle === titleKey;
    return Boolean(sameProvider || sameTitle);
  });
}

function sortRecords(records, sort) {
  const sorted = [...records];
  if (sort === "favorites") sorted.sort((a, b) => Number(b.entry.isFavorite === true) - Number(a.entry.isFavorite === true) || b.entry.addedAt.localeCompare(a.entry.addedAt));
  else if (sort === "title") sorted.sort((a, b) => a.mediaItem.title.localeCompare(b.mediaItem.title));
  else if (sort === "rating") sorted.sort((a, b) => (b.entry.rating ?? -1) - (a.entry.rating ?? -1));
  else if (sort === "updated") sorted.sort((a, b) => b.entry.updatedAt.localeCompare(a.entry.updatedAt));
  else sorted.sort((a, b) => b.entry.addedAt.localeCompare(a.entry.addedAt));
  return sorted;
}

export async function getLibrary(options = {}) {
  let records = await queryLibraryRecords(options);
  if (options.favoritesOnly) records = records.filter(({ entry }) => entry.isFavorite === true);
  return sortRecords(records, options.sort || "recent");
}
export async function getLibraryEntry(entryId) { return getLibraryRecord(entryId); }
export async function getLibraryRecordForMediaItem(mediaItemId) { return findLibraryRecordForMediaItem(mediaItemId); }
export async function getEntryActivityLogs(entryId) { return getActivityLogsForEntry(entryId); }

export async function setLibraryFavorite(entryId, isFavorite) {
  const existing = await getLibraryRecord(entryId);
  if (!existing) throw new Error("This archive entry could not be found.");
  const favorite = Boolean(isFavorite);
  if (existing.entry.isFavorite === favorite) return existing;
  const entry = { ...existing.entry, isFavorite: favorite, updatedAt: new Date().toISOString() };
  await saveEntryActivity(entry, "favorite-changed", {
    title: existing.mediaItem.title, isFavorite: favorite
  });
  emitLibraryChanged({ type: "favorite-changed", entryId, isFavorite: favorite });
  return { ...existing, entry };
}

export async function createLibraryEntry(draft, options = {}) {
  const checked = validateMediaDraft(draft);
  if (!checked.valid) throw new LibraryValidationError(checked.errors);
  const duplicates = await findPotentialDuplicates(checked.data);
  if (duplicates.length && !options.allowDuplicate) throw new DuplicateMediaError(duplicates);
  const mediaItem = createMediaItem(checked.data);
  const entry = buildLibraryEntry(mediaItem, checked.data);
  await insertLibraryRecord(mediaItem, entry);
  emitLibraryChanged({ type: "created", entryId: entry.id });
  return { entry, mediaItem };
}

export async function updateLibraryEntry(entryId, draft, options = {}) {
  const existing = await getLibraryRecord(entryId);
  if (!existing) throw new Error("This archive entry could not be found.");
  const checked = validateMediaDraft(draft);
  if (!checked.valid) throw new LibraryValidationError(checked.errors);
  const duplicates = await findPotentialDuplicates(checked.data, existing.mediaItem.id);
  if (duplicates.length && !options.allowDuplicate) throw new DuplicateMediaError(duplicates);
  const mediaItem = createMediaItem(checked.data, existing.mediaItem);
  const entry = buildLibraryEntry(mediaItem, checked.data, existing.entry);
  const beforeProgress = existing.entry.progress || {};
  const afterProgress = entry.progress || {};
  const progressChange = {};
  new Set([...Object.keys(beforeProgress), ...Object.keys(afterProgress)]).forEach((key) => {
    if (beforeProgress[key] !== afterProgress[key]) progressChange[key] = {
      from: beforeProgress[key] ?? null, to: afterProgress[key] ?? null
    };
  });
  const activityType = Object.keys(progressChange).length ? "progress-updated" :
    (existing.entry.status !== entry.status ? "status-changed" : "updated");
  const activityDetail = Object.keys(progressChange).length ? {
    category: mediaItem.kind, previousProgress: beforeProgress,
    newProgress: afterProgress, progressChange
  } : {};
  await updateLibraryRecord(mediaItem, entry, activityType, activityDetail);
  emitLibraryChanged({ type: "updated", entryId });
  return { entry, mediaItem };
}

export async function changeLibraryStatus(entryId, status) {
  if (!MEDIA_STATUSES.some((item) => item.id === status)) throw new Error("Choose a valid status.");
  const existing = await getLibraryRecord(entryId);
  if (!existing) throw new Error("This archive entry could not be found.");
  const draft = { ...existing.mediaItem, status, progress: existing.entry.progress, notes: existing.entry.notes, rating: existing.entry.rating };
  return updateLibraryEntry(entryId, draft, { allowDuplicate: true });
}

export async function deleteLibraryEntry(entryId) {
  const record = await getLibraryRecord(entryId);
  if (!record) throw new Error("This archive entry could not be found.");
  await removeLibraryRecord(record);
  emitLibraryChanged({ type: "deleted", entryId });
}

export async function getDashboardData() {
  const records = await listLibraryRecords();
  const byAdded = sortRecords(records, "recent");
  return {
    total: records.length,
    inProgress: records.filter(({ entry }) => entry.status === "IN_PROGRESS"),
    completed: records.filter(({ entry }) => entry.status === "COMPLETED"),
    recentlyAdded: byAdded.slice(0, 4)
  };
}
