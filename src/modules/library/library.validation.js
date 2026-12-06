import { isMediaKind, isMediaStatus } from "./library.model.js";

function optionalNumber(value, label, errors, options = {}) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isFinite(number)) {
    errors.push(label + " must be a valid number.");
    return null;
  }
  if (options.integer && !Number.isInteger(number)) errors.push(label + " must be a whole number.");
  if (options.min !== undefined && number < options.min) errors.push(label + " cannot be less than " + options.min + ".");
  if (options.max !== undefined && number > options.max) errors.push(label + " cannot be greater than " + options.max + ".");
  return number;
}

function optionalText(value) {
  return String(value ?? "").trim();
}

function cloneSafeMetadata(source, metadata, errors) {
  if (!source || typeof source !== "object") return;
  for (const [key, value] of Object.entries(source)) {
    if (["totalSeasons", "totalEpisodes", "totalPages", "totalChapters", "platform", "developer", "seasonLabel"].includes(key)) continue;
    if (!/^[a-zA-Z][\w-]{0,40}$/.test(key) || key === "__proto__") continue;
    try {
      const serialized = JSON.stringify(value);
      if (serialized.length <= 20000) metadata[key] = JSON.parse(serialized);
      else errors.push("Some catalogue metadata was too large to save.");
    } catch {
      // Skip values that cannot be safely represented as JSON.
    }
  }
}

function cleanMetadata(kind, source, errors) {
  const metadata = {};
  const putNumber = (key, label, min = 1) => {
    const value = optionalNumber(source?.[key], label, errors, { integer: true, min });
    if (value !== null) metadata[key] = value;
  };

  if (kind === "tv") {
    putNumber("totalSeasons", "Total seasons");
    putNumber("totalEpisodes", "Total episodes");
  } else if (kind === "anime") {
    putNumber("totalEpisodes", "Total episodes");
    if (optionalText(source?.seasonLabel)) metadata.seasonLabel = optionalText(source.seasonLabel);
  } else if (kind === "book") {
    putNumber("totalPages", "Total pages");
  } else if (kind === "manga") {
    putNumber("totalChapters", "Total chapters");
  } else if (kind === "game") {
    if (optionalText(source?.platform)) metadata.platform = optionalText(source.platform);
    if (optionalText(source?.developer)) metadata.developer = optionalText(source.developer);
  }
  cloneSafeMetadata(source, metadata, errors);
  return metadata;
}

function cleanProgress(kind, source, metadata, errors) {
  const progress = {};
  const put = (key, label, max) => {
    const value = optionalNumber(source?.[key], label, errors, { integer: true, min: 0 });
    if (value !== null) {
      if (max !== undefined && value > max) errors.push(label + " cannot exceed " + max + ".");
      progress[key] = value;
    }
  };

  if (kind === "movie") {
    put("rewatchCount", "Rewatch count");
  } else if (kind === "tv") {
    put("currentSeason", "Current season", metadata.totalSeasons);
    put("currentEpisode", "Current episode", metadata.totalEpisodes);
  } else if (kind === "anime") {
    put("currentSeason", "Current season");
    put("currentEpisode", "Current episode", metadata.totalEpisodes);
  } else if (kind === "book") {
    put("currentPage", "Current page", metadata.totalPages);
  } else if (kind === "manga") {
    put("currentChapter", "Current chapter", metadata.totalChapters);
    put("currentVolume", "Current volume");
  } else if (kind === "game") {
    const percent = optionalNumber(source?.completionPercent, "Completion percentage", errors, { min: 0, max: 100 });
    const hours = optionalNumber(source?.playtimeHours, "Playtime", errors, { min: 0 });
    if (percent !== null) progress.completionPercent = percent;
    if (hours !== null) progress.playtimeHours = hours;
  }
  return progress;
}

export function validateMediaDraft(input = {}) {
  const errors = [];
  const kind = optionalText(input.kind);
  const title = optionalText(input.title);
  if (!isMediaKind(kind)) errors.push("Choose a valid media category.");
  if (!title) errors.push("Title is required.");
  if (input.status && !isMediaStatus(input.status)) errors.push("Choose a valid status.");

  const year = optionalNumber(input.year, "Release or publication year", errors, { integer: true, min: 1800, max: new Date().getFullYear() + 10 });
  const rating = optionalNumber(input.rating, "Rating", errors, { min: 1, max: 10 });
  if (rating !== null && Math.round(rating * 2) !== rating * 2) errors.push("Rating must use half-point steps (for example, 7.5).");

  const coverUrl = optionalText(input.coverUrl);
  if (coverUrl) {
    try {
      const url = new URL(coverUrl);
      if (!["http:", "https:"].includes(url.protocol)) errors.push("Cover URL must begin with http:// or https://.");
    } catch {
      errors.push("Enter a valid cover image URL.");
    }
  }

  const provider = optionalText(input.externalProvider?.provider);
  const providerId = optionalText(input.externalProvider?.id);
  if (Boolean(provider) !== Boolean(providerId)) errors.push("Enter both an external provider and its ID, or leave both blank.");
  const externalProvider = provider && providerId
    ? { provider, id: providerId, key: (provider + ":" + kind + ":" + providerId).toLocaleLowerCase() }
    : null;
  const categoryMetadata = cleanMetadata(kind, input.categoryMetadata || {}, errors);
  const progress = cleanProgress(kind, input.progress || {}, categoryMetadata, errors);

  return {
    valid: errors.length === 0,
    errors,
    data: {
      kind,
      title,
      coverUrl,
      description: optionalText(input.description),
      year,
      genres: Array.isArray(input.genres)
        ? input.genres.map(optionalText).filter(Boolean)
        : optionalText(input.genres).split(",").map((genre) => genre.trim()).filter(Boolean),
      creator: optionalText(input.creator),
      externalProvider,
      categoryMetadata,
      status: isMediaStatus(input.status) ? input.status : "PLANNED",
      progress,
      notes: optionalText(input.notes),
      rating
    }
  };
}
