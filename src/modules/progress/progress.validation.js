const ALLOWED_FIELDS = Object.freeze({
  movie: { rewatchCount: { integer: true, min: 0 } },
  tv: {
    currentSeason: { integer: true, min: 0, maxKey: "totalSeasons" },
    currentEpisode: { integer: true, min: 0, maxKey: "totalEpisodes" }
  },
  anime: {
    currentSeason: { integer: true, min: 0 },
    currentEpisode: { integer: true, min: 0, maxKey: "totalEpisodes" }
  },
  book: { currentPage: { integer: true, min: 0, maxKey: "totalPages" } },
  manga: {
    currentChapter: { integer: true, min: 0, maxKey: "totalChapters" },
    currentVolume: { integer: true, min: 0, maxKey: "totalVolumes" }
  },
  game: {
    completionPercent: { min: 0, max: 100 },
    playtimeHours: { min: 0 }
  }
});

export function validateProgressPatch(kind, current = {}, patch = {}, metadata = {}) {
  const rules = ALLOWED_FIELDS[kind];
  if (!rules) return { valid: false, errors: ["This media category does not support progress tracking."], data: null };
  const errors = [];
  const next = { ...current };
  for (const [key, raw] of Object.entries(patch)) {
    if (!(key in rules)) {
      errors.push("That progress field is not valid for this category.");
      continue;
    }
    if (raw === "" || raw === null || raw === undefined) continue;
    const value = Number(raw);
    const rule = rules[key];
    if (!Number.isFinite(value)) {
      errors.push(key + " must be a valid number.");
      continue;
    }
    const fieldErrors = [];
    if (rule.integer && !Number.isInteger(value)) fieldErrors.push(key + " must be a whole number.");
    if (value < rule.min) fieldErrors.push(key + " cannot be less than " + rule.min + ".");
    if (rule.max !== undefined && value > rule.max) fieldErrors.push(key + " cannot be greater than " + rule.max + ".");
    if (rule.maxKey && metadata[rule.maxKey] !== null && metadata[rule.maxKey] !== undefined && metadata[rule.maxKey] !== "" && Number.isFinite(Number(metadata[rule.maxKey])) && value > Number(metadata[rule.maxKey])) {
      fieldErrors.push(key + " cannot exceed the known total of " + metadata[rule.maxKey] + ".");
    }
    errors.push(...fieldErrors);
    if (!fieldErrors.length) next[key] = value;
  }
  return { valid: errors.length === 0, errors, data: next };
}
