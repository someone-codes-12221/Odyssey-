import { renderShell } from "./components/shell.js";
import { renderHome, mountHome } from "./pages/home.js";
import { renderLibrary, mountLibrary } from "./pages/library.js";
import { renderAdd, mountAdd } from "./pages/add.js";
import { renderCollections, mountCollections } from "./pages/collections.js";
import { renderInsights } from "./pages/insights.js";
import { renderItemPage, mountItemPage } from "./pages/item.js";
import { renderSettings, mountSettings } from "./pages/settings.js";
import { renderCataloguePage, mountCataloguePage } from "./pages/catalogue.js";
import { renderCustomization, mountCustomization } from "./pages/customization.js";

const routes = {
  home: { render: renderHome, mount: mountHome },
  library: { render: renderLibrary, mount: mountLibrary },
  add: { render: renderAdd, mount: mountAdd },
  collections: { render: renderCollections, mount: mountCollections },
  insights: { render: renderInsights },
  settings: { render: renderSettings, mount: mountSettings },
  customization: { render: renderCustomization, mount: mountCustomization },
  item: { render: renderItemPage, mount: mountItemPage },
  catalogue: { render: renderCataloguePage, mount: mountCataloguePage }
};

let activeCleanup = null;
let renderSequence = 0;

function readLocation() {
  const hash = window.location.hash || "#/home";
  const [path, queryString = ""] = hash.slice(2).split("?");
  const parts = path.split("/").filter(Boolean);
  const name = routes[parts[0]] ? parts[0] : "home";
  const query = new URLSearchParams(queryString);
  return {
    name,
    params: {
      id: ["item", "collections"].includes(name) ? decodeURIComponent(parts[1] || "") : name === "catalogue" ? decodeURIComponent(parts[3] || "") : "",
      provider: name === "catalogue" ? decodeURIComponent(parts[1] || "") : "",
      kind: name === "catalogue" ? decodeURIComponent(parts[2] || "") : (query.get("kind") || "all"),
      editId: query.get("edit") || ""
    }
  };
}

function updateNavigation(activeRoute) {
  const selectedRoute = activeRoute === "item" ? "library" : activeRoute === "catalogue" ? "add" : activeRoute;
  document.querySelectorAll("[data-route-link]").forEach((link) => {
    const active = link.dataset.routeLink === selectedRoute;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function renderCurrentRoute() {
  const page = document.getElementById("page-content");
  if (!page) return;
  if (typeof activeCleanup === "function") activeCleanup();
  activeCleanup = null;

  const sequence = ++renderSequence;
  const location = readLocation();
  const route = routes[location.name];
  page.innerHTML = route.render(location.params);
  updateNavigation(location.name);
  const title = location.name === "item" ? "Archive Entry" :
    location.name === "catalogue" ? "Catalogue Detail" :
    location.name === "collections" && location.params.id ? "Collection" :
    location.name.charAt(0).toUpperCase() + location.name.slice(1);
  document.title = "ODYSSEY — " + title;
  page.focus({ preventScroll: true });

  if (typeof route.mount === "function") {
    const cleanup = route.mount(page, location.params);
    if (sequence === renderSequence && typeof cleanup === "function") activeCleanup = cleanup;
    else if (typeof cleanup === "function") cleanup();
  }
}

export function initRouter() {
  renderShell();
  if (!window.location.hash || !window.location.hash.startsWith("#/")) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/home");
  }
  window.addEventListener("hashchange", renderCurrentRoute);
  renderCurrentRoute();
}
