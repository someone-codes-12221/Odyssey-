import { validateCollectionDraft } from "./collections.validation.js";
import { createCollectionRecord } from "./collections.model.js";
import {
  listCollectionRecords, getCollectionRecord, getCollectionWithEntries,
  saveCollectionRecord, deleteCollectionRecord, addEntryToCollectionRecord,
  removeEntryFromCollectionRecord
} from "./collections.repository.js";
import { emitCollectionsChanged } from "./collections.events.js";

export async function getCollections(options = {}) {
  let collections = await listCollectionRecords();
  const query = String(options.query || "").trim().toLocaleLowerCase();
  if (query) collections = collections.filter((item) => String(item.title || "").toLocaleLowerCase().includes(query));
  const sort = options.sort || "updated";
  collections.sort((a, b) => {
    if (sort === "created") return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    if (sort === "title") return String(a.title || "").localeCompare(String(b.title || ""), undefined, { sensitivity: "base" });
    return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
  });
  return collections;
}

export async function getCollectionDetails(collectionId) {
  return getCollectionWithEntries(collectionId);
}

export async function createCollection(draft) {
  const checked = validateCollectionDraft(draft);
  if (!checked.valid) {
    const error = new Error("Please review the collection details.");
    error.validationErrors = checked.errors;
    throw error;
  }
  const record = createCollectionRecord(checked.data);
  await saveCollectionRecord(record);
  emitCollectionsChanged({ type: "created", collectionId: record.id });
  return record;
}

export async function updateCollection(collectionId, draft) {
  const existing = await getCollectionRecord(collectionId);
  if (!existing) throw new Error("This collection could not be found.");
  const checked = validateCollectionDraft({ ...existing, ...draft });
  if (!checked.valid) {
    const error = new Error("Please review the collection details.");
    error.validationErrors = checked.errors;
    throw error;
  }
  const updated = {
    ...existing,
    ...checked.data,
    entryIds: Array.isArray(existing.entryIds) ? existing.entryIds : [],
    updatedAt: new Date().toISOString()
  };
  await saveCollectionRecord(updated);
  emitCollectionsChanged({ type: "updated", collectionId });
  return updated;
}

export async function deleteCollection(collectionId) {
  const existing = await getCollectionRecord(collectionId);
  if (!existing) return false;
  await deleteCollectionRecord(collectionId);
  emitCollectionsChanged({ type: "deleted", collectionId });
  return true;
}

export async function addEntryToCollection(collectionId, entryId) {
  const result = await addEntryToCollectionRecord(collectionId, entryId);
  emitCollectionsChanged({ type: "entry-added", collectionId, entryId });
  return result;
}

export async function removeEntryFromCollection(collectionId, entryId) {
  const result = await removeEntryFromCollectionRecord(collectionId, entryId);
  emitCollectionsChanged({ type: "entry-removed", collectionId, entryId });
  return result;
}

export async function setEntryCollections(entryId, selectedCollectionIds = []) {
  const collections = await getCollections();
  const selected = new Set(selectedCollectionIds);
  const current = new Set(collections.filter((collection) =>
    Array.isArray(collection.entryIds) && collection.entryIds.includes(entryId)
  ).map((collection) => collection.id));
  const tasks = [];
  collections.forEach((collection) => {
    if (selected.has(collection.id) && !current.has(collection.id)) tasks.push(addEntryToCollection(collection.id, entryId));
    else if (!selected.has(collection.id) && current.has(collection.id)) tasks.push(removeEntryFromCollection(collection.id, entryId));
  });
  await Promise.all(tasks);
  return getCollectionsForEntry(entryId);
}

export async function getCollectionsForEntry(entryId) {
  const collections = await listCollectionRecords();
  return collections.filter((collection) =>
    Array.isArray(collection.entryIds) && collection.entryIds.includes(entryId)
  );
}

export async function reorderCollectionEntries(collectionId, orderedEntryIds) {
  const existing = await getCollectionRecord(collectionId);
  if (!existing) throw new Error("This collection could not be found.");
  const current = Array.isArray(existing.entryIds) ? existing.entryIds : [];
  const next = Array.isArray(orderedEntryIds) ? orderedEntryIds : [];
  if (next.length !== current.length || new Set(next).size !== next.length ||
      next.some((id) => !current.includes(id))) {
    throw new Error("The new order must contain every collection entry exactly once.");
  }
  const updated = { ...existing, entryIds: next, updatedAt: new Date().toISOString() };
  await saveCollectionRecord(updated);
  emitCollectionsChanged({ type: "reordered", collectionId });
  return updated;
}

export async function moveCollectionEntry(collectionId, entryId, direction) {
  const existing = await getCollectionRecord(collectionId);
  if (!existing) throw new Error("This collection could not be found.");
  const ids = Array.isArray(existing.entryIds) ? [...existing.entryIds] : [];
  const index = ids.indexOf(entryId);
  const target = index + (direction === "up" ? -1 : 1);
  if (index < 0 || target < 0 || target >= ids.length) return existing;
  [ids[index], ids[target]] = [ids[target], ids[index]];
  return reorderCollectionEntries(collectionId, ids);
}
