import { getDashboardData } from "../modules/library/library.service.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { renderMediaCard } from "../components/media-card.js";

export function renderHome() {
  const categories = [
    ["01", "FILM", "Movies", "movie"],
    ["02", "SERIES", "TV shows", "tv"],
    ["03", "ANIMATION", "Anime", "anime"],
    ["04", "PRINT", "Books", "book"],
    ["05", "PANELS", "Manga", "manga"],
    ["06", "PLAY", "Games", "game"]
  ];
  const categoryMarkup = categories.map((item) =>
    '<a class="archive-category" href="#/add?kind=' + item[3] + '"><span class="category-index">' + item[0] + '</span><span class="category-kicker">' + item[1] + '</span><span class="category-name">' + item[2] + '</span><span class="category-arrow" aria-hidden="true">↗</span></a>'
  ).join("");

  return '<div class="page page-home">' +
    '<section class="home-hero">' +
      '<div class="hero-main"><p class="eyebrow"><span class="eyebrow-line"></span> YOUR PERSONAL CULTURE ARCHIVE</p>' +
        '<h1 class="display-title">A life,<br><em>in stories.</em></h1>' +
        '<p class="hero-intro">The films that found you. The books that changed the route. The worlds you were not ready to leave.</p>' +
        '<a class="button button-dark" href="#/add">Begin your archive <span aria-hidden="true">↗</span></a>' +
      '</div>' +
      '<aside class="hero-aside"><div class="hero-stamp"><span>O</span><span class="stamp-star">✣</span><span>EST. YOURS</span></div><p class="hero-aside-note">KEEP A RECORD<br>OF WHAT MOVES YOU.</p><span class="hero-aside-index">AN ONGOING COLLECTION / VOL. 01</span></aside>' +
      '<div class="hero-bottomline"><span>EVERY EXPERIENCE LEAVES A TRACE.</span><span>SCROLL TO EXPLORE <span aria-hidden="true">↓</span></span></div>' +
    '</section>' +
    '<section class="archive-overview section-block" aria-labelledby="archive-overview-title">' +
      '<div class="section-heading"><div><p class="eyebrow">THE MANY WORLDS</p><h2 id="archive-overview-title" class="section-title">Your archive<span class="accent-period">.</span></h2></div><span class="section-note">SIX WAYS TO WANDER</span></div>' +
      '<div class="archive-stats"><div><strong id="home-total">—</strong><span>ENTRIES IN YOUR ARCHIVE</span></div><div><strong id="home-in-progress">—</strong><span>IN PROGRESS</span></div><div><strong id="home-completed">—</strong><span>COMPLETED</span></div></div>' +
      '<div class="category-grid">' + categoryMarkup + '</div>' +
    '</section>' +
    '<section class="home-activity section-block" aria-label="Archive activity">' +
      '<div class="activity-column"><div class="section-heading compact"><div><p class="eyebrow">THE LATEST TRACE</p><h2 class="subsection-title">Recently added</h2></div><a class="text-link" href="#/library">All entries ↗</a></div><div id="home-recent" class="home-card-list"><p class="home-empty-note">Your first entry will find its place here.</p></div></div>' +
      '<div class="activity-column"><div class="section-heading compact"><div><p class="eyebrow">PICK UP THE THREAD</p><h2 class="subsection-title">In progress</h2></div></div><div id="home-progress" class="home-card-list"><p class="home-empty-note">There is always a first chapter.</p></div></div>' +
    '</section>' +
    '<section class="home-completed-section"><div class="section-heading compact"><div><p class="eyebrow">CHAPTERS YOU HAVE CLOSED</p><h2 class="subsection-title">Completed</h2></div><a class="text-link" href="#/library">View archive ↗</a></div><div id="home-completed-list" class="home-card-list"><p class="home-empty-note">Your completed experiences will appear here.</p></div></section>' +
    '<section class="closing-note"><span class="closing-star" aria-hidden="true">✣</span><p>Not everything needs a review.<br><em>Some things just deserve a place.</em></p><a href="#/library" class="text-link">Visit the library <span aria-hidden="true">↗</span></a></section>' +
  '</div>';
}

export function mountHome(root) {
  let active = true;
  const load = async () => {
    try {
      const data = await getDashboardData();
      if (!active) return;
      root.querySelector("#home-total").textContent = data.total;
      root.querySelector("#home-in-progress").textContent = data.inProgress.length;
      root.querySelector("#home-completed").textContent = data.completed.length;
      const recent = root.querySelector("#home-recent");
      const progress = root.querySelector("#home-progress");
      const completed = root.querySelector("#home-completed-list");
      recent.innerHTML = data.recentlyAdded.length
        ? data.recentlyAdded.map((record) => renderMediaCard(record, { compact: true, showFavouriteToggle: false })).join("")
        : '<p class="home-empty-note">Your first entry will find its place here.</p>';
      progress.innerHTML = data.inProgress.length
        ? data.inProgress.slice(0, 4).map((record) => renderMediaCard(record, { compact: true, showFavouriteToggle: false })).join("")
        : '<p class="home-empty-note">Nothing in progress right now.</p>';
      completed.innerHTML = data.completed.length
        ? data.completed.slice(0, 4).map((record) => renderMediaCard(record, { compact: true, showFavouriteToggle: false })).join("")
        : '<p class="home-empty-note">Your completed experiences will appear here.</p>';
    } catch (error) {
      if (active) root.querySelector("#home-total").textContent = "—";
    }
  };
  const unsubscribe = onLibraryChanged(load);
  load();
  return () => { active = false; unsubscribe(); };
}
