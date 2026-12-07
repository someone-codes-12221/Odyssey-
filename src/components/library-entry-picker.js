import { escapeHTML } from "../utils/dom.js";
import { getMediaType } from "../utils/media.js";

export function openLibraryEntryPicker(records, selectedIds = []) {
  return new Promise((resolve) => {
    const selected = new Set(selectedIds);
    const dialog = document.createElement("dialog");
    dialog.className = "odyssey-dialog library-entry-picker-dialog";
    const rows = records.map((record) => {
      const item = record.mediaItem;
      const type = getMediaType(item.kind);
      return '<label class="library-entry-picker-row" data-search-title="' + escapeHTML(item.title.toLocaleLowerCase()) + '">' +
        '<input type="checkbox" name="entry" value="' + escapeHTML(record.entry.id) + '"' + (selected.has(record.entry.id) ? " checked" : "") + '>' +
        '<span class="library-entry-picker-cover">' + (item.coverUrl ? '<img src="' + escapeHTML(item.coverUrl) + '" alt="" loading="lazy">' : escapeHTML(type.symbol)) + '</span>' +
        '<span class="library-entry-picker-copy"><strong>' + escapeHTML(item.title) + '</strong><small>' + escapeHTML(type.label) + '</small></span></label>';
    }).join("");
    dialog.innerHTML = '<div class="dialog-inner"><p class="eyebrow">ODYSSEY · YOUR LIBRARY</p><h2>Add entries to this shelf.</h2>' +
      '<p class="dialog-message">Choose entries to add. Existing shelf members will stay here, and nothing will be duplicated.</p>' +
      '<label class="library-entry-picker-search"><span aria-hidden="true">⌕</span><input type="search" id="entry-picker-search" placeholder="Search your library" autocomplete="off"></label>' +
      (rows ? '<form id="entry-picker-form"><div class="library-entry-picker-list">' + rows + '</div><div class="dialog-actions"><button type="button" class="button dialog-cancel" data-entry-cancel>Cancel</button><button type="submit" class="button button-dark">Add selected entries</button></div></form>' :
        '<p class="collection-picker-empty">Your library is empty. Add media before curating a shelf.</p><div class="dialog-actions"><button type="button" class="button dialog-cancel" data-entry-cancel>Close</button><a class="button button-dark" href="#/add">Add media ↗</a></div>') +
      '</div>';
    document.body.append(dialog);
    let settled = false;
    const finish = (value) => { if (settled) return; settled = true; dialog.remove(); resolve(value); };
    dialog.querySelector("[data-entry-cancel]")?.addEventListener("click", () => finish(null));
    dialog.addEventListener("cancel", () => finish(null));
    dialog.addEventListener("click", (event) => { if (event.target === dialog) finish(null); });
    dialog.querySelector('a[href="#/add"]')?.addEventListener("click", () => finish(null));
    dialog.querySelector("#entry-picker-search")?.addEventListener("input", (event) => {
      const query = event.target.value.trim().toLocaleLowerCase();
      dialog.querySelectorAll(".library-entry-picker-row").forEach((row) => {
        row.hidden = !row.dataset.searchTitle.includes(query);
      });
    });
    dialog.querySelector("#entry-picker-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      finish(Array.from(dialog.querySelectorAll('input[name="entry"]:checked')).map((input) => input.value));
    });
    dialog.showModal();
    dialog.querySelector("#entry-picker-search")?.focus();
  });
}
