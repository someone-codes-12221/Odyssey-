import { getLibraryEntry, changeLibraryStatus, deleteLibraryEntry } from "../modules/library/library.service.js";
import { renderMediaDetail } from "../components/media-detail.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { escapeHTML } from "../utils/dom.js";

export function renderItemPage() {
  return '<div class="page page-item"><div class="detail-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Opening this archive entry…</p></div></div>';
}

export function mountItemPage(root, params = {}) {
  let active = true;
  const load = async () => {
    try {
      const record = await getLibraryEntry(params.id);
      if (!active) return;
      if (!record) {
        root.innerHTML = '<div class="page"><section class="page-intro"><p class="eyebrow">NOT FOUND</p><h1 class="page-title">This trace is missing.</h1><a class="text-link" href="#/library">Back to library ↗</a></section></div>';
        return;
      }
      root.innerHTML = renderMediaDetail(record);
      const statusSelect = root.querySelector("#detail-status-select");
      const feedback = root.querySelector("#detail-status-feedback");
      statusSelect?.addEventListener("change", async () => {
        statusSelect.disabled = true;
        try {
          await changeLibraryStatus(params.id, statusSelect.value);
          if (feedback) feedback.textContent = "Saved";
          await load();
        } catch (error) {
          if (feedback) feedback.textContent = error.message;
          statusSelect.disabled = false;
        }
      });

      root.querySelector("#delete-entry")?.addEventListener("click", async () => {
        const accepted = await confirmAction({
          title: "Remove this entry?",
          message: "This permanently removes the media record and its personal library entry from this device.",
          confirmLabel: "Delete permanently",
          danger: true
        });
        if (!accepted) return;
        try {
          await deleteLibraryEntry(params.id);
          window.location.hash = "#/library";
        } catch (error) {
          window.alert(error.message);
        }
      });
    } catch (error) {
      if (active) root.innerHTML = '<div class="detail-error" role="alert">Could not open this entry: ' + escapeHTML(error.message || "Unknown error") + '</div>';
    }
  };
  load();
  return () => { active = false; };
}
