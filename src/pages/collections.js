import { getCollections, createCollection, updateCollection, deleteCollection, getCollectionDetails, addEntryToCollection, removeEntryFromCollection, moveCollectionEntry } from "../modules/collections/collections.service.js";
import { onCollectionsChanged } from "../modules/collections/collections.events.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { getLibrary } from "../modules/library/library.service.js";
import { renderCollectionCard } from "../components/collection-card.js";
import { renderCollectionDetail } from "../components/collection-detail.js";
import { openCollectionEditor } from "../components/collection-editor.js";
import { openLibraryEntryPicker } from "../components/library-entry-picker.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { escapeHTML } from "../utils/dom.js";

export function renderCollections(params = {}) {
  if (params.id) {
    return '<div class="page page-collections" id="collection-detail-root"><div class="detail-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Opening this shelf…</p></div></div>';
  }
  return '<div class="page page-collections">' +
    '<section class="page-intro"><p class="eyebrow">GATHER THE THREADS</p><div class="page-title-row"><h1 id="page-title" class="page-title">Collections<span class="accent-period">.</span></h1><span class="page-index">04 — CURATION</span></div>' +
    '<p class="page-lede">Bring experiences together around a mood, a memory, a theme or a time in your life.</p>' +
    '<div class="collections-intro-action"><button class="button button-dark" id="create-collection" type="button">Create a collection <span>+</span></button></div></section>' +
    '<section class="collections-browse" aria-label="Browse collections">' +
      '<div class="collections-tools"><label class="library-search-wrap"><span class="search-symbol" aria-hidden="true">⌕</span><input id="collections-search" class="library-search" type="search" placeholder="Search your shelves" autocomplete="off"></label>' +
      '<label class="sort-control"><span>SORT BY</span><select id="collections-sort"><option value="updated">Recently updated</option><option value="created">Recently created</option><option value="title">Alphabetical</option></select></label></div>' +
      '<div class="collections-results-heading"><p class="eyebrow">YOUR CURATED SHELVES</p><span id="collections-count" aria-live="polite">Loading…</span></div>' +
      '<div id="collections-grid" class="collections-grid" aria-live="polite"><div class="boot-state"><span class="compass-glyph">✣</span><p>Gathering your collections…</p></div></div>' +
    '</section></div>';
}

