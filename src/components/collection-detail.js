import { escapeHTML } from "../utils/dom.js";
import { renderMediaCard } from "./media-card.js";
import { renderCollectionCover } from "./collection-card.js";

export function renderCollectionDetail(details) {
  const collection = details.collection;
  const created = collection.createdAt ? new Date(collection.createdAt).toLocaleDateString() : "—";
  const updated = collection.updatedAt ? new Date(collection.updatedAt).toLocaleDateString() : "—";
  const recordsById = new Map(details.records.map((record) => [record.entry.id, record]));
  const rows = collection.entryIds.map((entryId, index) => {
    const record = recordsById.get(entryId);
    const controls = '<div class="collection-entry-controls"><button type="button" class="collection-move-button" data-move-entry="' + escapeHTML(entryId) + '" data-direction="up" aria-label="Move entry up"' + (index === 0 ? " disabled" : "") + '>↑</button>' +
      '<button type="button" class="collection-move-button" data-move-entry="' + escapeHTML(entryId) + '" data-direction="down" aria-label="Move entry down"' + (index === collection.entryIds.length - 1 ? " disabled" : "") + '>↓</button>' +
      '<button type="button" class="collection-remove-button" data-remove-entry="' + escapeHTML(entryId) + '">Remove</button></div>';
    if (!record) return '<div class="collection-missing-entry"><span>Entry unavailable</span><small>This library entry is no longer present.</small>' + controls + '</div>';
    return '<div class="collection-entry-item">' + renderMediaCard(record, { showCollectionAction: false }) + controls + '</div>';
  }).join("");
  const count = details.records.length;
  return '<div class="page page-collections page-collection-detail">' +
    '<div class="collection-detail-backline"><a class="text-link" href="#/collections">← All collections</a><span>PERSONAL SHELF · ' + count + (count === 1 ? " ENTRY" : " ENTRIES") + '</span></div>' +
    '<section class="collection-detail-hero">' + renderCollectionCover(collection, "collection-detail-cover") +
      '<div class="collection-detail-heading"><p class="eyebrow">A CURATED SHELF</p><h1 class="page-title">' + escapeHTML(collection.title) + '<span class="accent-period">.</span></h1>' +
      '<p class="page-lede">' + escapeHTML(collection.description || "A place for the stories you want to keep close.") + '</p>' +
      '<p class="collection-date-meta"><span>CREATED ' + escapeHTML(created) + '</span><span>LAST UPDATED ' + escapeHTML(updated) + '</span></p>' +
      '<div class="collection-detail-actions"><button type="button" class="button button-outline" id="edit-collection">Edit collection</button><button type="button" class="button button-dark" id="add-collection-entry">Add media <span>+</span></button><button type="button" class="text-link collection-delete-link" id="delete-collection">Delete collection ×</button></div></div></section>' +
    '<section class="collection-entries-section"><div class="section-heading"><div><p class="eyebrow">THE CONTENTS</p><h2 class="section-title">In your order<span class="accent-period">.</span></h2></div><span class="section-note">USE ↑ ↓ TO REARRANGE</span></div>' +
    (rows ? '<div class="collection-entry-grid">' + rows + '</div>' :
      '<div class="collection-empty"><span aria-hidden="true">✣</span><p class="eyebrow">A SHELF, NOT YET FILLED</p><h2>Something belongs here.</h2><p>Add works from your library. They can stay in other collections too.</p><button class="button button-dark" id="add-collection-entry-empty" type="button">Add media <span>+</span></button></div>') +
    '</section></div>';
}
