import { JOURNAL_FIELDS, normalizeJournal } from "./journal.model.js";

export function validateJournalDraft(input = {}) {
  const journal = normalizeJournal(input);
  const errors = [];
  Object.keys(JOURNAL_FIELDS).forEach((key) => {
    if (journal[key].length > 5000) errors.push(JOURNAL_FIELDS[key].label + " must be 5,000 characters or fewer.");
  });
  journal.highlights = journal.highlights
    .map((value) => value.slice(0, 240))
    .filter(Boolean)
    .slice(0, 30);
  if (Array.isArray(input.highlights)) {
    // Already structured by the editor.
  } else if (typeof input.highlights === "string") {
    journal.highlights = input.highlights.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).slice(0, 30);
  }
  return { valid: errors.length === 0, errors, data: journal };
}
