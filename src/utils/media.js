export const MEDIA_TYPES = Object.freeze([
  { id: "movie", label: "Movies", detail: "Films, shorts & cinema", symbol: "▧" },
  { id: "tv", label: "TV Shows", detail: "Series, seasons & episodes", symbol: "▤" },
  { id: "anime", label: "Anime", detail: "Animated worlds & stories", symbol: "✳" },
  { id: "book", label: "Books", detail: "Novels, essays & non-fiction", symbol: "▥" },
  { id: "manga", label: "Manga", detail: "Volumes, chapters & panels", symbol: "▦" },
  { id: "game", label: "Video Games", detail: "Worlds you play through", symbol: "⌘" }
]);

export const MEDIA_STATUSES = Object.freeze([
  { id: "PLANNED", label: "Planned" },
  { id: "IN_PROGRESS", label: "In Progress" },
  { id: "COMPLETED", label: "Completed" },
  { id: "PAUSED", label: "Paused" },
  { id: "DROPPED", label: "Dropped" }
]);

export function getMediaType(id) {
  return MEDIA_TYPES.find((item) => item.id === id) || { id, label: "Media", symbol: "✣" };
}

export function getMediaStatus(id) {
  return MEDIA_STATUSES.find((item) => item.id === id) || { id, label: "Unknown" };
}
