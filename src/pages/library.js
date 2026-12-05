const categories = ["All", "Movies", "TV Shows", "Anime", "Books", "Manga", "Games"];

export function renderLibrary() {
  const chips = categories.map((name, index) =>
    '<button class="filter-chip' + (index === 0 ? ' is-selected' : '') + '" type="button" data-library-category="' + name + '" aria-pressed="' + (index === 0 ? "true" : "false") + '">' + name + '</button>'
  ).join("");

  return '<div class="page page-library">' +
    '<section class="page-intro"><p class="eyebrow">THE COMPLETE RECORD</p><div class="page-title-row"><h1 id="page-title" class="page-title">The library<span class="accent-period">.</span></h1><span class="page-index">02 — ARCHIVE</span></div><p class="page-lede">A home for every world you have stepped into. Browse the archive as it grows.</p></section>' +
    '<section class="library-tools" aria-label="Library controls">' +
      '<div class="library-search-wrap"><label class="visually-hidden" for="library-search">Search your library</label><span class="search-symbol" aria-hidden="true">⌕</span><input id="library-search" class="library-search" type="search" placeholder="Search your archive" autocomplete="off"><button id="clear-search" class="clear-search" type="button" aria-label="Clear search" hidden>×</button></div>' +
      '<label class="sort-control"><span>SORT BY</span><select id="library-sort" aria-label="Sort library"><option value="recent">Recently added</option><option value="title">Title A—Z</option><option value="oldest">Oldest added</option></select></label>' +
    '</section>' +
    '<div class="library-filter-row"><div class="filter-chips" role="group" aria-label="Filter by media type">' + chips + '</div><p class="filter-summary" id="library-filter-state" aria-live="polite">Showing all media types</p></div>' +
    '<p class="control-hint" id="library-search-hint">Search and sorting controls are ready for your archive.</p>' +
    '<section class="library-results" aria-live="polite"><div class="results-heading"><span>YOUR COLLECTION</span><span>NO ENTRIES YET</span></div>' +
      '<div class="library-empty"><div class="library-empty-art" aria-hidden="true"><span class="library-empty-ring"></span><span>✣</span><i></i></div><p class="eyebrow">A BLANK PAGE, IN THE BEST WAY</p><h2>Your archive<br><em>starts here.</em></h2><p class="body-copy">Nothing has been added yet. When you find something worth remembering, give it a place in your library.</p><a class="button button-dark" href="#/add">Add your first entry <span aria-hidden="true">↗</span></a></div>' +
    '</section>' +
  '</div>';
}

export function mountLibrary(root) {
  const search = root.querySelector("#library-search");
  const clear = root.querySelector("#clear-search");
  const hint = root.querySelector("#library-search-hint");
  const sort = root.querySelector("#library-sort");
  const filterState = root.querySelector("#library-filter-state");
  const chips = Array.from(root.querySelectorAll("[data-library-category]"));

  if (search && clear && hint) {
    search.addEventListener("input", () => {
      clear.hidden = search.value.length === 0;
      hint.textContent = search.value.trim()
        ? "No saved entries to search yet. Your query will be ready when the archive has items."
        : "Search and sorting controls are ready for your archive.";
    });
    clear.addEventListener("click", () => {
      search.value = "";
      clear.hidden = true;
      hint.textContent = "Search and sorting controls are ready for your archive.";
      search.focus();
    });
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((candidate) => {
        const selected = candidate === chip;
        candidate.classList.toggle("is-selected", selected);
        candidate.setAttribute("aria-pressed", String(selected));
      });
      filterState.textContent = chip.dataset.libraryCategory === "All"
        ? "Showing all media types"
        : "Showing: " + chip.dataset.libraryCategory;
    });
  });

  if (sort && hint) {
    sort.addEventListener("change", () => {
      const selected = sort.options[sort.selectedIndex].text;
      hint.textContent = "Sort preference: " + selected + ". Entries will appear here as you add them.";
    });
  }
}
