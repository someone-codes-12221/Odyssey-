import { getThemePreference, setThemePreference } from "../core/theme.js";

export function renderSettings() {
  return '<div class="page page-settings">' +
    '<section class="page-intro"><p class="eyebrow">MAKE IT YOURS</p><div class="page-title-row"><h1 class="page-title">Settings<span class="accent-period">.</span></h1><span class="page-index">PREFERENCES</span></div><p class="page-lede">A few small choices for how your personal archive feels and behaves.</p></section>' +
    '<section class="settings-section"><div><p class="eyebrow">APPEARANCE</p><h2 class="settings-heading">Choose your atmosphere.</h2><p class="settings-copy">Your choice is saved on this device. System Default follows your Android or browser appearance setting.</p></div>' +
      '<fieldset class="theme-options" id="theme-options"><legend class="visually-hidden">Theme preference</legend>' +
        '<label class="theme-option"><input type="radio" name="theme" value="light"><span class="theme-swatch theme-swatch-light" aria-hidden="true"></span><span><strong>Light Mode</strong><small>Warm paper and deep ink</small></span></label>' +
        '<label class="theme-option"><input type="radio" name="theme" value="dark"><span class="theme-swatch theme-swatch-dark" aria-hidden="true"></span><span><strong>Dark Mode</strong><small>Charcoal and warm ivory</small></span></label>' +
        '<label class="theme-option"><input type="radio" name="theme" value="system"><span class="theme-swatch theme-swatch-system" aria-hidden="true"></span><span><strong>System Default</strong><small>Follow device appearance</small></span></label>' +
      '</fieldset><p id="theme-save-status" class="settings-save-status" role="status" aria-live="polite"></p>' +
    '</section>' +
    '<section class="settings-section settings-about"><div><p class="eyebrow">LOCAL BY DESIGN</p><h2 class="settings-heading">Your archive stays yours.</h2><p class="settings-copy">Your library, notes, ratings, progress and theme remain in this browser. Catalogue search uses public read APIs and caches catalogue metadata separately on this device.</p></div></section>' +
    '<section class="settings-section settings-about" id="catalogue-credits"><div><p class="eyebrow">CATALOGUE CREDITS</p><h2 class="settings-heading">The sources behind the search.</h2><div class="catalogue-credit-list">' +
      '<div><strong>TMDB</strong><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p><a href="https://www.themoviedb.org/about/logos-attribution" target="_blank" rel="noopener noreferrer">Approved TMDB logos and attribution ↗</a></div>' +
      '<div><strong>AniList</strong><p>Anime and manga catalogue metadata from AniList.</p><a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">Visit AniList ↗</a></div>' +
      '<div><strong>Google Books</strong><p>Book metadata from the Google Books API.</p><a href="https://books.google.com/" target="_blank" rel="noopener noreferrer">Visit Google Books ↗</a></div>' +
      '<div><strong>RAWG</strong><p>Video game metadata and artwork from RAWG. Free personal use requires a source link on every page where RAWG data appears.</p><a href="https://rawg.io/" target="_blank" rel="noopener noreferrer">Visit RAWG ↗</a></div>' +
    '</div><p class="settings-copy">TMDB requires its approved logo in this credits section. Add the official asset from the linked TMDB attribution page before publishing catalogue features broadly.</p></div></section>' +
    '<div class="settings-back"><a class="text-link" href="#/home">Back to the archive <span aria-hidden="true">↗</span></a></div>' +
  '</div>';
}

export function mountSettings(root) {
  const fieldset = root.querySelector("#theme-options");
  const status = root.querySelector("#theme-save-status");
  const selected = fieldset?.querySelector('input[value="' + getThemePreference() + '"]');
  if (selected) selected.checked = true;
  fieldset?.addEventListener("change", async (event) => {
    if (event.target.name !== "theme") return;
    try {
      await setThemePreference(event.target.value);
      if (status) status.textContent = "Appearance saved.";
    } catch (error) {
      if (status) status.textContent = error.message;
    }
  });
  return () => {};
}
