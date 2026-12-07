import { emitAppEvent, onAppEvent } from "../../core/events.js";

export function emitCollectionsChanged(detail = {}) {
  emitAppEvent("collections:changed", detail);
}

export function onCollectionsChanged(listener) {
  return onAppEvent("collections:changed", listener);
}
