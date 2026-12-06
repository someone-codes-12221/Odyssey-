import { escapeHTML } from "../utils/dom.js";
import { getJournalPrompts, getJournalCommonPrompts, normalizeJournal } from "../modules/journal/journal.model.js";

function fieldMarkup(field, journal) {
  const value = field.key === "highlights" ? (journal.highlights || []).join("\n") : journal[field.key] || "";
  return '<label class="journal-field"><span>' + escapeHTML(field.label) + '</span>' +
    '<textarea name="' + escapeHTML(field.key) + '" rows="' + (field.key === "personalReview" || field.key === "privateNotes" ? "5" : "3") +
    '" maxlength="5000" placeholder="' + escapeHTML(field.hint || "") + '">' + escapeHTML(value) + '</textarea></label>';
}

export function renderJournalEditor(record) {
  const journal = normalizeJournal(record.entry.journal);
  const prompts = getJournalPrompts(record.mediaItem.kind);
  const common = getJournalCommonPrompts();
  return '<form id="journal-editor-form" class="journal-editor" novalidate>' +
    '<div class="journal-editor-intro"><span class="eyebrow">A NOTEBOOK FOR THIS WORK</span><p>Keep the thoughts you want to remember. Every prompt is optional.</p></div>' +
    '<div class="journal-prompt-grid">' + prompts.map((field) => fieldMarkup(field, journal)).join("") + '</div>' +
    '<div class="journal-common-fields">' + common.map((field) => fieldMarkup(field, journal)).join("") + '</div>' +
    '<div class="journal-editor-actions"><button class="button button-dark" type="submit">Save journal <span aria-hidden="true">↗</span></button><span id="journal-save-feedback" role="status" aria-live="polite"></span></div>' +
    '</form>';
}