export function mountCollections(root, params = {}) {
  let active = true;
  let timer = null;

  async function loadDashboard() {
    try {
      const query = root.querySelector("#collections-search")?.value || "";
      const sort = root.querySelector("#collections-sort")?.value || "updated";
      const all = await getCollections({ query, sort });
      if (!active) return;
      const grid = root.querySelector("#collections-grid");
      const count = root.querySelector("#collections-count");
      if (!grid || !count) return;
      count.textContent = all.length + (all.length === 1 ? " SHELF" : " SHELVES");
      if (!all.length) {
        const hasQuery = Boolean(query.trim());
        grid.innerHTML = '<div class="collections-empty"><span class="collections-empty-mark" aria-hidden="true">✣</span><p class="eyebrow">' +
          (hasQuery ? "NO SHELVES FOUND" : "YOUR FIRST CURATED SHELF") + '</p><h2>' +
          (hasQuery ? "Nothing on this shelf." : "Give your favourites a theme.") + '</h2><p>' +
          (hasQuery ? "Try another title or clear your search." : "Group films, books, games and other experiences into places that mean something to you.") +
          '</p>' + (hasQuery ? '<button class="text-link" id="clear-collections-search" type="button">Clear search ×</button>' : '<button class="button button-dark" id="empty-create-collection" type="button">Create your first collection <span>+</span></button>') + '</div>';
        grid.querySelector("#clear-collections-search")?.addEventListener("click", () => {
          root.querySelector("#collections-search").value = "";
          loadDashboard();
        });
        grid.querySelector("#empty-create-collection")?.addEventListener("click", createNewCollection);
        return;
      }
      grid.innerHTML = all.map(renderCollectionCard).join("");
    } catch (error) {
      if (active) {
        const grid = root.querySelector("#collections-grid");
        if (grid) grid.innerHTML = '<p class="inline-error" role="alert">Collections could not be loaded: ' + escapeHTML(error.message || "Unknown error") + '</p>';
      }
    }
  }

  async function createNewCollection() {
    const draft = await openCollectionEditor();
    if (!draft || !active) return;
    try {
      const collection = await createCollection(draft);
      window.location.hash = "#/collections/" + encodeURIComponent(collection.id);
    } catch (error) {
      window.alert(error.message || "The collection could not be created.");
    }
  }

  async function loadDetail() {
    try {
      const details = await getCollectionDetails(params.id);
      if (!active) return;
      if (!details) {
        root.innerHTML = '<section class="page-intro"><p class="eyebrow">SHELF NOT FOUND</p><h1 class="page-title">This collection is missing.</h1><a class="text-link" href="#/collections">Back to collections ↗</a></section>';
        return;
      }
      root.innerHTML = renderCollectionDetail(details);
      bindDetail(details);
    } catch (error) {
      if (active) root.innerHTML = '<p class="inline-error" role="alert">This collection could not be opened: ' + escapeHTML(error.message || "Unknown error") + '</p>';
    }
  }

  async function bindDetail(details) {
    const collection = details.collection;
    root.querySelector("#edit-collection")?.addEventListener("click", async () => {
      const draft = await openCollectionEditor(collection);
      if (!draft || !active) return;
      try { await updateCollection(collection.id, draft); await loadDetail(); }
      catch (error) { window.alert(error.message || "The collection could not be updated."); }
    });

    root.querySelector("#delete-collection")?.addEventListener("click", async () => {
      const accepted = await confirmAction({
        title: "Delete this collection?",
        message: "The shelf will be removed. Its media entries, journals, progress, ratings and activity history will stay in your library.",
        confirmLabel: "Delete collection",
        danger: true
      });
      if (!accepted) return;
      try {
        await deleteCollection(collection.id);
        window.location.hash = "#/collections";
      } catch (error) { window.alert(error.message || "The collection could not be deleted."); }
    });

    const addMedia = async () => {
      try {
        const records = await getLibrary({ sort: "title" });
        if (!active) return;
        const currentIds = collection.entryIds || [];
        const selected = await openLibraryEntryPicker(records, currentIds);
        if (!selected || !active) return;
        const selectedSet = new Set(selected);
        const currentSet = new Set(currentIds);
        const tasks = [];
        selected.forEach((entryId) => { if (!currentSet.has(entryId)) tasks.push(addEntryToCollection(collection.id, entryId)); });
        currentIds.forEach((entryId) => { if (!selectedSet.has(entryId)) tasks.push(removeEntryFromCollection(collection.id, entryId)); });
        await Promise.all(tasks);
        await loadDetail();
      } catch (error) { window.alert(error.message || "The collection could not be updated."); }
    };
    root.querySelector("#add-collection-entry")?.addEventListener("click", addMedia);
    root.querySelector("#add-collection-entry-empty")?.addEventListener("click", addMedia);

    root.querySelectorAll("[data-remove-entry]").forEach((button) => {
      button.addEventListener("click", async () => {
        button.disabled = true;
        try { await removeEntryFromCollection(collection.id, button.dataset.removeEntry); await loadDetail(); }
        catch (error) { button.disabled = false; window.alert(error.message); }
      });
    });
    root.querySelectorAll("[data-move-entry]").forEach((button) => {
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          await moveCollectionEntry(collection.id, button.dataset.moveEntry, button.dataset.direction);
          await loadDetail();
        } catch (error) { button.disabled = false; window.alert(error.message); }
      });
    });
  }

  if (params.id) {
    const unsubscribeCollections = onCollectionsChanged(loadDetail);
    const unsubscribeLibrary = onLibraryChanged(loadDetail);
    loadDetail();
    return () => { active = false; unsubscribeCollections(); unsubscribeLibrary(); };
  }

  root.querySelector("#create-collection")?.addEventListener("click", createNewCollection);
  root.querySelector("#collections-search")?.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(loadDashboard, 130);
  });
  root.querySelector("#collections-sort")?.addEventListener("change", loadDashboard);
  const unsubscribe = onCollectionsChanged(loadDashboard);
  loadDashboard();
  return () => { active = false; window.clearTimeout(timer); unsubscribe(); };
}
