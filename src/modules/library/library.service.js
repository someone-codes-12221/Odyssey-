import { validateMediaDraft } from "./library.validation.js";
import { createMediaItem, createLibraryEntry as buildLibraryEntry, normalizeTitle } from "./library.model.js";
import {
  listLibraryRecords,
  getLibraryRecord,
  findMediaItems,
  insertLibraryRecord,
  updateLibraryRecord,
  removeLibraryRecord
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

export async function findPotentialDuplicates(draft, excludeMediaItemId = null) {
  const kind = draft.kind;
  const titleKey = normalizeTitle(draft.title);
  const provider = draft.externalProvider?.provider || "";
  const providerId = draft.externalProvider?.id || "";
  const externalKey = draft.externalProvider?.key || (provider && providerId ? (provider + ":" + providerId).toLocaleLowerCase() : null);
  if (!kind || (!titleKey && !externalKey)) return [];
  const items = await findMediaItems();
  return items.filter((item) => {
    if (item.id === excludeMediaItemId) return false;
    const sameProvider = externalKey && item.externalProvider?.key === externalKey;
    const sameTitle = item.kind === kind && item.normalizedTitle === titleKey;
    return Boolean(sameProvider || sameTitle);
  });
}

function sortRecords(records, sort) {
  const sorted = [...records];
  if (sort === "title") sorted.sort((a, b) => a.mediaItem.title.localeCompare(b.mediaItem.title));
  else if (sort === "rating") sorted.sort((a, b) => (b.entry.rating ?? -1) - (a.entry.rating ?? -1));
  else if (sort === "updated") sorted.sort((a, b) => b.entry.updatedAt.localeCompare(a.entry.updatedAt));
  else sorted.sort((a, b) => b.entry.addedAt.localeCompare(a.entry.addedAt));
  return sorted;
}

export async function getLibrary(options = {}) {
  let records = await listLibraryRecords();
  if (options.kind && options.kind !== "all") records = records.filter(({ mediaItem }) => mediaItem.kind === options.kind);
  if (options.status && options.status !== "all") records = records.filter(({ entry }) => entry.status === options.status);
  if (options.query) {
    const query = normalizeTitle(options.query);
    if (query) records = records.filter(({ mediaItem }) => mediaItem.normalizedTitle.includes(query));
  }
  return sortRecords(records, options.sort || "recent");
}

export async function getLibraryEntry(entryId) {
  return getLibraryRecord(entryId);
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
  await updateLibraryRecord(mediaItem, entry, existing.entry.status !== entry.status ? "status-changed" : "updated");
  emitLibraryChanged({ type: "updated", entryId });
  return { entry, mediaItem };
}

export async function changeLibraryStatus(entryId, status) {
  if (!MEDIA_STATUSES.some((item) => item.id === status)) throw new Error("Choose a valid status.");
  const existing = await getLibraryRecord(entryId);
  if (!existing) throw new Error("This archive entry could not be found.");
  const draft = {
    ...existing.mediaItem,
    status,
    progress: existing.entry.progress,
    notes: existing.entry.notes,
    rating: existing.entry.rating
  };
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
