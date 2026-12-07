import {
  getLibraryEntry, getEntryActivityLogs, changeLibraryStatus, deleteLibraryEntry,
  setLibraryFavorite
} from "../modules/library/library.service.js";
import { saveJournal } from "../modules/journal/journal.service.js";
import { updateProgress, logExperienceSession } from "../modules/progress/progress.service.js";
import { getCollections, getCollectionsForEntry, setEntryCollections } from "../modules/collections/collections.service.js";
import { openCollectionPicker } from "../components/collection-picker.js";
import { renderMediaDetail } from "../components/media-detail.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { escapeHTML } from "../utils/dom.js";

export function renderItemPage() {
  return '<div class="page page-item"><div class="detail-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Opening this archive entry…</p></div></div>';
}

export function mountItemPage(root, params = {}) {
  let active = true;
  let sequence = 0;

  async function load() {
    const current = ++sequence;
    try {
      const [record, logs] = await Promise.all([
        getLibraryEntry(params.id),
        getEntryActivityLogs(params.id)
      ]);
      if (!active || current !== sequence) return;
      if (!record) {
        root.innerHTML = '<div class="page"><section class="page-intro"><p class="eyebrow">NOT FOUND</p><h1 class="page-title">This trace is missing.</h1><a class="text-link" href="#/library">Back to library ↗</a></section></div>';
        return;
      }
      root.innerHTML = renderMediaDetail(record, logs);
      bindControls(record);
    } catch (error) {
      if (active && current === sequence) root.innerHTML =
        '<div class="detail-error" role="alert">Could not open this entry: ' + escapeHTML(error.message || "Unknown error") + '</div>';
    }
  }

  function showFeedback(selector, message) {
    const element = root.querySelector(selector);
    if (element) element.textContent = message;
  }

  async function completeEntry() {
    const accepted = await confirmAction({
      title: "Mark this work completed?",
      message: "This will add a completion event to the entry's history. You can change its status later.",
      confirmLabel: "Mark completed"
    });
    if (!accepted) return;
    await changeLibraryStatus(params.id, "COMPLETED");
    await load();
  }

  function bindControls(record) {
    const statusSelect = root.querySelector("#detail-status-select");
    statusSelect?.addEventListener("change", async () => {
      const previous = statusSelect.dataset.currentStatus || record.entry.status;
      const next = statusSelect.value;
      if (next === "COMPLETED" && previous !== "COMPLETED") {
        const accepted = await confirmAction({
          title: "Mark this work completed?",
          message: "This will add a completion event to the entry's history.",
          confirmLabel: "Mark completed"
        });
        if (!accepted) {
          statusSelect.value = previous;
          return;
        }
      }
      statusSelect.disabled = true;
      try {
        await changeLibraryStatus(params.id, next);
        await load();
      } catch (error) {
        statusSelect.disabled = false;
        statusSelect.value = previous;
        showFeedback("#detail-status-feedback", error.message);
      }
    });

    root.querySelectorAll("[data-favorite-toggle]").forEach((button) => {
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          await setLibraryFavorite(params.id, button.getAttribute("aria-pressed") !== "true");
          await load();
        } catch (error) {
          button.disabled = false;
          window.alert(error.message);
        }
      });
    });

    root.querySelector("#add-to-collections")?.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const [collections, current] = await Promise.all([getCollections(), getCollectionsForEntry(params.id)]);
        const selected = await openCollectionPicker(collections, current.map((collection) => collection.id));
        if (selected) {
          await setEntryCollections(params.id, selected);
          showFeedback("#collection-membership-feedback", "Collection shelves updated.");
        }
      } catch (error) {
        showFeedback("#collection-membership-feedback", error.message || "Could not update collections.");
      } finally {
        if (button.isConnected) button.disabled = false;
      }
    });

    root.querySelector("#journal-editor-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      const data = new FormData(form);
      const draft = {};
      data.forEach((value, key) => { draft[key] = String(value); });
      draft.highlights = String(data.get("highlights") || "").split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
      try {
        await saveJournal(params.id, draft);
        await load();
        showFeedback("#journal-save-feedback", "Journal saved on this device.");
      } catch (error) {
        showFeedback("#journal-save-feedback", error.message);
        button.disabled = false;
      }
    });

    root.querySelector("#quick-progress-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      const data = new FormData(form);
      const patch = {};
      data.forEach((value, key) => {
        if (String(value).trim() !== "") patch[key] = Number(value);
      });
      try {
        await updateProgress(params.id, patch);
        await load();
        showFeedback("#progress-save-feedback", "Progress saved.");
      } catch (error) {
        showFeedback("#progress-save-feedback", error.message);
        button.disabled = false;
      }
    });

    root.querySelector('[data-progress-action="complete"]')?.addEventListener("click", async () => {
      try {
        await completeEntry();
      } catch (error) {
        showFeedback("#progress-save-feedback", error.message);
      }
    });

    root.querySelector('[data-progress-action="rewatch"]')?.addEventListener("click", () => {
      const form = root.querySelector("#experience-session-form");
      const type = form?.querySelector('[name="sessionType"]');
      const date = form?.querySelector('[name="occurredAt"]');
      if (type) type.value = "rewatch";
      form?.scrollIntoView({ behavior: "smooth", block: "center" });
      date?.focus({ preventScroll: true });
    });

    root.querySelector("#experience-session-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      const data = new FormData(form);
      const draft = {
        sessionType: data.get("sessionType"),
        progressAmount: String(data.get("progressAmount") || "").trim(),
        durationMinutes: String(data.get("durationMinutes") || "").trim(),
        occurredAt: data.get("occurredAt"),
        note: data.get("note")
      };
      try {
        await logExperienceSession(params.id, draft);
        await load();
        showFeedback("#session-save-feedback", "Session saved to your timeline.");
      } catch (error) {
        showFeedback("#session-save-feedback", error.message);
        button.disabled = false;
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
  }

  load();
  return () => { active = false; sequence += 1; };
}
