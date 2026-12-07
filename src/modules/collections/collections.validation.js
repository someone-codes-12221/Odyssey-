export const COLLECTION_THEMES = Object.freeze([
  { id: "paper", label: "Paper" },
  { id: "ember", label: "Ember" },
  { id: "moss", label: "Moss" },
  { id: "ocean", label: "Ocean" },
  { id: "plum", label: "Plum" },
  { id: "midnight", label: "Midnight" }
]);

const allowedThemes = new Set(COLLECTION_THEMES.map((theme) => theme.id));

function validCoverUrl(value) {
  if (!value) return true;
  const cover = String(value).trim();
  if (/^\.?\/?assets\/[A-Za-z0-9._/-]+$/.test(cover) && !cover.includes("..")) return true;
  try {
    const url = new URL(cover);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateCollectionDraft(draft = {}) {
  const title = String(draft.title || "").trim();
  const description = String(draft.description || "").trim();
  const coverUrl = String(draft.coverUrl || "").trim();
  const theme = allowedThemes.has(draft.theme) ? draft.theme : "paper";
  const errors = {};

  if (!title) errors.title = "Give this collection a title.";
  else if (title.length > 80) errors.title = "Titles can be up to 80 characters.";
  if (description.length > 500) errors.description = "Descriptions can be up to 500 characters.";
  if (!validCoverUrl(coverUrl)) errors.coverUrl = "Use a valid HTTP(S) image URL or an asset path inside assets/.";

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { title, description, coverUrl, theme }
  };
}
