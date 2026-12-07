import { escapeHTML } from "../utils/dom.js";

export function openCollectionPicker(collections, selectedIds = []) {
  return new Promise((resolve) => {
    const selected = new Set(selectedIds);
    const dialog = document.createElement("dialog");
    dialog.className = "odyssey-dialog collection-picker-dialog";
    const rows = collections.map((collection) =>
      '<label class="collection-picker-row"><input type="checkbox" name="collection" value="' + escapeHTML(collection.id) + '"' +
      (selected.has(collection.id) ? " checked" : "") + '><span><strong>' + escapeHTML(collection.title) + '</strong><small>' +
      (Array.isArray(collection.entryIds) ? collection.entryIds.length : 0) + ' entries</small></span></label>'
    ).join("");
    dialog.innerHTML = '<div class="dialog-inner"><p class="eyebrow">ODYSSEY · FILE THIS ENTRY</p><h2>Choose its shelves.</h2>' +
      '<p class="dialog-message">One experience can live in more than one collection.</p>' +
      (rows ? '<form id="collection-picker-form"><div class="collection-picker-list">' + rows + '</div><div class="dialog-actions"><button type="button" class="button dialog-cancel" data-picker-cancel>Cancel</button><button type="submit" class="button button-dark">Save shelves</button></div></form>' :
        '<p class="collection-picker-empty">You have not created a collection yet.</p><div class="dialog-actions"><button type="button" class="button dialog-cancel" data-picker-cancel>Close</button><a class="button button-dark" href="#/collections">Create a collection ↗</a></div>') +
      '</div>';
    document.body.append(dialog);
    let settled = false;
    const finish = (value) => { if (settled) return; settled = true; dialog.remove(); resolve(value); };
    dialog.querySelector("[data-picker-cancel]")?.addEventListener("click", () => finish(null));
    dialog.addEventListener("cancel", () => finish(null));
    dialog.addEventListener("click", (event) => { if (event.target === dialog) finish(null); });
    dialog.querySelector("#collection-picker-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      finish(Array.from(dialog.querySelectorAll('input[name="collection"]:checked')).map((input) => input.value));
    });
    dialog.querySelector('a[href="#/collections"]')?.addEventListener("click", () => finish(null));
    dialog.showModal();
  });
}
