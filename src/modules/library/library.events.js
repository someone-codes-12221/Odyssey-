import { emitAppEvent, onAppEvent } from "../../core/events.js";

export function emitLibraryChanged(detail = {}) {
  emitAppEvent("library:changed", detail);
}

export function onLibraryChanged(listener) {
  return onAppEvent("library:changed", listener);
}
