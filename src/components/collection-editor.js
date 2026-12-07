import { escapeHTML } from "../utils/dom.js";
import { COLLECTION_THEMES } from "../modules/collections/collections.validation.js";

export function openCollectionEditor(existing = null) {
  return new Promise((resolve) => {
    const collection = existing || { title: "", description: "", coverUrl: "", theme: "paper" };
    const dialog = document.createElement("dialog");
    dialog.className = "odyssey-dialog collection-editor-dialog";
    const themeOptions = COLLECTION_THEMES.map((theme) =>
      '<option value="' + theme.id + '"' + (collection.theme === theme.id ? " selected" : "") + '>' + escapeHTML(theme.label) + '</option>'
    ).join("");
    dialog.innerHTML = '<div class="dialog-inner"><p class="eyebrow">ODYSSEY · CURATION</p><h2>' +
      (existing ? "Shape this collection." : "Start a collection.") + '</h2><p class="dialog-message">Give this shelf a name, a feeling and a cover.</p>' +
      '<form id="collection-editor-form" class="collection-editor-form">' +
      '<label class="quick-progress-field">TITLE<input name="title" maxlength="80" required value="' + escapeHTML(collection.title) + '" placeholder="e.g. Psychological Masterpieces"></label>' +
      '<label class="quick-progress-field">DESCRIPTION<textarea name="description" maxlength="500" rows="3" placeholder="What brings these works together?">' + escapeHTML(collection.description || "") + '</textarea></label>' +
      '<label class="quick-progress-field">COVER IMAGE URL <span class="field-hint">Optional. Leave blank for a generated visual cover.</span><input name="coverUrl" type="text" value="' + escapeHTML(collection.coverUrl || "") + '" placeholder="https://… or ./assets/cover.svg"></label>' +
      '<label class="quick-progress-field">VISUAL THEME<select name="theme">' + themeOptions + '</select></label>' +
      '<p class="form-feedback" id="collection-editor-feedback" role="alert"></p>' +
      '<div class="dialog-actions"><button class="button dialog-cancel" type="button" data-editor-cancel>Cancel</button><button class="button button-dark" type="submit">' + (existing ? "Save changes" : "Create collection") + '</button></div>' +
      '</form></div>';
    document.body.append(dialog);
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      dialog.remove();
      resolve(value);
    };
    dialog.querySelector("[data-editor-cancel]").addEventListener("click", () => finish(null));
    dialog.addEventListener("cancel", () => finish(null));
    dialog.addEventListener("click", (event) => { if (event.target === dialog) finish(null); });
    dialog.querySelector("#collection-editor-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      finish({
        title: data.get("title"),
        description: data.get("description"),
        coverUrl: data.get("coverUrl"),
        theme: data.get("theme")
      });
    });
    dialog.showModal();
    dialog.querySelector('[name="title"]').focus();
  });
}
