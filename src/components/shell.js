export function renderShell() {
  const app = document.getElementById("app");
  if (!app) throw new Error("ODYSSEY application shell is missing from index.html");
  return app;
}
