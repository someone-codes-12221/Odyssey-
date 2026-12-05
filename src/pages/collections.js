import { renderEmptyState } from "../components/empty-state.js";

export function renderCollections() {
  return '<div class="page page-collections">' +
    '<section class="page-intro"><p class="eyebrow">GATHER THE THREADS</p><div class="page-title-row"><h1 id="page-title" class="page-title">Collections<span class="accent-period">.</span></h1><span class="page-index">04 — CURATION</span></div><p class="page-lede">Bring experiences together around a mood, a memory, a theme or a time in your life.</p></section>' +
    '<div class="collection-preview" aria-hidden="true"><div class="collection-sheet sheet-back"></div><div class="collection-sheet sheet-mid"></div><div class="collection-sheet sheet-front"><span>COVER STUDY</span><b>A PLACE<br>FOR YOUR<br>STORIES</b><i>✣</i></div><div class="collection-caption">A FUTURE COLLECTION, WAITING TO TAKE SHAPE.</div></div>' +
    renderEmptyState({ eyebrow: "NO COLLECTIONS YET", title: "Make room for a theme.", description: "Your custom collections will live here. Start with a feeling, a genre or a story you want to keep close.", actionHref: "#/add", actionLabel: "Explore media" }) +
  '</div>';
}
