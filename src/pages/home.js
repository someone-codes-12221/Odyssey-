export function renderHome() {
  const categories = [["01", "FILM", "Movies"], ["02", "SERIES", "TV shows"], ["03", "ANIMATION", "Anime"], ["04", "PRINT", "Books"], ["05", "PANELS", "Manga"], ["06", "PLAY", "Games"]];
  const categoryMarkup = categories.map((item) =>
    '<div class="archive-category"><span class="category-index">' + item[0] + '</span><span class="category-kicker">' + item[1] + '</span><span class="category-name">' + item[2] + '</span><span class="category-arrow" aria-hidden="true">↗</span></div>'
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
      '<div class="category-grid">' + categoryMarkup + '</div>' +
    '</section>' +
    '<section class="home-activity section-block" aria-label="Archive activity">' +
      '<div class="activity-column"><div class="section-heading compact"><div><p class="eyebrow">THE LATEST TRACE</p><h2 class="subsection-title">Recently added</h2></div><span class="tiny-index">01 / 02</span></div><div class="mini-empty"><span class="mini-empty-mark">✳</span><p>Nothing here just yet.<br>Your first entry will live here.</p></div></div>' +
      '<div class="activity-column"><div class="section-heading compact"><div><p class="eyebrow">PICK UP THE THREAD</p><h2 class="subsection-title">In progress</h2></div><span class="tiny-index">02 / 02</span></div><div class="mini-empty"><span class="mini-empty-mark">↗</span><p>No open stories yet.<br>There is always a first chapter.</p></div></div>' +
    '</section>' +
    '<section class="closing-note"><span class="closing-star" aria-hidden="true">✣</span><p>Not everything needs a review.<br><em>Some things just deserve a place.</em></p><a href="#/library" class="text-link">Visit the library <span aria-hidden="true">↗</span></a></section>' +
  '</div>';
}
