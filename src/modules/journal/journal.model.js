export const JOURNAL_FIELDS = Object.freeze({
  firstImpressions: { label: "First impressions", hint: "What did you think at the beginning?" },
  finalThoughts: { label: "Final thoughts", hint: "What stayed with you when it ended?" },
  personalReview: { label: "Personal review", hint: "Your own take. No score required." },
  favouriteMoment: { label: "Favourite moment", hint: "A scene, moment or passage you will remember." },
  favouriteCharacter: { label: "Favourite character", hint: "Who stood out to you?" },
  mainTakeaway: { label: "Main takeaway", hint: "What did you take away from it?" },
  rewatchThoughts: { label: "Rewatch thoughts", hint: "Did a later viewing change your perspective?" },
  thoughtsDuringSeries: { label: "Thoughts during the series", hint: "Write down reactions as you go." },
  favouriteEpisode: { label: "Favourite episode", hint: "Which episode stayed with you?" },
  thoughtsOnEnding: { label: "Thoughts on the ending", hint: "How did the ending land for you?" },
  favouriteChapter: { label: "Favourite chapter", hint: "Which chapter would you revisit?" },
  gameplayExperience: { label: "Gameplay experience", hint: "How did it feel to play?" },
  favouriteCreator: { label: "Favourite creator", hint: "An author, director, artist, studio or other creator worth noting." },
  privateNotes: { label: "Private journal notes", hint: "Anything else you want to keep here." }
});

const CATEGORY_FIELDS = Object.freeze({
  movie: ["firstImpressions", "finalThoughts", "favouriteMoment", "favouriteCharacter", "rewatchThoughts"],
  tv: ["thoughtsDuringSeries", "favouriteEpisode", "favouriteCharacter", "finalThoughts"],
  anime: ["firstImpressions", "favouriteEpisode", "favouriteCharacter", "thoughtsOnEnding"],
  book: ["firstImpressions", "favouriteCharacter", "favouriteMoment", "mainTakeaway", "finalThoughts"],
  manga: ["firstImpressions", "favouriteChapter", "favouriteCharacter", "finalThoughts"],
  game: ["firstImpressions", "favouriteMoment", "favouriteCharacter", "gameplayExperience", "finalThoughts"]
});

export function normalizeJournal(source = {}) {
  const fields = Object.keys(JOURNAL_FIELDS);
  const journal = {};
  fields.forEach((key) => { journal[key] = String(source?.[key] ?? ""); });
  journal.personalReview = String(source?.personalReview ?? "");
  journal.highlights = Array.isArray(source?.highlights)
    ? source.highlights.map((value) => String(value).trim()).filter(Boolean).slice(0, 30)
    : [];
  return journal;
}

export function getJournalPrompts(kind) {
  const keys = CATEGORY_FIELDS[kind] || CATEGORY_FIELDS.movie;
  const categoryLabels = {
    movie: { firstImpressions: "First impression", favouriteMoment: "Favourite scene" },
    anime: { firstImpressions: "Initial impressions" },
    book: { firstImpressions: "Initial thoughts" },
    manga: { firstImpressions: "Initial thoughts" }
  };
  return keys.map((key) => ({
    key, ...JOURNAL_FIELDS[key],
    label: categoryLabels[kind]?.[key] || JOURNAL_FIELDS[key].label
  }));
}

export function getJournalCommonPrompts() {
  return [
    { key: "personalReview", label: "Personal review", hint: "A few honest words, or leave it blank." },
    { key: "favouriteCreator", ...JOURNAL_FIELDS.favouriteCreator },
    { key: "highlights", label: "Personal highlights", hint: "One highlight per line." },
    { key: "privateNotes", ...JOURNAL_FIELDS.privateNotes }
  ];
}
