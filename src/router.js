import { renderShell } from "./components/shell.js";
import { renderHome } from "./pages/home.js";
import { renderLibrary, mountLibrary } from "./pages/library.js";
import { renderAdd, mountAdd } from "./pages/add.js";
import { renderCollections } from "./pages/collections.js";
import { renderInsights } from "./pages/insights.js";

const routes = {
  home: { render: renderHome },
  library: { render: renderLibrary, mount: mountLibrary },
  add: { render: renderAdd, mount: mountAdd },
  collections: { render: renderCollections },
  insights: { render: renderInsights }
};

function readRoute() {
  const hash = window.location.hash;
  if (!hash || !hash.startsWith("#/")) return "home";
  const name = hash.slice(2).split("/")[0].split("?")[0];
  return Object.prototype.hasOwnProperty.call(routes, name) ? name : "home";
}

function updateNavigation(activeRoute) {
  document.querySelectorAll("[data-route-link]").forEach((link) => {
    const active = link.dataset.routeLink === activeRoute;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function renderCurrentRoute() {
  const page = document.getElementById("page-content");
  if (!page) return;
  const requestedRoute = readRoute();
  const route = routes[requestedRoute];
  page.innerHTML = route.render();
  updateNavigation(requestedRoute);
  document.title = "ODYSSEY — " + requestedRoute.charAt(0).toUpperCase() + requestedRoute.slice(1);
  if (typeof route.mount === "function") route.mount(page);
}

export function initRouter() {
  renderShell();
  if (!window.location.hash || !window.location.hash.startsWith("#/")) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/home");
  }
  window.addEventListener("hashchange", renderCurrentRoute);
  renderCurrentRoute();
}
