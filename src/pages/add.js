import { MEDIA_TYPES } from "../utils/media.js";
import { renderMediaForm, renderProgressFields, readMediaForm } from "../components/media-form.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { renderSearchBar } from "../components/search-bar.js";
import { mountDiscovery } from "../modules/discovery/discovery.controller.js";
import {
  createLibraryEntry, updateLibraryEntry, getLibraryEntry, findPotentialDuplicates,
  DuplicateMediaError, LibraryValidationError
} from "../modules/library/library.service.js";
import { escapeHTML } from "../utils/dom.js";

export function renderAdd(params = {}) {
  const editing = Boolean(params.editId);
  if (editing) {
    return '<div class="page page-add">' +
      '<section class="page-intro add-intro"><p class="eyebrow">REFINE YOUR RECORD</p><div class="page-title-row"><h1 class="page-title">Edit the trace<span class="accent-period">.</span></h1><span class="page-index">03 — EDIT ENTRY</span></div><p class="page-lede">Update the details, progress or personal notes for this experience.</p></section>' +
      '<div class="add-layout add-form-layout"><div class="add-form-column" id="media-form-slot"><div class="boot-state"><span class="compass-glyph">✣</span><p>Preparing your form…</p></div></div></div></div>';
  }
  return '<div class="page page-add page-discovery">' +
    '<section class="page-intro add-intro"><p class="eyebrow">THE WORLD IS YOUR CATALOGUE</p><div class="page-title-row"><h1 class="page-title">Find your next story<span class="accent-period">.</span></h1><span class="page-index">03 — DISCOVERY</span></div><p class="page-lede">Search real film, television, anime, manga, book and game catalogues. Save what catches your eye to your personal archive.</p></section>' +
    '<section id="catalog-discovery" class="catalog-discovery">' +
      renderSearchBar(params.kind || "all") +
      '<div id="catalog-search-history" class="catalog-history-slot"></div>' +
      '<div class="catalog-search-status" id="catalog-search-state" role="status" aria-live="polite">Search for something you want to remember.</div>' +
      '<div id="catalog-search-results" class="catalog-search-results"></div>' +
      '<button id="catalog-load-more" class="button button-outline catalog-load-more" type="button" hidden>Load more results</button>' +
      '<div class="catalog-page-credits"><span>DATA FROM</span><a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">TMDB</a><a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">AniList</a><a href="https://books.google.com/" target="_blank" rel="noopener noreferrer">Google Books</a><a href="https://rawg.io/" target="_blank" rel="noopener noreferrer">RAWG</a></div>' +
    '</section>' +
    '<section class="manual-entry-toggle"><div><p class="eyebrow">SOMETHING MISSING?</p><p>Add a title by hand if it is not listed in these catalogues.</p></div><button id="open-manual-entry" class="text-link" type="button" aria-expanded="false">Add manually <span aria-hidden="true">＋</span></button></section>' +
    '<section id="manual-entry-panel" class="manual-entry-panel" hidden><div class="manual-entry-heading"><p class="eyebrow">PERSONAL ENTRY</p><h2>Add it yourself<span class="accent-period">.</span></h2></div><div class="add-form-column" id="media-form-slot"></div></section>' +
  '</div>';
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
  let cleanupDiscovery = null;

  const attachForm = (record = null) => {
    if (!active || !slot) return;
    const initialKind = record?.mediaItem.kind || (MEDIA_TYPES.some((item) => item.id === params.kind) ? params.kind : "movie");
    slot.innerHTML = renderMediaForm({ kind: initialKind, record, editing: Boolean(record) });
    const form = slot.querySelector("#library-entry-form");
    const kindSelect = form.querySelector('[name="kind"]');
    const progressFields = form.querySelector("#category-progress-fields");
    kindSelect.addEventListener("change", () => { progressFields.innerHTML = renderProgressFields(kindSelect.value, {}, {}); });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showErrors(slot, []);
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      submit.textContent = "Checking entry…";
      const draft = readMediaForm(form);
      if (record && record.entry.status !== "COMPLETED" && draft.status === "COMPLETED") {
        const accepted = await confirmAction({
          title: "Mark this work completed?",
          message: "This will add a completion event to the entry's history.",
          confirmLabel: "Mark completed"
        });
        if (!accepted) {
          submit.disabled = false;
          submit.innerHTML = "Save changes <span aria-hidden=\"true\">↗</span>";
          return;
        }
      }
      // Keep catalogue-only fields (provider payload, seasons, ISBNs, etc.) when editing progress or notes.
      if (record?.mediaItem.categoryMetadata) {
        draft.categoryMetadata = { ...record.mediaItem.categoryMetadata, ...draft.categoryMetadata };
      }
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

  const loadEdit = async () => {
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
  };

  if (params.editId) {
    loadEdit();
  } else {
    cleanupDiscovery = mountDiscovery(root.querySelector("#catalog-discovery"));
    const toggle = root.querySelector("#open-manual-entry");
    const panel = root.querySelector("#manual-entry-panel");
    toggle?.addEventListener("click", () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      toggle.setAttribute("aria-expanded", String(opening));
      toggle.innerHTML = opening ? 'Close manual entry <span aria-hidden="true">×</span>' : 'Add manually <span aria-hidden="true">＋</span>';
      if (opening && !slot.querySelector("#library-entry-form")) attachForm();
      if (opening) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return () => {
    active = false;
    if (typeof cleanupDiscovery === "function") cleanupDiscovery();
  };
}
