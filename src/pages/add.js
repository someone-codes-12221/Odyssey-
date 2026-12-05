import { MEDIA_TYPES } from "../utils/media.js";
import { renderMediaForm, renderProgressFields, readMediaForm } from "../components/media-form.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import {
  createLibraryEntry,
  updateLibraryEntry,
  getLibraryEntry,
  findPotentialDuplicates,
  DuplicateMediaError,
  LibraryValidationError
} from "../modules/library/library.service.js";
import { escapeHTML } from "../utils/dom.js";

export function renderAdd(params = {}) {
  const editing = Boolean(params.editId);
  return '<div class="page page-add">' +
    '<section class="page-intro add-intro"><p class="eyebrow">' + (editing ? "REFINE YOUR RECORD" : "THE FIRST STEP OF THE JOURNEY") + '</p><div class="page-title-row"><h1 class="page-title">' + (editing ? "Edit the trace" : "Leave a trace") + '<span class="accent-period">.</span></h1><span class="page-index">03 — ' + (editing ? "EDIT ENTRY" : "NEW ENTRY") + '</span></div><p class="page-lede">' + (editing ? "Update the details, progress or personal notes for this experience." : "Give an experience a place in your archive. Add the details that matter to you.") + '</p></section>' +
    '<div class="add-layout add-form-layout"><div class="add-form-column" id="media-form-slot"><div class="boot-state"><span class="compass-glyph">✣</span><p>Preparing your form…</p></div></div>' +
      '<aside class="add-aside"><div class="add-aside-symbol" aria-hidden="true">✣</div><p class="eyebrow">A NOTE TO SELF</p><p class="add-aside-quote">Pay attention to the things that make you <em>feel something.</em></p><p class="add-aside-caption">Films, pages, pixels, panels. They all belong here. Your notes and progress stay on this device.</p></aside>' +
    '</div></div>';
}

function showErrors(root, messages) {
  const box = root.querySelector("#form-errors");
  if (!box) return;
  box.hidden = messages.length === 0;
  box.innerHTML = messages.length ? "<strong>Not saved yet.</strong><ul>" + messages.map((message) => "<li>" + escapeHTML(message) + "</li>").join("") + "</ul>" : "";
}

export function mountAdd(root, params = {}) {
  const slot = root.querySelector("#media-form-slot");
  let active = true;

  const attachForm = (record = null) => {
    if (!active || !slot) return;
    const initialKind = record?.mediaItem.kind || (MEDIA_TYPES.some((item) => item.id === params.kind) ? params.kind : "movie");
    slot.innerHTML = renderMediaForm({ kind: initialKind, record, editing: Boolean(record) });
    const form = slot.querySelector("#library-entry-form");
    const kindSelect = form.querySelector('[name="kind"]');
    const progressFields = form.querySelector("#category-progress-fields");

    kindSelect.addEventListener("change", () => {
      progressFields.innerHTML = renderProgressFields(kindSelect.value, {}, {});
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showErrors(slot, []);
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      submit.textContent = "Checking entry…";
      const draft = readMediaForm(form);
      try {
        const duplicates = await findPotentialDuplicates(draft, record?.mediaItem.id || null);
        if (duplicates.length) {
          const proceed = await confirmAction({
            title: "This may already be in your archive.",
            message: "A matching title in the same category or external provider ID was found. Review the existing record before deciding. You can still save a separate entry.",
            details: duplicates.map((item) => ({ title: item.title, kindLabel: MEDIA_TYPES.find((type) => type.id === item.kind)?.label || item.kind })),
            confirmLabel: "Save another entry",
            cancelLabel: "Go back"
          });
          if (!proceed) {
            submit.disabled = false;
            submit.innerHTML = (record ? "Save changes" : "Add to library") + ' <span aria-hidden="true">↗</span>';
            return;
          }
        }

        const saved = record
          ? await updateLibraryEntry(record.entry.id, draft, { allowDuplicate: true })
          : await createLibraryEntry(draft, { allowDuplicate: true });
        window.location.hash = "#/item/" + encodeURIComponent(saved.entry.id);
      } catch (error) {
        const messages = error instanceof LibraryValidationError
          ? error.errors
          : error instanceof DuplicateMediaError
            ? ["A possible duplicate was found. Review it before saving."]
            : [error.message || "Something went wrong while saving."];
        showErrors(slot, messages);
        submit.disabled = false;
        submit.innerHTML = (record ? "Save changes" : "Add to library") + ' <span aria-hidden="true">↗</span>';
      }
    });
  };

  const load = async () => {
    if (params.editId) {
      try {
        const record = await getLibraryEntry(params.editId);
        if (!active) return;
        if (!record) {
          slot.innerHTML = '<p class="inline-error" role="alert">This entry could not be found. <a href="#/library">Return to your library.</a></p>';
          return;
        }
        attachForm(record);
      } catch (error) {
        if (active) slot.innerHTML = '<p class="inline-error" role="alert">Could not open the entry: ' + escapeHTML(error.message) + '</p>';
      }
    } else {
      attachForm();
    }
  };
  load();
  return () => { active = false; };
}
