function createId() {
  if (globalThis.crypto?.randomUUID) return "col-" + globalThis.crypto.randomUUID();
  return "col-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

export function createCollectionRecord(draft, now = new Date().toISOString()) {
  return {
    id: createId(),
    title: draft.title,
    description: draft.description || "",
    coverUrl: draft.coverUrl || "",
    theme: draft.theme || "paper",
    createdAt: now,
    updatedAt: now,
    entryIds: []
  };
}
