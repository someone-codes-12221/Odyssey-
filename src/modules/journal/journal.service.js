import { getLibraryRecord, updateLibraryRecord } from "../library/library.repository.js";
import { emitLibraryChanged } from "../library/library.events.js";
import { normalizeJournal } from "./journal.model.js";
import { validateJournalDraft } from "./journal.validation.js";

export async function saveJournal(entryId, draft) {
  const record = await getLibraryRecord(entryId);
  if (!record) throw new Error("This archive entry could not be found.");
  const checked = validateJournalDraft({ ...(record.entry.journal || {}), ...draft });
  if (!checked.valid) throw new Error(checked.errors.join(" "));
  const journal = checked.data;
  const entry = { ...record.entry, journal, updatedAt: new Date().toISOString() };
  const changedFields = Object.keys(journal).filter((key) =>
    JSON.stringify(journal[key]) !== JSON.stringify(normalizeJournal(record.entry.journal)[key])
  );
  if (!changedFields.length) return { ...record, entry: record.entry };
  await updateLibraryRecord(record.mediaItem, entry, "journal-updated", {
    fields: changedFields
  });
  emitLibraryChanged({ type: "journal-updated", entryId, fields: changedFields });
  return { ...record, entry };
}
