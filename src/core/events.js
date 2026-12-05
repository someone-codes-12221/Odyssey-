const eventTarget = new EventTarget();

export function emitAppEvent(type, detail = {}) {
  eventTarget.dispatchEvent(new CustomEvent(type, { detail }));
}

export function onAppEvent(type, listener, options) {
  eventTarget.addEventListener(type, listener, options);
  return () => eventTarget.removeEventListener(type, listener, options);
}
