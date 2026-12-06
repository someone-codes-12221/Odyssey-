import { getCatalogDetail } from "../services/catalog/catalog.service.js";
import { renderCatalogueDetail } from "../components/catalogue-detail.js";
import { createLibraryEntry, DuplicateMediaError, getLibraryRecordForMediaItem } from "../modules/library/library.service.js";
import { withCatalogueMetadata } from "../services/catalog/catalog.normalizer.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { escapeHTML } from "../utils/dom.js";
import { getMediaType } from "../utils/media.js";

export function renderCataloguePage() {
  return '<div class="page page-catalogue"><div class="detail-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Looking up catalogue details…</p></div></div>';
}

export function mountCataloguePage(root, params = {}) {
  let active = true;
  const controller = new AbortController();
  const handleImageError = (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains("catalog-detail-image")) return;
    const fallback = document.createElement("span");
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = "✣";
    image.replaceWith(fallback);
  };
  root.addEventListener("error", handleImageError, true);

  async function load() {
    try {
      const item = await getCatalogDetail(params.provider, params.kind, params.id, controller.signal);
      if (!active) return;
      root.innerHTML = renderCatalogueDetail(item);
      root.querySelector("#catalog-add-button")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        const feedback = root.querySelector("#catalog-add-feedback");
        const status = root.querySelector("#catalog-add-status")?.value || "PLANNED";
        button.disabled = true;
        button.textContent = "Adding to your archive…";
        if (feedback) feedback.textContent = "";
        const draft = {
          kind: item.kind,
          title: item.title,
          year: item.year,
          creator: (item.creators || []).join(", "),
          genres: item.genres || [],
          coverUrl: item.cover || "",
          description: item.description || "",
          externalProvider: { provider: item.provider, id: String(item.externalId) },
          categoryMetadata: withCatalogueMetadata(item),
          status,
          progress: {},
          rating: null,
          notes: ""
        };
        try {
          const saved = await createLibraryEntry(draft);
          window.location.hash = "#/item/" + encodeURIComponent(saved.entry.id);
        } catch (error) {
          if (error instanceof DuplicateMediaError) {
            const duplicate = error.matches[0];
            const existing = duplicate ? await getLibraryRecordForMediaItem(duplicate.id) : null;
            if (existing) {
              const openExisting = await confirmAction({
                title: "Already in your archive.",
                message: "ODYSSEY found a matching title or catalogue ID. Open your saved entry instead of making another copy?",
                details: [{ title: duplicate.title, kindLabel: getMediaType(duplicate.kind).label }],
                confirmLabel: "Open existing entry",
                cancelLabel: "Stay here"
              });
              if (openExisting) {
                window.location.hash = "#/item/" + encodeURIComponent(existing.entry.id);
                return;
              }
            }
            if (feedback) feedback.textContent = "This looks like an existing entry. Your library was not changed.";
          } else if (feedback) {
            feedback.textContent = error.message || "Could not add this item.";
          }
          button.disabled = false;
          button.innerHTML = 'Add to my library <span aria-hidden="true">↗</span>';
        }
      });
    } catch (error) {
      if (!active || error?.name === "AbortError") return;
      root.innerHTML = '<div class="catalog-provider-warning" role="alert"><strong>Could not open this catalogue entry.</strong><p>' + escapeHTML(error.message || "Try returning to search.") + '</p><a class="text-link" href="#/add">Back to search ↗</a></div>';
    }
  }
  load();
  return () => { active = false; controller.abort(); root.removeEventListener("error", handleImageError, true); };
}
